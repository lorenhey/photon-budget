"""Interfaz de línea de comandos para photon-budget.
/ Command-line interface for photon-budget."""

import typer
import yaml
from rich.console import Console
from rich.table import Table
from rich.panel import Panel

from ..models.config import PhotonBudgetConfig
from ..core.calculator import Calculator
from ..core.solvers import solve_for_exposure, solve_for_limiting_magnitude

app = typer.Typer(
    help="Presupuesto fotónico: motor astronómico de exposición y SNR / Photon Budget: Astronomical Exposure and SNR Engine"
)
console = Console()


def load_config(file_path: str) -> PhotonBudgetConfig:
    with open(file_path, "r", encoding="utf-8") as f:
        data = yaml.safe_load(f)
    return PhotonBudgetConfig(**data)


@app.command()
def calculate(
    config_file: str = typer.Argument(
        ..., help="Ruta al archivo YAML de observación / Path to observation YAML file"
    ),
):
    """Calcular el presupuesto fotónico y mostrar el libro mayor / Calculate the photon budget and display the ledger."""
    config = load_config(config_file)
    calc = Calculator(config)

    with console.status("Ejecutando motor de presupuesto fotónico... / Running photon budget engine..."):
        res = calc.run_ledger()

    console.print(Panel(f"[bold blue]Libro mayor fotónico / Photon Ledger: {config_file}[/bold blue]"))

    table = Table(show_header=True, header_style="bold magenta")
    table.add_column("Métrica / Metric")
    table.add_column("Valor / Value", justify="right")

    table.add_row("Electrones de fuente (apertura) / Source Electrons (aperture)", f"{res.extracted_source_electrons:,.1f}")
    table.add_row("Electrones de cielo (apertura) / Sky Electrons (aperture)", f"{res.extracted_sky_electrons:,.1f}")
    table.add_row("Electrones oscuros (apertura) / Dark Electrons (aperture)", f"{res.extracted_dark_electrons:,.1f}")
    table.add_row("Varianza de lectura / Read Variance", f"{res.read_variance:,.1f}")
    table.add_row("Varianza total / Total Variance", f"{res.total_variance:,.1f}")
    table.add_row("SNR", f"{res.snr:.2f}", style="bold green")
    table.add_row("Electrones píxel pico / Peak Pixel Electrons", f"{res.peak_pixel_electrons:,.1f}")
    table.add_row("Saturado / Saturated", "[red]SÍ / YES[/red]" if res.is_saturated else "[green]NO[/green]")

    console.print(table)

    # Noise Autopsy
    console.print("\n[bold]Desglose de ruido (fracciones de varianza) / Noise Autopsy (Variance Fractions):[/bold]")
    tot = res.total_variance
    if tot > 0:
        sv = res.source_variance / tot * 100
        skv = res.sky_variance / tot * 100
        dv = res.dark_variance / tot * 100
        rv = res.read_variance / tot * 100
        console.print(f"  Disparo de fuente / Source Shot Noise: {sv:5.1f}%")
        console.print(f"  Fondo de cielo / Sky Shot Noise:       {skv:5.1f}%")
        console.print(f"  Corriente oscura / Dark Shot Noise:    {dv:5.1f}%")
        console.print(f"  Ruido de lectura / Read Noise:         {rv:5.1f}%")

        dominant = max(
            [
                ("fuente / source", sv),
                ("cielo / sky", skv),
                ("corriente oscura / dark", dv),
                ("lectura / read", rv),
            ],
            key=lambda x: x[1],
        )
        console.print(f"\nFuente de ruido dominante / Dominant noise source: [bold yellow]{dominant[0]}[/bold yellow]")


@app.command()
def exposure(
    config_file: str = typer.Argument(
        ..., help="Ruta al archivo YAML de observación / Path to observation YAML file"
    ),
    snr: float = typer.Option(20.0, help="SNR objetivo / Target SNR"),
):
    """Calcular tiempo de exposición requerido para la SNR objetivo / Find required exposure time for target SNR."""
    config = load_config(config_file)
    calc = Calculator(config)
    t = solve_for_exposure(calc, snr)
    console.print(
        f"Tiempo de exposición total requerido / Required total exposure time (SNR={snr}): [bold green]{t:.2f} s[/bold green]"
    )


@app.command()
def limit(
    config_file: str = typer.Argument(
        ..., help="Ruta al archivo YAML de observación / Path to observation YAML file"
    ),
    snr: float = typer.Option(5.0, help="SNR objetivo / Target SNR"),
):
    """Calcular magnitud límite para la SNR objetivo / Find limiting magnitude for target SNR."""
    config = load_config(config_file)
    calc = Calculator(config)
    mag = solve_for_limiting_magnitude(calc, snr, config.observation.exposure_s, config.observation.n_exposures)
    console.print(
        f"Magnitud límite / Limiting magnitude (SNR={snr}): [bold green]{mag:.2f}[/bold green]"
    )


