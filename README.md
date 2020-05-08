# photon-budget

[Español](#español) · [English](#english)

---

## Español

Biblioteca Python y CLI para cálculos astronómicos de presupuesto fotónico, transmisión óptica y relación señal/ruido (SNR) en detectores CCD/CMOS.

Calcula tasas de fotones y fotoelectrones desde espectros o magnitudes de fuente a través de la transmisión atmosférica, la apertura del telescopio, los componentes ópticos, los filtros pasabanda y la eficiencia cuántica del detector mediante `astropy` y `synphot`, y evalúa componentes de varianza, SNR, saturación de píxel, tiempo de exposición requerido y magnitud límite.

### Alcance

- Fuentes puntuales (fotometría AB/Vega/ST, líneas de emisión gaussianas, archivos de espectro) y fuentes extendidas uniformes (brillo superficial).
- Área colectora con obstrucción central, escala de placa, binning y energía encerrada gaussiana/Moffat.
- Desglose de transmisión etapa por etapa (`atmosphere`, `optical_train`, `bandpass`, `qe` del detector).
- Presupuesto de ruido CCD/CMOS: ruido de disparo de la fuente, fondo de cielo, corriente oscura, ruido de lectura y verificación de saturación de pozo lleno / ADC en el píxel central.
- Resolvedores inversos para tiempo de exposición requerido (`solve_for_exposure`) y magnitud límite (`solve_for_limiting_magnitude`).
- CLI (`photon-budget` / `pbudget`) configurada mediante archivos YAML, más una interfaz local opcional en Streamlit (`[web]`).

### Instalación

Requiere Python 3.10+.

```bash
pip install -e .
```

Con dependencias de pruebas o interfaz web opcional:

```bash
pip install -e ".[dev]"
pip install -e ".[web]"
```

### Uso

#### CLI

```bash
# Generar demo_observation.yaml y ejecutar un cálculo de presupuesto
photon-budget demo

# Calcular libro mayor de electrones, fracciones de varianza y SNR
photon-budget calculate demo_observation.yaml

# Imprimir transmisión fotónica etapa por etapa
photon-budget losses demo_observation.yaml

# Resolver tiempo de exposición para una SNR objetivo
photon-budget exposure demo_observation.yaml --snr 100

# Resolver magnitud límite para una SNR objetivo
photon-budget limit demo_observation.yaml --snr 5

# Ejemplo de línea de emisión angosta (H-alpha)
photon-budget demo-line
```

`pbudget` se instala como alias de `photon-budget`.

#### Python

```python
import yaml
from photon_budget.models.config import PhotonBudgetConfig
from photon_budget.core.calculator import Calculator
from photon_budget.core.solvers import solve_for_exposure, solve_for_limiting_magnitude

with open("demo_observation.yaml", "r", encoding="utf-8") as f:
    config = PhotonBudgetConfig(**yaml.safe_load(f))

calc = Calculator(config)
result = calc.run_ledger()

print(result.extracted_source_electrons, result.snr, result.is_saturated)
print(solve_for_exposure(calc, target_snr=100.0))
print(solve_for_limiting_magnitude(calc, target_snr=5.0, t_sub=300.0, n_exp=10))
```

### Modelo

Para $N_{\text{exp}}$ exposiciones de duración $t_{\text{sub}}$ ($t_{\text{tot}} = N_{\text{exp}} t_{\text{sub}}$) extraídas sobre $N_{\text{pix}}$ píxeles:

$$\text{SNR} = \frac{S}{\sqrt{S + B + D + N_{\text{pix}} N_{\text{exp}} \sigma_{\text{RN}}^2}}$$

donde $S$ es la carga extraída de la fuente (escalada por la energía encerrada gaussiana $\text{EE}(r) = 1 - \exp(-r^2 / 2\sigma_{\text{PSF}}^2)$ para fuentes puntuales), $B$ es la carga del fondo de cielo, $D$ es la carga de corriente oscura y $\sigma_{\text{RN}}$ es el ruido de lectura RMS por píxel y lectura.

### Pruebas

```bash
pytest
```

### Licencia

El contenido original del repositorio se dedica al dominio público bajo [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) ([LICENSE](LICENSE)). Las dependencias externas de Python declaradas en `pyproject.toml` conservan sus respectivas licencias.

---

## English

Python library and CLI for astronomical photon-budget, optical throughput, and CCD/CMOS SNR calculations.

It computes photon and photoelectron rates from source spectra or magnitudes through atmospheric transmission, telescope aperture, optical components, bandpass filters, and detector quantum efficiency using `astropy` and `synphot`, then evaluates variance components, SNR, pixel saturation, required exposure time, and limiting magnitude.

### Scope

- Point sources (AB/Vega/ST photometry, Gaussian emission lines, spectrum files) and uniform extended sources (surface brightness).
- Collecting area with central obstruction, plate scale, binning, and Gaussian/Moffat encircled energy.
- Stage-by-stage throughput breakdown (`atmosphere`, `optical_train`, `bandpass`, detector `qe`).
- CCD/CMOS noise budget: source shot noise, sky background, dark current, read noise, and peak-pixel full-well / ADC saturation check.
- Inverse solvers for required exposure time (`solve_for_exposure`) and limiting magnitude (`solve_for_limiting_magnitude`).
- CLI (`photon-budget` / `pbudget`) driven by YAML configuration files, plus an optional local Streamlit interface (`[web]`).

### Installation

Requires Python 3.10+.

```bash
pip install -e .
```

With test or optional web UI dependencies:

```bash
pip install -e ".[dev]"
pip install -e ".[web]"
```

### Usage

#### CLI

```bash
# Generate demo_observation.yaml and run a budget calculation
photon-budget demo

# Compute electron ledger, variance fractions, and SNR
photon-budget calculate demo_observation.yaml

# Print stage-by-stage photon throughput
photon-budget losses demo_observation.yaml

# Solve exposure time for a target SNR
photon-budget exposure demo_observation.yaml --snr 100

# Solve limiting magnitude for a target SNR
photon-budget limit demo_observation.yaml --snr 5

# Narrowband emission-line example (H-alpha)
photon-budget demo-line
```

`pbudget` is installed as an alias for `photon-budget`.

#### Python

```python
import yaml
from photon_budget.models.config import PhotonBudgetConfig
from photon_budget.core.calculator import Calculator
from photon_budget.core.solvers import solve_for_exposure, solve_for_limiting_magnitude

with open("demo_observation.yaml", "r", encoding="utf-8") as f:
    config = PhotonBudgetConfig(**yaml.safe_load(f))

calc = Calculator(config)
result = calc.run_ledger()

print(result.extracted_source_electrons, result.snr, result.is_saturated)
print(solve_for_exposure(calc, target_snr=100.0))
print(solve_for_limiting_magnitude(calc, target_snr=5.0, t_sub=300.0, n_exp=10))
```

### Model

For $N_{\text{exp}}$ exposures of duration $t_{\text{sub}}$ ($t_{\text{tot}} = N_{\text{exp}} t_{\text{sub}}$) extracted over $N_{\text{pix}}$ pixels:

$$\text{SNR} = \frac{S}{\sqrt{S + B + D + N_{\text{pix}} N_{\text{exp}} \sigma_{\text{RN}}^2}}$$

where $S$ is extracted source charge (scaled by Gaussian encircled energy $\text{EE}(r) = 1 - \exp(-r^2 / 2\sigma_{\text{PSF}}^2)$ for point sources), $B$ is sky background charge, $D$ is dark current charge, and $\sigma_{\text{RN}}$ is read noise RMS per pixel per read.

### Tests

```bash
pytest
```

### License

Original repository content is dedicated to the public domain under [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) ([LICENSE](LICENSE)). External Python dependencies declared in `pyproject.toml` retain their respective licenses.
