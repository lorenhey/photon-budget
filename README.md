# photon-budget

[![Deploy photon-budget to GitHub Pages](https://github.com/lorenhey/photon-budget/actions/workflows/deploy.yml/badge.svg)](https://github.com/lorenhey/photon-budget/actions/workflows/deploy.yml)
[![Sitio web](https://img.shields.io/badge/Web-GitHub%20Pages-003d82?style=flat)](https://lorenhey.github.io/photon-budget/)
[![Python](https://img.shields.io/badge/Python-3.10%20%7C%203.11%20%7C%203.12-333333?style=flat)](https://www.python.org/)
[![License: CC0-1.0](https://img.shields.io/badge/License-CC0%201.0-000000?style=flat)](https://creativecommons.org/publicdomain/zero/1.0/)

`photon-budget` sigue el flujo de fotones desde una fuente astronómica, a través de la atmósfera y del sistema óptico del telescopio, hasta los electrones registrados por el detector, y construye a partir de ese flujo el presupuesto completo de señal y ruido.

Interfaz web estática publicada en GitHub Pages:
[https://lorenhey.github.io/photon-budget/](https://lorenhey.github.io/photon-budget/)

---

## Alcance y funcionalidades

- **Interfaz web estática (HTML, CSS y JS puros, sin backend ni CDN externos)**:
  - Selector de tema visual `Sistema / Claro / Oscuro` (por defecto sigue la preferencia del sistema) con paletas clásicas blanco y negro.
  - Preajustes sincronizados de telescopios, fuentes (puntuales y extendidas), sitios de cielo y bandas fotométricas, más edición numérica directa de todos los parámetros físicos.
- **Libro mayor de fotones (cascada del tren óptico)**:
  - Desglose auditable desde el flujo incidente en el tope de la atmósfera (TOA) sobre el área geométrica, extinción atmosférica $T_{\text{atm}} = 10^{-0.4 k_\lambda X}$, obstrucción central, transmitancia óptica y de filtro, eficiencia cuántica ($\text{QE}$) y fracción de energía encerrada ($\text{EE}$) en la apertura de extracción.
  - Identificación directa de la etapa con mayor pérdida de fotones.
- **Presupuesto de electrones y varianza (ecuación CCD)**:
  - Contabilidad de señal de fuente ($S$), fondo de cielo ($B$), corriente oscura ($D$) y ruido de lectura ($N_{\text{pix}} N_{\text{exp}} \sigma_{\text{RN}}^2$).
  - Diagnóstico del régimen dominante de ruido (*source shot*, *sky background*, *read noise* o *dark current*) y control de saturación del píxel central respecto de la capacidad de pozo lleno (*full well*).
- **Gráficos SVG locales**:
  - Cascada horizontal de transmisión acumulada en el tren óptico.
  - Curva de crecimiento de SNR frente al tiempo por subexposición (con referencia de toma individual y umbral vertical de saturación).
- **Cuatro solucionadores inversos**:
  - Tiempo total de exposición requerido para un SNR objetivo.
  - Magnitud (o brillo superficial) límite para un SNR objetivo.
  - Subexposición máxima antes de alcanzar una fracción objetivo de pozo lleno.
  - Subexposición mínima para que la varianza de cielo supere a la de lectura por píxel en una razón dada ($B_{\text{pix}} / \sigma_{\text{RN}}^2$).
- **Catálogo de referencia integrado**:
  - 10 bandas fotométricas: Johnson-Cousins ($U, B, V, R, I$) y SDSS ($u', g', r', i', z'$).
  - 6 configuraciones de telescopio y detector (sondeo robótico 0.50 m, CASLEO 2.15 m, EABA 1.54 m, VLT 8.20 m, HST 2.40 m y reflector portátil 0.25 m).
- **Motor Python completo y CLI (`photon-budget` / `pbudget`)**:
  - Integración espectral con `astropy.units` y `synphot`, archivos de configuración YAML reproducibles, líneas de emisión angostas y GUI opcional con Streamlit.

---

## Uso rápido en web

Abrí [https://lorenhey.github.io/photon-budget/](https://lorenhey.github.io/photon-budget/) (o serví localmente la raíz del repositorio con `python -m http.server`):

1. Elegí un telescopio, una fuente (puntual o extendida), un sitio de cielo y una banda fotométrica, o ajustá los campos numéricos en el panel izquierdo.
2. Revisá la cascada de pérdidas fotónicas y el presupuesto de electrones y varianza en la apertura de extracción.
3. Consultá la curva SNR vs. tiempo de subexposición y los cuatro solucionadores inversos.

*Nota técnica:* la interfaz web cliente utiliza una aproximación de banda rectangular centrada en $\lambda_0$ de ancho $\Delta\lambda$ para operar sin backend. Para integración espectral completa sobre curvas tabuladas y líneas de emisión, utilizá el paquete Python.

---

## Instalación y CLI en Python

```bash
# Instalación local en modo editable
pip install -e .

# O con dependencias opcionales de pruebas / interfaz Streamlit
pip install -e ".[dev,web]"
```

Comandos disponibles en la CLI (`photon-budget` o `pbudget`):

```bash
# Generar demo_observation.yaml y ejecutar el cálculo completo
photon-budget demo

# Calcular el ledger de electrones y autopsia de ruido desde YAML
photon-budget calculate demo_observation.yaml

# Mostrar la cascada de pérdidas fotónicas por etapa
photon-budget losses demo_observation.yaml

# Resolver tiempo de exposición para un SNR objetivo
photon-budget exposure demo_observation.yaml --snr 100

# Determinar magnitud límite para un SNR objetivo
photon-budget limit demo_observation.yaml --snr 5

# Demostración de línea de emisión angosta (H-alpha)
photon-budget demo-line

# Lanzar interfaz local opcional en Streamlit (requiere extra [web])
photon-budget gui
```

---

## Formulación matemática

### 1. Ecuación canónica de señal y ruido CCD

$$\text{SNR} = \frac{S}{\sqrt{S + B + D + N_{\text{pix}} \cdot N_{\text{exp}} \cdot \sigma_{\text{RN}}^2}}$$

Donde:
- $S$: electrones de la fuente dentro de la apertura de extracción ($\text{EE} \cdot \dot{N}_{\text{src}} \cdot t_{\text{tot}}$ para fuentes puntuales, o tasa superficial integrada en $\Omega_{\text{ap}}$ para fuentes extendidas).
- $B$: electrones de fondo de cielo acumulados en los $N_{\text{pix}}$ píxeles de la apertura.
- $D$: electrones de corriente oscura ($I_{\text{dark}} \cdot N_{\text{pix}} \cdot t_{\text{tot}}$).
- $\sigma_{\text{RN}}$: ruido de lectura RMS por píxel y lectura.
- $N_{\text{exp}}$: número de subexposiciones de duración $t_{\text{sub}}$ ($t_{\text{tot}} = N_{\text{exp}} \cdot t_{\text{sub}}$).

### 2. Fracción de energía encerrada (PSF gaussiana)

$$\text{EE}(r) = 1 - \exp\!\left(-\frac{r^2}{2\sigma_{\text{PSF}}^2}\right), \qquad \sigma_{\text{PSF}} = \frac{\text{FWHM}}{2.35482}$$

### 3. Extinción atmosférica (modelo analítico por banda)

$$T_{\text{atm}}(\lambda) = 10^{-0.4 \cdot k_\lambda \cdot X}$$

donde $X$ es la masa de aire ($X = 0$ fuera de la atmósfera) y $k_\lambda$ el coeficiente de extinción en mag/airmass.

---

## Pruebas

```bash
pytest
```

---

## Licencia y dedicación al dominio público

Toda la obra original de este repositorio (código fuente Python, tests, configuraciones de ejemplo, documentación e interfaz web estática, la cual no embebe librerías ni activos de terceros) se dedica al dominio público bajo **CC0 1.0 Universal (Public Domain Dedication)**.

- Resumen legible: [https://creativecommons.org/publicdomain/zero/1.0/](https://creativecommons.org/publicdomain/zero/1.0/)
- Texto legal íntegro: [LICENSE](LICENSE)

Las dependencias externas de Python declaradas en `pyproject.toml` (`astropy`, `numpy`, `pandas`, `pydantic`, `scipy`, `rich`, `synphot`, `typer` y las opcionales `streamlit`, `matplotlib`, `pytest`) se instalan por separado mediante gestor de paquetes y conservan sus licencias originales respectivas.