@app.command()
def losses(
    config_file: str = typer.Argument(
        ..., help="Ruta al archivo YAML de observación / Path to observation YAML file"
    ),
):
    """Mostrar cascada de pérdidas fotónicas / Show the photon loss waterfall."""
    config = load_config(config_file)
    calc = Calculator(config)

    from synphot import Observation as SynObservation
    from synphot import SpectralElement
    from ..core.spectra import build_source_spectrum, load_curve
    import os

    source_sp = build_source_spectrum(config.source)
    area = calc.get_collecting_area()

    bp = None
    if hasattr(config.observation, "bandpass") and config.observation.bandpass:
        try:
            bp = SpectralElement.from_filter(config.observation.bandpass)
        except Exception:
            if os.path.exists(config.observation.bandpass):
                bp = SpectralElement.from_file(config.observation.bandpass)
            else:
                console.print(f"[red]Error: banda desconocida / Unknown band {config.observation.bandpass}[/red]")
                return
    else:
        console.print(
            "[red]Error: el comando 'losses' requiere un bandpass en la configuración / 'losses' command requires a bandpass in the observation config.[/red]"
        )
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
    names.append("Tope de atmósfera / Top of Atmosphere")

    # 2. Atmosphere
    atm = load_curve(config.site.atmosphere.transmission)
    current_sys = bp * atm
    obs = SynObservation(source_sp, current_sys)
    try:
        r = obs.countrate(area=area).value
    except Exception:
        r = 0.0
    rates.append(r)
    names.append("Tras atmósfera / After Atmosphere")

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
            names.append(f"Tras / After {comp.id} ({comp.type})")

    # 4. Detector QE
    qe = load_curve(config.detector.qe)
    current_sys = current_sys * qe
    obs = SynObservation(source_sp, current_sys)
    try:
        r = obs.countrate(area=area).value
    except Exception:
        r = 0.0
    rates.append(r)
    names.append("Fotoelectrones generados / Generated Photoelectrons")

    # 5. Extraction Aperture
    res = calc.run_ledger()
    rate_extracted = res.extracted_source_electrons / res.total_exposure_time_s
    rates.append(rate_extracted)
    names.append("Señal extraída (apertura) / Extracted Signal (Aperture)")

    table = Table(title=f"Cascada fotónica / Photon Waterfall: {config_file}", header_style="bold magenta")
    table.add_column("Etapa / Stage")
    table.add_column("Fotones/e- por s / Photons/e- per sec", justify="right")
    table.add_column("Transmisión etapa / Stage Throughput", justify="right")
    table.add_column("Acumulado / Cumulative Throughput", justify="right")

    for i in range(len(rates)):
        r = rates[i]
        n = names[i]

        if i == 0:
            stage_th = 1.0
            cum_th = 1.0
        else:
            stage_th = r / rates[i - 1] if rates[i - 1] > 0 else 0
            cum_th = r / rates[0] if rates[0] > 0 else 0

        table.add_row(n, f"{r:,.1f}", f"{stage_th*100:.1f}%", f"{cum_th*100:.1f}%")

    console.print(table)


@app.command()
def demo():
    """Ejecutar la demostración sintética principal / Run the flagship synthetic demo."""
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
    with open("demo_observation.yaml", "w", encoding="utf-8") as f:
        f.write(demo_yaml)

    console.print("[bold green]Creado / Created demo_observation.yaml[/bold green]")
    console.print("Ejecutando / Running [bold cyan]photon-budget calculate demo_observation.yaml[/bold cyan]\n")

    calculate("demo_observation.yaml")


@app.command()
def demo_line():
    """Ejecutar demostración sintética de línea de emisión angosta / Run the synthetic demo for a narrowband emission line."""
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
    with open("demo_line.yaml", "w", encoding="utf-8") as f:
        f.write(demo_yaml)

    console.print("[bold green]Creado / Created demo_line.yaml[/bold green]")
    console.print("Ejecutando / Running [bold cyan]photon-budget calculate demo_line.yaml[/bold cyan]\n")
    calculate("demo_line.yaml")


@app.command()
def gui():
    """Iniciar la interfaz local en Streamlit / Launch the Streamlit GUI."""
    import os
    import subprocess

    gui_script = os.path.join(os.path.dirname(__file__), "..", "gui", "app.py")
    subprocess.run(["streamlit", "run", gui_script])


if __name__ == "__main__":
    app()
