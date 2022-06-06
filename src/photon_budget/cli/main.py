import typer
import yaml
from rich.console import Console
from rich.table import Table
from rich.panel import Panel

from ..models.config import PhotonBudgetConfig
from ..core.calculator import Calculator
from ..core.solvers import solve_for_exposure, solve_for_limiting_magnitude

app = typer.Typer(help="Photon Budget: Astronomical Exposure and SNR Engine")
console = Console()

def load_config(file_path: str) -> PhotonBudgetConfig:
    with open(file_path, 'r') as f:
        data = yaml.safe_load(f)
    return PhotonBudgetConfig(**data)

@app.command()
def calculate(config_file: str):
    """Calculate the photon budget and display the ledger."""
    config = load_config(config_file)
    calc = Calculator(config)
    
    with console.status("Running photon budget engine..."):
        res = calc.run_ledger()
        
    console.print(Panel(f"[bold blue]Photon Ledger for {config_file}[/bold blue]"))
    
    table = Table(show_header=True, header_style="bold magenta")
    table.add_column("Metric")
    table.add_column("Value", justify="right")
    
    table.add_row("Source Electrons (aperture)", f"{res.extracted_source_electrons:,.1f}")
    table.add_row("Sky Electrons (aperture)", f"{res.extracted_sky_electrons:,.1f}")
    table.add_row("Dark Electrons (aperture)", f"{res.extracted_dark_electrons:,.1f}")
    table.add_row("Read Variance", f"{res.read_variance:,.1f}")
    table.add_row("Total Variance", f"{res.total_variance:,.1f}")
    table.add_row("SNR", f"{res.snr:.2f}", style="bold green")
    table.add_row("Peak Pixel Electrons", f"{res.peak_pixel_electrons:,.1f}")
    table.add_row("Saturated", "[red]YES[/red]" if res.is_saturated else "[green]NO[/green]")
    
    console.print(table)
    
    # Noise Autopsy
    console.print("\n[bold]Noise Autopsy (Variance Fractions):[/bold]")
    tot = res.total_variance
    if tot > 0:
        sv = res.source_variance / tot * 100
        skv = res.sky_variance / tot * 100
        dv = res.dark_variance / tot * 100
        rv = res.read_variance / tot * 100
        console.print(f"  Source Shot Noise: {sv:5.1f}%")
        console.print(f"  Sky Shot Noise:    {skv:5.1f}%")
        console.print(f"  Dark Shot Noise:   {dv:5.1f}%")
        console.print(f"  Read Noise:        {rv:5.1f}%")
        
        dominant = max([("source", sv), ("sky", skv), ("dark", dv), ("read", rv)], key=lambda x: x[1])
        console.print(f"\nDominant noise source: [bold yellow]{dominant[0]}[/bold yellow]")

@app.command()
def exposure(config_file: str, snr: float = 20.0):
    """Find required exposure time for target SNR."""
    config = load_config(config_file)
    calc = Calculator(config)
    t = solve_for_exposure(calc, snr)
    console.print(f"Required total exposure time for SNR {snr}: [bold green]{t:.2f} s[/bold green]")

@app.command()
def limit(config_file: str, snr: float = 5.0):
    """Find limiting magnitude for target SNR."""
    config = load_config(config_file)
    calc = Calculator(config)
    mag = solve_for_limiting_magnitude(calc, snr, config.observation.exposure_s, config.observation.n_exposures)
    console.print(f"Limiting magnitude (SNR={snr}): [bold green]{mag:.2f}[/bold green]")

