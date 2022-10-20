# photon-budget

[![Deploy photon-budget to GitHub Pages](https://github.com/lorenhey/photon-budget/actions/workflows/deploy.yml/badge.svg)](https://github.com/lorenhey/photon-budget/actions/workflows/deploy.yml)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-06b6d4?style=flat&logo=google-chrome&logoColor=white)](https://lorenhey.github.io/photon-budget/api/)
[![Python](https://img.shields.io/badge/Python-3.10%20%7C%203.11%20%7C%203.12-3776ab?logo=python&logoColor=white)](https://www.python.org/)
[![Version](https://img.shields.io/badge/Version-v2.0.0-10b981)](https://github.com/lorenhey/photon-budget/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

`photon-budget` sigue el flujo de fotones desde una fuente astronómica, a través de la atmósfera y del sistema óptico del telescopio, hasta los electrones registrados por el detector, y construye a partir de ese flujo el presupuesto completo de señal y ruido.

Un motor transparente de contabilidad fotónica y banco metrológico de señal/ruido para astronomía observacional.

Accedé a la aplicación interactiva directamente en tu navegador:  
👉 **[https://lorenhey.github.io/photon-budget/](https://lorenhey.github.io/photon-budget/)**

---

## ✨ Características

- **Aplicación Web Interactiva Client-Side (Zero-Backend)**:
  - Interfaz responsiva con HTML5, Tailwind CSS, FontAwesome y renderizado matemático KaTeX.
  - Cálculo instantáneo y reactivo de la ecuación canónica de CCD.
- **Cadena Óptica & Cascada de Pérdidas Fotónicas**:
  - Tasa de fotones en la alta atmósfera (TOA), nivel del suelo con extinción Rayleigh y masa de aire $X = \sec(z)$, apertura del telescopio, reflectancia de espejos, filtros fotométricos y eficiencia cuántica del sensor ($\text{QE}$).
- **Tratamiento Riguroso de PSF & Energía Encerrada (EE)**:
  - Modelo gaussiano de seeing atmosférico y cálculo de la fracción de energía encerrada en función del radio de apertura fotométrica.
- **Diagnóstico Automático de Régimen de Ruido**:
  - *Source-Shot Limited* (dominado por la propia fuente).
  - *Sky-Background Limited* (dominado por la polución o fondo del cielo).
  - *Readout-Noise Limited* (dominado por ruido de lectura del sensor).
  - *Dark-Current Limited* (dominado por corriente térmica).
- **Control de Saturación de Píxel**:
  - Detección de pozo lleno (*Full Well capacity*) y saturación del convertidor ADC.
- **Cálculos Inversos**:
  - ¿Cuánto tiempo de exposición necesito para llegar a un SNR determinado (ej: 100)?
  - ¿Qué magnitud límite ($3\sigma$ o $5\sigma$) alcanzo con mi estrategia actual de tomas?
- **Gráficos SVG Interactivos**:
  - Cascada de pérdidas de fotones (*Waterfall Chart*).
  - Distribución proporcional de varianza de ruido (*Donut Chart*).
  - Curva de crecimiento de SNR vs. tiempo de exposición individual.
- **Catálogo Instrumental & Sitios**:
  - Presets de telescopios: *HST (2.40m)*, *VLT (8.20m)*, *CASLEO - Jorge Sahade (2.15m)*, *EABA - Bosque Alegre (1.54m)*, *Sondeo Robótico (0.50m)* y *Setup Astrofotográfico (0.25m)*.
  - Filtros: Johnson-Cousins ($U, B, V, R, I$) y SDSS ($u', g', r', i', z'$).
  - Cielos: *Reserva El Leoncito / Atacama*, *Rural*, *Suburbano*, *Luna Llena* y *Urbano*.
- **Emulador de Consola CLI**:
  - Comandos interactivos de `pbudget` / `photon-budget` (`calculate`, `losses`, `exposure`, `limit`, `presets`, `demo`, `help`).

---

## 🚀 Quickstart Web

Abrí **[https://lorenhey.github.io/photon-budget/](https://lorenhey.github.io/photon-budget/)** en cualquier navegador moderno:
1. Seleccioná un telescopio (ej: *CASLEO 2.15m* o *Sondeo Robótico 0.50m*) y una banda fotométrica (ej: *Johnson V*).
2. Ajustá la magnitud del objeto astronómico, el seeing y el brillo de fondo de cielo.
3. Observá el ledger de electrones acumulados, la relación señal/ruido (SNR) y el régimen de ruido dominante.
4. Utilizá la herramienta de cálculo inverso para resolver el tiempo necesario para alcanzar $\text{SNR} = 100$.

---

## 💻 Instalación & CLI en Python

### Instalación

```bash
pip install photon-budget
```

O utilizando `uv`:

```bash
uv tool install photon-budget
```

### Comandos de Terminal

```bash
# Calcular ledger fotónico a partir de un archivo YAML
photon-budget calculate observation.yaml

# Visualizar la cascada de pérdidas
photon-budget losses observation.yaml

# Resolver tiempo de exposición para un SNR objetivo
photon-budget exposure observation.yaml --snr 100

# Determinar magnitud límite para SNR = 5
photon-budget limit observation.yaml --snr 5

# Demostración guiada completa
photon-budget demo
```

---

## 📐 Formulación Matemática

### 1. Ecuación Canónica de Señal y Ruido CCD

$$\text{SNR} = \frac{S}{\sqrt{S + B + D + N_{\text{pix}} \cdot N_{\text{exp}} \cdot \sigma_{\text{RN}}^2}}$$

Donde:
- $S$: Electrones de la fuente dentro de la apertura ($\text{EE} \cdot R_{\text{src}} \cdot t_{\text{tot}}$).
- $B$: Electrones de fondo de cielo ($R_{\text{sky,pix}} \cdot N_{\text{pix}} \cdot t_{\text{tot}}$).
- $D$: Electrones de corriente oscura ($I_{\text{dark}} \cdot N_{\text{pix}} \cdot t_{\text{tot}}$).
- $\sigma_{\text{RN}}$: Ruido de lectura RMS por píxel.
- $N_{\text{pix}}$: Cantidad de píxeles comprendidos en la apertura de extracción fotométrica.
- $N_{\text{exp}}$: Número de tomas o subexposiciones.

### 2. Fracción de Energía Encerrada (EE)

$$\text{EE}(r) = 1 - \exp\left( -\frac{r^2}{2\sigma_{\text{PSF}}^2} \right), \quad \sigma_{\text{PSF}} = \frac{\text{FWHM}}{2.35482}$$

### 3. Extinción Atmosférica

$$T_{\text{atm}}(\lambda) = 10^{-0.4 \cdot k_\lambda \cdot X}$$

Donde $X = \sec(z)$ es la masa de aire y $k_\lambda$ es el coeficiente de extinción fotométrica en mag/airmass.

---

## 🧪 Tests

Ejecutá la suite de pruebas unitarias con pytest:

```bash
pytest
```

---

## 📄 Licencia

Este proyecto está bajo la [Licencia MIT](LICENSE).
