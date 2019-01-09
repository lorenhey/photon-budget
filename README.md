# photon-budget

`photon-budget` sigue el flujo de fotones desde una fuente astronómica, a través de la atmósfera y del sistema óptico, hasta los electrones registrados por el detector, y construye a partir de ese flujo el presupuesto completo de señal y ruido.

Un motor transparente de contabilidad fotónica para astronomía.

## Instalación

```bash
uv pip install -e .
```

## Demo

Ejecutá el demo insignia con un escenario astronómico completo:

```bash
photon-budget demo
```

## Comandos Principales

### Ledger fotónico y cálculo de SNR

```bash
photon-budget calculate observation.yaml
```

### Cascada de Pérdidas de Fotones

Averiguá dónde se pierden tus fotones a través del tren óptico:

```bash
photon-budget losses observation.yaml
```

### Cálculos inversos

¿Cuánto tiempo de exposición necesito para llegar a un SNR de 100?

```bash
photon-budget exposure observation.yaml --snr 100
```

¿Qué magnitud límite alcanzo con mi exposición actual y un SNR de 5?

```bash
photon-budget limit observation.yaml --snr 5
```

## Estructura de Configuración (YAML)

El motor utiliza un esquema estricto (Pydantic) para asegurar consistencia física:

```yaml
schema_version: 1
source:
  type: point
  photometry:
    system: AB
    magnitude: 18.0
    band: johnson_v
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
    value: 0.8
site:
  seeing_fwhm_arcsec: 2.0
  atmosphere:
    transmission:
      value: 0.9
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
```