@app.command()
def losses(config_file: str):
    """Show the photon loss waterfall."""
    config = load_config(config_file)
    calc = Calculator(config)
    
    from synphot import Observation as SynObservation
    from synphot import SpectralElement
    from ..core.spectra import build_source_spectrum, load_curve
    import os
    
    source_sp = build_source_spectrum(config.source)
    area = calc.get_collecting_area()
    
    bp = None
    if hasattr(config.observation, 'bandpass') and config.observation.bandpass:
        try:
            bp = SpectralElement.from_filter(config.observation.bandpass)
        except Exception:
            if os.path.exists(config.observation.bandpass):
                bp = SpectralElement.from_file(config.observation.bandpass)
            else:
                console.print(f"[red]Error: Unknown band {config.observation.bandpass}[/red]")
                return
    else:
        console.print("[red]Error: 'losses' command requires a bandpass in the observation config.[/red]")
        return
        
    rates = []
    names = []
    
    # 1. Top of Atmosphere
    obs = SynObservation(source_sp, bp)
    try:
        r_toa = obs.countrate(area=area).value
    except Exception:
        r_toa = 0.0
    rates.append(r_toa)
    names.append("Top of Atmosphere")
    
    # 2. Atmosphere
    atm = load_curve(config.site.atmosphere.transmission)
    current_sys = bp * atm
    obs = SynObservation(source_sp, current_sys)
    try:
        r = obs.countrate(area=area).value
    except Exception:
        r = 0.0
    rates.append(r)
    names.append("After Atmosphere")
    
    # 3. Optics
    if config.optical_train:
        for comp in config.optical_train.components:
            comp_curve = load_curve(comp.throughput)
            current_sys = current_sys * comp_curve
            obs = SynObservation(source_sp, current_sys)
            try:
                r = obs.countrate(area=area).value
            except Exception:
                r = 0.0
            rates.append(r)
            names.append(f"After {comp.id} ({comp.type})")
            
    # 4. Detector QE
    qe = load_curve(config.detector.qe)
    current_sys = current_sys * qe
    obs = SynObservation(source_sp, current_sys)
    try:
        r = obs.countrate(area=area).value
    except Exception:
        r = 0.0
    rates.append(r)
    names.append("Generated Photoelectrons")
    
    # 5. Extraction Aperture
    res = calc.run_ledger()
    # To compare rates, we divide the extracted electrons by total exposure time
    rate_extracted = res.extracted_source_electrons / res.total_exposure_time_s
    rates.append(rate_extracted)
    names.append("Extracted Signal (Aperture)")
    
    table = Table(title=f"Photon Waterfall for {config_file}", header_style="bold magenta")
    table.add_column("Stage")
    table.add_column("Photons/e- per sec", justify="right")
    table.add_column("Stage Throughput", justify="right")
    table.add_column("Cumulative Throughput", justify="right")
    
    for i in range(len(rates)):
        r = rates[i]
        n = names[i]
        
        if i == 0:
            stage_th = 1.0
            cum_th = 1.0
        else:
            stage_th = r / rates[i-1] if rates[i-1] > 0 else 0
            cum_th = r / rates[0] if rates[0] > 0 else 0
            
        table.add_row(n, f"{r:,.1f}", f"{stage_th*100:.1f}%", f"{cum_th*100:.1f}%")
        
    console.print(table)

@app.command()
def demo():
    """Run the flagship synthetic demo."""
    import os
    
    # We create a demo yaml file
    demo_yaml = """schema_version: 1

source:
  type: point
  photometry:
    system: AB
    magnitude: 18.0
    band: johnson_v  # uses synphot standard bandpass
    
telescope:
  diameter_m: 0.5
  focal_length_mm: 4000.0
  obstruction_m: 0.15

detector:
  pixel_size_um: 3.76
  read_noise_e: 1.5
  dark_current_e_per_s_per_pix: 0.001
  full_well_e: 50000
  gain_e_per_adu: 1.0
  qe:
    value: 0.8  # Flat 80% QE for demo

site:
  seeing_fwhm_arcsec: 2.0
  atmosphere:
    transmission:
      value: 0.9
    airmass: 1.2
  sky:
    surface_brightness: 21.0
    sb_unit: mag/arcsec2
    photometry_system: AB
    band: johnson_v

observation:
  exposure_s: 300.0
  n_exposures: 10
  bandpass: johnson_v
  extraction_aperture_fwhm_multiplier: 1.5
"""
    with open("demo_observation.yaml", "w") as f:
        f.write(demo_yaml)
    
    console.print("[bold green]Created demo_observation.yaml[/bold green]")
    console.print("Running [bold cyan]photon-budget calculate demo_observation.yaml[/bold cyan]\n")
    
    calculate("demo_observation.yaml")

@app.command()
def demo_line():
    """Run the synthetic demo for a narrowband emission line."""
    import os
    
    demo_yaml = """schema_version: 1
source:
  type: point
  emission_lines:
    - wavelength_nm: 656.28  # H-alpha
      integrated_flux: 1e-15
      flux_unit: "erg / (cm2 s)"
      width_nm: 0.1
telescope:
  diameter_m: 0.5
  focal_length_mm: 4000.0
detector:
  pixel_size_um: 3.76
  read_noise_e: 1.5
  dark_current_e_per_s_per_pix: 0.001
  full_well_e: 50000
  gain_e_per_adu: 1.0
  qe:
    value: 0.8
site:
  seeing_fwhm_arcsec: 2.0
  atmosphere:
    transmission:
      value: 0.9
  sky:
    surface_brightness: 22.0
    sb_unit: mag/arcsec2
    photometry_system: AB
    band: johnson_v
observation:
  exposure_s: 600.0
  n_exposures: 5
  bandpass: johnson_v  # Note: A real narrowband filter would be used here. We use v for demo.
"""
    with open("demo_line.yaml", "w") as f:
        f.write(demo_yaml)
    
    console.print("[bold green]Created demo_line.yaml[/bold green]")
    console.print("Running [bold cyan]photon-budget calculate demo_line.yaml[/bold cyan]\n")
    calculate("demo_line.yaml")

@app.command()
def gui():
    """Launch the Streamlit GUI."""
    import os
    import subprocess
    gui_script = os.path.join(os.path.dirname(__file__), "..", "gui", "app.py")
    subprocess.run(["streamlit", "run", gui_script])

if __name__ == "__main__":
    app()
