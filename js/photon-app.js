/**
 * photon-budget — Web Application Controller (ES / EN)
 * Pure vanilla JS: offline ES/EN switcher, theme manager (system/light/dark),
 * synchronized parameter form, auditable photon cascade, CCD ledger,
 * scientific SVG plots, inverse solvers, and dynamic reference catalog tables.
 */

document.addEventListener('DOMContentLoaded', () => {
  const THEME_STORAGE_KEY = 'photon-budget-theme';
  const LANG_STORAGE_KEY = 'photon-budget-lang';

  const I18N = {
    es: {
      page_title: 'photon-budget — Presupuesto fotónico y cálculo de SNR astronómico',
      site_subtitle: 'Libro mayor de fotones, ecuación CCD de relación señal/ruido y planificación de exposiciones.',
      lang_label: 'Idioma:',
      theme_label: 'Tema:',
      theme_system: 'Sistema',
      theme_light: 'Claro',
      theme_dark: 'Oscuro',
      btn_print: 'Imprimir',
      link_github: 'Repositorio GitHub',
      nav_calc: 'Parámetros y cálculo',
      nav_cascade: 'Cascada fotónica',
      nav_ledger: 'Presupuesto CCD',
      nav_snr: 'Curva SNR',
      nav_inverse: 'Cálculos inversos',
      nav_catalog: 'Catálogo instrumental',
      nav_model: 'Formulación y supuestos',
      nav_cli: 'CLI en Python',
      legend_presets: 'Preajustes de observación',
      lbl_preset_tel: 'Telescopio y detector',
      lbl_preset_src: 'Fuente astronómica',
      lbl_preset_sky: 'Sitio y brillo de cielo',
      lbl_band: 'Banda fotométrica',
      btn_reset: 'Restablecer valores',
      legend_source: 'Fuente y fondo de cielo',
      src_point: 'Puntual',
      src_extended: 'Extendida',
      lbl_mag_point: 'Magnitud <span class="field-unit">(mag)</span>',
      lbl_mag_ext: 'Brillo superficial <span class="field-unit">(mag/arcsec²)</span>',
      lbl_sky_mag: 'Cielo <span class="field-unit">(mag/arcsec²)</span>',
      legend_atm_opt: 'Atmósfera y óptica',
      lbl_airmass: 'Masa de aire <var>X</var> <span class="field-unit">(0 = espacio)</span>',
      lbl_seeing: 'Seeing FWHM <span class="field-unit">(")</span>',
      lbl_diameter: 'Apertura <var>D</var> <span class="field-unit">(m)</span>',
      lbl_obstruction: 'Obstrucción central <var>d</var> <span class="field-unit">(m)</span>',
      lbl_focal: 'Focal <var>F</var> <span class="field-unit">(mm)</span>',
      lbl_opt_th: 'Transmitancia óptica + filtro <span class="field-unit">(%)</span>',
      legend_detector: 'Detector y estrategia de exposición',
      lbl_pixel: 'Tamaño de píxel <span class="field-unit">(µm)</span>',
      lbl_binning: 'Binning',
      lbl_qe: 'Eficiencia cuántica QE <span class="field-unit">(%)</span>',
      lbl_rn: 'Ruido de lectura <span class="field-unit">(e⁻ RMS)</span>',
      lbl_dark: 'Corriente oscura <span class="field-unit">(e⁻/s/pix)</span>',
      lbl_fw: 'Pozo lleno <span class="field-unit">(e⁻)</span>',
      lbl_tsub: 'Subexposición <var>t</var><sub>sub</sub> <span class="field-unit">(s)</span>',
      lbl_nexp: 'Número de tomas <var>N</var><sub>exp</sub>',
      lbl_ap: 'Radio apertura <span class="field-unit">(× FWHM)</span>',
      sum_th_snr: 'SNR total',
      sum_th_time: 'Integración',
      sum_th_regime: 'Régimen dominante',
      sum_th_peak: 'Píxel central',
      sum_th_ap: 'Escala y apertura',
      h2_cascade: '1. Libro mayor de fotones en el tren óptico',
      cas_th_stage: 'Etapa del sistema',
      cas_th_factor: 'Factor de etapa',
      cas_th_rate: 'Tasa resultante',
      cas_th_cum: 'Acumulado',
      h2_ledger: '2. Presupuesto de electrones y varianza (ecuación CCD)',
      led_th_term: 'Término en la apertura',
      led_th_rate: 'Tasa / parám.',
      led_th_cum: 'Acumulado',
      led_th_var: 'Varianza (e⁻²)',
      h2_snr_curve: '3. Progresión de SNR frente al tiempo de subexposición',
      h2_inverse: '4. Problemas inversos',
      inv_h3_exp: 'Tiempo requerido para SNR objetivo',
      inv_h3_lim: 'Magnitud límite de detección',
      inv_h3_sat: 'Subexposición máxima antes de saturar',
      inv_h3_sky: 'Subexposición mínima limitada por cielo',
      inv_lbl_well: 'Pozo (%):',
      btn_calc: 'Calcular',
      cat_h2: 'Catálogo de bandas fotométricas y telescopios de referencia',
      cat_note: 'Los valores de las tablas coinciden exactamente con los parámetros usados por el motor cliente. Podés cargar cualquier banda o instrumento directamente en el cálculo superior.',
      cat_h3_bands: 'Bandas fotométricas (Johnson-Cousins y SDSS)',
      cat_th_band: 'Banda',
      cat_th_sys: 'Sistema',
      cat_th_action: 'Acción',
      cat_h3_tel: 'Telescopios y detectores preconfigurados',
      cat_th_inst: 'Instrumento / sitio',
      cat_th_pix: 'Píxel (µm)',
      btn_use: 'Usar',
      btn_load: 'Cargar',
      mod_h2: 'Formulación matemática y alcance del modelo',
      mod_intro: 'El cálculo sigue el haz desde el flujo incidente en el tope de la atmósfera (TOA) hasta los fotoelectrones extraídos en la apertura fotométrica, conservando explícitamente cada factor de pérdida.',
      mod_h3_1: '1. Flujo fotónico y transmisión en el tren óptico',
      mod_p1: 'En esta interfaz cliente se utiliza una aproximación de banda rectangular centrada en <var>λ</var><sub>0</sub> de ancho Δ<var>λ</var> con flujo de referencia <var>F</var><sub>0</sub> y energía de fotón <var>E</var><sub>γ</sub> = <var>hc</var>/<var>λ</var><sub>0</sub>. La transmisión atmosférica se parametriza mediante la ley de extinción <var>T</var><sub>atm</sub> = 10<sup>−0.4 <var>k</var> <var>X</var></sup>, y el área efectiva descuenta la obstrucción central <var>A</var><sub>eff</sub> = (π/4)(<var>D</var>² − <var>d</var>²).',
      mod_note1: 'Nota de alcance: el paquete Python completo (<code>photon-budget</code>) integra espectros tabulados, líneas de emisión y curvas de transmisión dependientes de λ mediante <code>astropy.units</code> y <code>synphot</code>. Esta interfaz web estática evalúa el modelo analítico por banda para inspección inmediata sin backend. En ambos motores, el brillo superficial de cielo configurado se propaga con el mismo throughput del sistema.',
      mod_h3_2: '2. Ecuación canónica CCD de relación señal/ruido',
      mod_p2a: 'Para <var>N</var><sub>exp</sub> subexposiciones de duración <var>t</var><sub>sub</sub> (<var>t</var><sub>tot</sub> = <var>N</var><sub>exp</sub> · <var>t</var><sub>sub</sub>) y una apertura de extracción que abarca <var>N</var><sub>pix</sub> píxeles:',
      mod_p2b: 'donde <var>S</var> = EE(<var>r</var>) · <var>Ṅ</var><sub>e⁻</sub> · <var>t</var><sub>tot</sub> es la señal de la fuente en la apertura (para fuentes extendidas se integra sobre el área angular Ω<sub>ap</sub> = π<var>r</var>²), <var>B</var> son los fotoelectrones del cielo, <var>D</var> = <var>I</var><sub>dark</sub> · <var>N</var><sub>pix</sub> · <var>t</var><sub>tot</sub> es la corriente oscura térmica y σ<sub>RN</sub> es el ruido de lectura RMS por píxel y lectura.',
      mod_h3_3: '3. PSF gaussiana y energía encerrada',
      mod_p3: 'Aproximando la PSF por una gaussiana bidimensional de desviación estándar σ<sub>PSF</sub> = FWHM / 2.35482, la fracción de energía encerrada dentro de un radio <var>r</var> es:',
      mod_f3: 'EE(<var>r</var>) = 1 − exp(−<var>r</var>² / (2σ<sub>PSF</sub>²)) &nbsp;&nbsp;·&nbsp;&nbsp; <var>r</var><sub>opt</sub> ≈ 1.346 σ<sub>PSF</sub> ≈ 0.57 FWHM (límite dominado por cielo)',
      mod_h3_4: '4. Regímenes asintóticos de ruido',
      mod_th_reg: 'Régimen',
      mod_th_cond: 'Condición dominante',
      mod_th_scale: 'Escalado de SNR',
      mod_reg_shot: 'Disparo de fuente (shot)',
      mod_reg_sky: 'Fondo de cielo',
      mod_reg_rn: 'Ruido de lectura',
      cli_h2: 'Uso desde línea de comandos (paquete Python)',
      cli_p: 'Para integración espectral completa con <code>astropy</code> y <code>synphot</code>, configuraciones YAML reproducibles y líneas de emisión angostas, ejecutá el motor Python localmente:',
      cli_code: `# Instalar dependencias en entorno local (con uv o pip)
pip install -e .

# Generar configuración de ejemplo y calcular ledger completo
photon-budget demo

# Calcular presupuesto fotónico y cascada de pérdidas desde YAML
photon-budget calculate demo_observation.yaml
photon-budget losses demo_observation.yaml

# Resolver tiempo de exposición y magnitud límite
photon-budget exposure demo_observation.yaml --snr 100
photon-budget limit demo_observation.yaml --snr 5

# Demostración de línea de emisión angosta (H-alpha)
photon-budget demo-line`,
      footer_title: '<strong>photon-budget</strong> — Motor de contabilidad fotónica y cálculo de SNR para astronomía observacional.',
      footer_license: 'Obra original dedicada al dominio público bajo <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0 1.0 Universal (Public Domain Dedication)</a> (<a href="https://github.com/lorenhey/photon-budget/blob/master/LICENSE" target="_blank" rel="noopener noreferrer">LICENSE</a>). Las dependencias externas de Python conservan sus licencias originales.',
      footer_static: 'Sitio estático local sin dependencias externas en navegador.',
      regimes: {
        source_shot: 'Disparo de fuente (shot)',
        sky_background: 'Fondo de cielo',
        read_noise: 'Ruido de lectura',
        dark_current: 'Corriente oscura',
        none: 'Sin ruido'
      },
      bottleneck_prefix: 'Cuello',
      saturated: 'SATURADO',
      linear: 'Lineal',
      toa_ext: 'Flujo TOA en apertura / m²',
      toa_pt: 'Flujo incidente TOA (por m²)',
      unit_ph: 'fot/s',
      unit_ph_m2: 'fot/s/m²',
      geom_area: 'Área geométrica',
      eff_area: 'Área efectiva',
      net_trans: 'Transmisión neta TOA→señal',
      largest_loss: '(mayor pérdida)',
      led_src: 'Señal de la fuente (S)',
      led_sky: 'Fondo de cielo en apertura (B)',
      led_dark: 'Corriente oscura en apertura (D)',
      led_rn: 'Ruido de lectura (N_pix · N_exp · σ_RN²)',
      led_tot_var: 'Varianza total (σ_total²)',
      led_snr: 'Relación señal / ruido (SNR)',
      led_peak: 'Píxel central / pozo lleno',
      inv_exp_detail: (n, perSub, single) => `Con ${n} tomas: ${perSub.toFixed(1)} s/toma · En 1 toma: ${single}`,
      inv_unreachable: 'No alcanzable',
      inv_zero_sig: 'Tasa de señal nula en las condiciones actuales.',
      inv_lim_detail: (band, snr, dur) => `Banda ${band}, SNR = ${snr.toFixed(1)} en ${dur}`,
      inv_out_of_range: 'Fuera de rango',
      inv_check_params: 'Revisá señal y parámetros de exposición.',
      inv_sat_detail: (pct, eVal, full) => `Al ${pct.toFixed(0)}% del pozo (${eVal.toFixed(0)} e⁻) · 100% pozo en ${full}`,
      inv_sky_detail: (ratio) => `Criterio B_pix = ${ratio.toFixed(1)} × σ_RN² por píxel y toma`,
      inv_zero_sky: 'Tasa de cielo nula por píxel.'
    },
    en: {
      page_title: 'photon-budget — Astronomical Photon Budget & SNR Calculator',
      site_subtitle: 'Photon accounting ledger, CCD signal-to-noise ratio equation, and exposure planning.',
      lang_label: 'Language:',
      theme_label: 'Theme:',
      theme_system: 'System',
      theme_light: 'Light',
      theme_dark: 'Dark',
      btn_print: 'Print',
      link_github: 'GitHub Repository',
      nav_calc: 'Parameters & calc',
      nav_cascade: 'Photon cascade',
      nav_ledger: 'CCD budget',
      nav_snr: 'SNR curve',
      nav_inverse: 'Inverse solvers',
      nav_catalog: 'Instrument catalog',
      nav_model: 'Formulation & scope',
      nav_cli: 'Python CLI',
      legend_presets: 'Observation presets',
      lbl_preset_tel: 'Telescope & detector',
      lbl_preset_src: 'Astronomical source',
      lbl_preset_sky: 'Site & sky brightness',
      lbl_band: 'Photometric band',
      btn_reset: 'Reset defaults',
      legend_source: 'Source & sky background',
      src_point: 'Point',
      src_extended: 'Extended',
      lbl_mag_point: 'Magnitude <span class="field-unit">(mag)</span>',
      lbl_mag_ext: 'Surface brightness <span class="field-unit">(mag/arcsec²)</span>',
      lbl_sky_mag: 'Sky <span class="field-unit">(mag/arcsec²)</span>',
      legend_atm_opt: 'Atmosphere & optics',
      lbl_airmass: 'Airmass <var>X</var> <span class="field-unit">(0 = space)</span>',
      lbl_seeing: 'Seeing FWHM <span class="field-unit">(")</span>',
      lbl_diameter: 'Aperture <var>D</var> <span class="field-unit">(m)</span>',
      lbl_obstruction: 'Central obstruction <var>d</var> <span class="field-unit">(m)</span>',
      lbl_focal: 'Focal length <var>F</var> <span class="field-unit">(mm)</span>',
      lbl_opt_th: 'Optical + filter throughput <span class="field-unit">(%)</span>',
      legend_detector: 'Detector & exposure strategy',
      lbl_pixel: 'Pixel size <span class="field-unit">(µm)</span>',
      lbl_binning: 'Binning',
      lbl_qe: 'Quantum efficiency QE <span class="field-unit">(%)</span>',
      lbl_rn: 'Read noise <span class="field-unit">(e⁻ RMS)</span>',
      lbl_dark: 'Dark current <span class="field-unit">(e⁻/s/pix)</span>',
      lbl_fw: 'Full well <span class="field-unit">(e⁻)</span>',
      lbl_tsub: 'Subexposure <var>t</var><sub>sub</sub> <span class="field-unit">(s)</span>',
      lbl_nexp: 'Number of exposures <var>N</var><sub>exp</sub>',
      lbl_ap: 'Aperture radius <span class="field-unit">(× FWHM)</span>',
      sum_th_snr: 'Total SNR',
      sum_th_time: 'Integration',
      sum_th_regime: 'Dominant regime',
      sum_th_peak: 'Peak pixel',
      sum_th_ap: 'Scale & aperture',
      h2_cascade: '1. Optical train photon ledger',
      cas_th_stage: 'System stage',
      cas_th_factor: 'Stage factor',
      cas_th_rate: 'Resulting rate',
      cas_th_cum: 'Cumulative',
      h2_ledger: '2. Electron & variance budget (CCD equation)',
      led_th_term: 'Term in aperture',
      led_th_rate: 'Rate / param.',
      led_th_cum: 'Cumulative',
      led_th_var: 'Variance (e⁻²)',
      h2_snr_curve: '3. SNR progression vs. subexposure time',
      h2_inverse: '4. Inverse problems',
      inv_h3_exp: 'Required exposure for target SNR',
      inv_h3_lim: 'Limiting detection magnitude',
      inv_h3_sat: 'Max subexposure before saturation',
      inv_h3_sky: 'Min sky-limited subexposure',
      inv_lbl_well: 'Well (%):',
      btn_calc: 'Calculate',
      cat_h2: 'Photometric bands and reference telescope catalog',
      cat_note: 'Table values match the exact parameters used by the client-side engine. You can load any band or instrument directly into the calculator above.',
      cat_h3_bands: 'Photometric bands (Johnson-Cousins & SDSS)',
      cat_th_band: 'Band',
      cat_th_sys: 'System',
      cat_th_action: 'Action',
      cat_h3_tel: 'Preconfigured telescopes & detectors',
      cat_th_inst: 'Instrument / site',
      cat_th_pix: 'Pixel (µm)',
      btn_use: 'Use',
      btn_load: 'Load',
      mod_h2: 'Mathematical formulation and model scope',
      mod_intro: 'The calculation tracks the beam from the incident flux at top of atmosphere (TOA) to the photoelectrons extracted in the photometric aperture, preserving every loss factor explicitly.',
      mod_h3_1: '1. Photon flux and optical train throughput',
      mod_p1: 'This client-side interface uses a rectangular passband approximation centered at <var>λ</var><sub>0</sub> of width Δ<var>λ</var> with reference flux <var>F</var><sub>0</sub> and photon energy <var>E</var><sub>γ</sub> = <var>hc</var>/<var>λ</var><sub>0</sub>. Atmospheric transmission follows the extinction law <var>T</var><sub>atm</sub> = 10<sup>−0.4 <var>k</var> <var>X</var></sup>, and effective collecting area subtracts central obstruction <var>A</var><sub>eff</sub> = (π/4)(<var>D</var>² − <var>d</var>²).',
      mod_note1: 'Scope note: the full Python package (<code>photon-budget</code>) integrates tabulated spectra, emission lines, and λ-dependent transmission curves via <code>astropy.units</code> and <code>synphot</code>. This static web interface evaluates the analytical band model for instant offline inspection. In both engines, configured sky surface brightness propagates through the same system throughput.',
      mod_h3_2: '2. Canonical CCD signal-to-noise ratio equation',
      mod_p2a: 'For <var>N</var><sub>exp</sub> subexposures of duration <var>t</var><sub>sub</sub> (<var>t</var><sub>tot</sub> = <var>N</var><sub>exp</sub> · <var>t</var><sub>sub</sub>) and an extraction aperture covering <var>N</var><sub>pix</sub> pixels:',
      mod_p2b: 'where <var>S</var> = EE(<var>r</var>) · <var>Ṅ</var><sub>e⁻</sub> · <var>t</var><sub>tot</sub> is the source signal in the aperture (for extended sources integrated over solid angle Ω<sub>ap</sub> = π<var>r</var>²), <var>B</var> is sky background charge, <var>D</var> = <var>I</var><sub>dark</sub> · <var>N</var><sub>pix</sub> · <var>t</var><sub>tot</sub> is thermal dark current, and σ<sub>RN</sub> is RMS read noise per pixel per read.',
      mod_h3_3: '3. Gaussian PSF and encircled energy',
      mod_p3: 'Approximating the PSF as a 2D Gaussian with standard deviation σ<sub>PSF</sub> = FWHM / 2.35482, the encircled energy fraction within radius <var>r</var> is:',
      mod_f3: 'EE(<var>r</var>) = 1 − exp(−<var>r</var>² / (2σ<sub>PSF</sub>²)) &nbsp;&nbsp;·&nbsp;&nbsp; <var>r</var><sub>opt</sub> ≈ 1.346 σ<sub>PSF</sub> ≈ 0.57 FWHM (sky-dominated limit)',
      mod_h3_4: '4. Asymptotic noise regimes',
      mod_th_reg: 'Regime',
      mod_th_cond: 'Dominant condition',
      mod_th_scale: 'SNR scaling',
      mod_reg_shot: 'Source shot noise',
      mod_reg_sky: 'Sky background',
      mod_reg_rn: 'Read noise',
      cli_h2: 'Command-line usage (Python package)',
      cli_p: 'For full spectral integration with <code>astropy</code> and <code>synphot</code>, reproducible YAML configs, and narrow emission lines, run the Python engine locally:',
      cli_code: `# Install dependencies in a local environment (with uv or pip)
pip install -e .

# Generate example config and run full ledger
photon-budget demo

# Compute photon budget and loss cascade from YAML
photon-budget calculate demo_observation.yaml
photon-budget losses demo_observation.yaml

# Solve exposure time and limiting magnitude
photon-budget exposure demo_observation.yaml --snr 100
photon-budget limit demo_observation.yaml --snr 5

# Narrowband emission-line example (H-alpha)
photon-budget demo-line`,
      footer_title: '<strong>photon-budget</strong> — Photon accounting and SNR calculation engine for observational astronomy.',
      footer_license: 'Original work dedicated to the public domain under <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0 1.0 Universal (Public Domain Dedication)</a> (<a href="https://github.com/lorenhey/photon-budget/blob/master/LICENSE" target="_blank" rel="noopener noreferrer">LICENSE</a>). External Python dependencies retain their respective licenses.',
      footer_static: 'Local static site with zero external browser dependencies.',
      regimes: {
        source_shot: 'Source shot noise',
        sky_background: 'Sky background',
        read_noise: 'Read noise',
        dark_current: 'Dark current',
        none: 'No noise'
      },
      bottleneck_prefix: 'Bottleneck',
      saturated: 'SATURATED',
      linear: 'Linear',
      toa_ext: 'TOA flux in aperture / m²',
      toa_pt: 'Incident TOA flux (per m²)',
      unit_ph: 'ph/s',
      unit_ph_m2: 'ph/s/m²',
      geom_area: 'Geometric area',
      eff_area: 'Effective area',
      net_trans: 'Net TOA→signal throughput',
      largest_loss: '(largest loss)',
      led_src: 'Source signal (S)',
      led_sky: 'Sky background in aperture (B)',
      led_dark: 'Dark current in aperture (D)',
      led_rn: 'Read noise (N_pix · N_exp · σ_RN²)',
      led_tot_var: 'Total variance (σ_total²)',
      led_snr: 'Signal-to-noise ratio (SNR)',
      led_peak: 'Peak pixel / full well',
      inv_exp_detail: (n, perSub, single) => `With ${n} exp.: ${perSub.toFixed(1)} s/exp · Single exp.: ${single}`,
      inv_unreachable: 'Unreachable',
      inv_zero_sig: 'Zero signal rate under current conditions.',
      inv_lim_detail: (band, snr, dur) => `${band} band, SNR = ${snr.toFixed(1)} in ${dur}`,
      inv_out_of_range: 'Out of range',
      inv_check_params: 'Check signal and exposure parameters.',
      inv_sat_detail: (pct, eVal, full) => `At ${pct.toFixed(0)}% well (${eVal.toFixed(0)} e⁻) · 100% well in ${full}`,
      inv_sky_detail: (ratio) => `Criterion B_pix = ${ratio.toFixed(1)} × σ_RN² per pixel per frame`,
      inv_zero_sky: 'Zero sky rate per pixel.'
    }
  };

  let currentLang = 'es';
  try {
    const savedLang = localStorage.getItem(LANG_STORAGE_KEY);
    if (savedLang === 'en' || savedLang === 'es') currentLang = savedLang;
  } catch (_) {
    currentLang = 'es';
  }

  function t(key) {
    return (I18N[currentLang] && I18N[currentLang][key]) || I18N.es[key] || key;
  }

  function formatCascadeStage(step, ledger) {
    const p = appState.params;
    if (currentLang === 'en') {
      switch (step.id) {
        case 'toa':
          return { name: 'Top of atmosphere (geometric area)', unit: 'ph/s' };
        case 'atmosphere':
          return {
            name: p.airmass <= 0
              ? 'No atmosphere (space)'
              : `After atmosphere (X = ${p.airmass.toFixed(2)}, k = ${ledger.band.ext_coeff.toFixed(2)})`,
            unit: 'ph/s'
          };
        case 'obstruction':
          return { name: 'After central obstruction', unit: 'ph/s' };
        case 'optics':
          return { name: 'After optical train & filter', unit: 'ph/s' };
        case 'detector':
          return { name: 'Generated photoelectrons (QE)', unit: 'e-/s' };
        case 'extraction':
          return {
            name: ledger.sourceType === 'point'
              ? `Extracted signal (EE, r = ${ledger.apertureRadiusArcsec.toFixed(2)}")`
              : `Extracted signal (aperture r = ${ledger.apertureRadiusArcsec.toFixed(2)}")`,
            unit: 'e-/s'
          };
        default:
          return { name: step.name, unit: step.unit };
      }
    }
    return { name: step.name, unit: step.unit };
  }

  // --- Theme toggle (default: system) ---
  const themeButtons = document.querySelectorAll('.theme-btn[data-theme-choice]');
  const langButtons = document.querySelectorAll('.lang-btn[data-lang-choice]');

  function getSavedTheme() {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    } catch (_) {
      // ignore storage restrictions
    }
    return 'system';
  }

  function applyTheme(mode, persist = true) {
    const normalized = (mode === 'light' || mode === 'dark') ? mode : 'system';
    document.documentElement.dataset.theme = normalized;
    themeButtons.forEach(btn => {
      const active = btn.getAttribute('data-theme-choice') === normalized;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (persist) {
      try {
        if (normalized === 'system') localStorage.removeItem(THEME_STORAGE_KEY);
        else localStorage.setItem(THEME_STORAGE_KEY, normalized);
      } catch (_) {
        // ignore storage restrictions
      }
    }
  }

  applyTheme(getSavedTheme(), false);

  themeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      applyTheme(btn.getAttribute('data-theme-choice'), true);
    });
  });

  // --- Default state synchronized with initial presets ---
  const DEFAULT_TELESCOPE = PhotonCatalog.TELESCOPES[0];
  const DEFAULT_SOURCE = PhotonCatalog.SOURCES[0];
  const DEFAULT_SKY = PhotonCatalog.SKY_SITES[1];

  function buildDefaultParams() {
    return {
      magnitude: DEFAULT_SOURCE.mag,
      surfaceBrightness: 22.0,
      sourceType: DEFAULT_SOURCE.type,
      bandKey: 'johnson_v',

      airmass: DEFAULT_TELESCOPE.defaultAirmass,
      seeingFwhmArcsec: DEFAULT_SKY.seeingArcsec,
      skyMagPerArcsec2: DEFAULT_SKY.magPerArcsec2,
      customAtmTransmission: null,

      diameterM: DEFAULT_TELESCOPE.diameterM,
      obstructionM: DEFAULT_TELESCOPE.obstructionM,
      focalLengthMm: DEFAULT_TELESCOPE.focalLengthMm,
      opticalThroughput: DEFAULT_TELESCOPE.opticalThroughput,

      pixelSizeUm: DEFAULT_TELESCOPE.pixelSizeUm,
      binning: 1,
      qe: DEFAULT_TELESCOPE.qe,
      readNoiseE: DEFAULT_TELESCOPE.readNoiseE,
      darkCurrentEPerSecPix: DEFAULT_TELESCOPE.darkCurrentEPerSecPix,
      fullWellE: DEFAULT_TELESCOPE.fullWellE,

      exposureS: 300.0,
      nExposures: 10,
      apertureFwhmMultiplier: 1.35
    };
  }

  const appState = {
    params: buildDefaultParams(),
    currentLedger: null
  };

  // --- DOM elements ---
  const telescopeSelect = document.getElementById('preset-telescope-select');
  const sourceSelect = document.getElementById('preset-source-select');
  const skySelect = document.getElementById('preset-sky-select');
  const bandSelect = document.getElementById('filter-band-select');
  const btnReset = document.getElementById('btn-reset-params');

  const radioSourcePoint = document.getElementById('source-type-point');
  const radioSourceExtended = document.getElementById('source-type-extended');
  const labelMagTitle = document.getElementById('label-mag-title');
  const inputMag = document.getElementById('input-magnitude');
  const rangeMag = document.getElementById('range-magnitude');
  const inputSkyMag = document.getElementById('input-sky-mag');

  const inputAirmass = document.getElementById('input-airmass');
  const inputSeeing = document.getElementById('input-seeing');
  const inputDiameter = document.getElementById('input-diameter');
  const inputObstruction = document.getElementById('input-obstruction');
  const inputFocal = document.getElementById('input-focal-length');
  const inputOptThroughput = document.getElementById('input-opt-throughput');

  const inputPixelSize = document.getElementById('input-pixel-size');
  const selectBinning = document.getElementById('input-binning');
  const inputQe = document.getElementById('input-qe');
  const inputRn = document.getElementById('input-read-noise');
  const inputDark = document.getElementById('input-dark-current');
  const inputFullWell = document.getElementById('input-full-well');

  const inputExp = document.getElementById('input-exposure');
  const rangeExp = document.getElementById('range-exposure');
  const inputNExp = document.getElementById('input-n-exposures');
  const inputApMult = document.getElementById('input-ap-mult');

  // Summary strip cells
  const summarySnr = document.getElementById('summary-snr');
  const summaryTime = document.getElementById('summary-time');
  const summaryRegime = document.getElementById('summary-regime');
  const summaryPeak = document.getElementById('summary-peak');
  const summaryAperture = document.getElementById('summary-aperture');

  // Cascade & ledger containers
  const cascadeMeta = document.getElementById('cascade-meta');
  const cascadePlotContainer = document.getElementById('cascade-plot-container');
  const cascadeTableBody = document.getElementById('cascade-table-body');
  const ledgerTableBody = document.getElementById('ledger-table-body');
  const snrCurveContainer = document.getElementById('snr-curve-container');

  // Inverse solvers
  const inputTargetSnr = document.getElementById('input-target-snr');
  const btnSolveExposure = document.getElementById('btn-solve-exposure');
  const resultSolveExposure = document.getElementById('exposure-solution-result');

  const inputLimitSnr = document.getElementById('input-limit-snr');
  const btnSolveLimit = document.getElementById('btn-solve-limit');
  const resultSolveLimit = document.getElementById('limit-solution-result');

  const inputSatFrac = document.getElementById('input-sat-frac');
  const btnSolveSat = document.getElementById('btn-solve-sat');
  const resultSolveSat = document.getElementById('sat-solution-result');

  const inputSkyRatio = document.getElementById('input-sky-ratio');
  const btnSolveSkyMin = document.getElementById('btn-solve-sky-min');
  const resultSolveSkyMin = document.getElementById('sky-min-solution-result');

  // Reference catalog tables & CLI code block
  const bandsCatalogBody = document.getElementById('catalog-bands-body');
  const telescopesCatalogBody = document.getElementById('catalog-telescopes-body');
  const cliCodeBlock = document.getElementById('cli-code-block');

  // --- Populate presets & catalogs ---
  function populatePresets() {
    const prevTel = telescopeSelect.value || DEFAULT_TELESCOPE.id;
    const prevSrc = sourceSelect.value || DEFAULT_SOURCE.id;
    const prevSky = skySelect.value || DEFAULT_SKY.id;
    const prevBand = bandSelect.value || 'johnson_v';

    telescopeSelect.innerHTML = '';
    PhotonCatalog.TELESCOPES.forEach(item => {
      const opt = document.createElement('option');
      opt.value = item.id;
      opt.textContent = currentLang === 'en' ? (item.nameEn || item.name) : item.name;
      if (item.id === prevTel) opt.selected = true;
      telescopeSelect.appendChild(opt);
    });

    sourceSelect.innerHTML = '';
    PhotonCatalog.SOURCES.forEach(item => {
      const opt = document.createElement('option');
      opt.value = item.id;
      opt.textContent = currentLang === 'en' ? (item.nameEn || item.name) : item.name;
      if (item.id === prevSrc) opt.selected = true;
      sourceSelect.appendChild(opt);
    });

    skySelect.innerHTML = '';
    PhotonCatalog.SKY_SITES.forEach(item => {
      const opt = document.createElement('option');
      opt.value = item.id;
      opt.textContent = currentLang === 'en' ? (item.nameEn || item.name) : item.name;
      if (item.id === prevSky) opt.selected = true;
      skySelect.appendChild(opt);
    });

    if (bandSelect.options.length === 0) {
      Object.entries(PhotonEngine.BANDS).forEach(([key, b]) => {
        const opt = document.createElement('option');
        opt.value = key;
        opt.textContent = `${b.name} (${b.lambda0_angstrom} Å)`;
        if (key === prevBand) opt.selected = true;
        bandSelect.appendChild(opt);
      });
    }
  }

  function applyLanguage(lang, persist = true) {
    currentLang = lang === 'en' ? 'en' : 'es';
    document.documentElement.lang = currentLang;
    document.title = t('page_title');

    langButtons.forEach(btn => {
      const active = btn.getAttribute('data-lang-choice') === currentLang;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (I18N[currentLang][key] !== undefined) {
        el.textContent = I18N[currentLang][key];
      }
    });

    document.querySelectorAll('[data-i18n-html]').forEach(el => {
      const key = el.getAttribute('data-i18n-html');
      if (I18N[currentLang][key] !== undefined) {
        el.innerHTML = I18N[currentLang][key];
      }
    });

    if (cliCodeBlock) {
      cliCodeBlock.textContent = t('cli_code');
    }

    summarySnr.setAttribute('data-label', t('sum_th_snr'));
    summaryTime.setAttribute('data-label', t('sum_th_time'));
    summaryRegime.setAttribute('data-label', t('sum_th_regime'));
    summaryPeak.setAttribute('data-label', t('sum_th_peak'));
    summaryAperture.setAttribute('data-label', t('sum_th_ap'));

    if (persist) {
      try {
        localStorage.setItem(LANG_STORAGE_KEY, currentLang);
      } catch (_) {
        // ignore storage restrictions
      }
    }

    populatePresets();
    renderCatalogTables();
    syncInputsFromState();
    recalculate();
  }

  langButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      applyLanguage(btn.getAttribute('data-lang-choice'), true);
    });
  });

  function renderCatalogTables() {
    if (bandsCatalogBody) {
      bandsCatalogBody.innerHTML = Object.entries(PhotonEngine.BANDS).map(([key, b]) => `
        <tr>
          <td><strong>${b.name}</strong></td>
          <td>${b.system}</td>
          <td class="num">${b.lambda0_angstrom}</td>
          <td class="num">${b.delta_lambda_angstrom}</td>
          <td class="num">${b.f0_erg_s_cm2_ang.toExponential(2)}</td>
          <td class="num">${b.ext_coeff.toFixed(2)}</td>
          <td class="num"><button type="button" class="inline-action-btn" data-use-band="${key}">${t('btn_use')}</button></td>
        </tr>
      `).join('');

      bandsCatalogBody.querySelectorAll('[data-use-band]').forEach(btn => {
        btn.addEventListener('click', () => {
          const bandKey = btn.getAttribute('data-use-band');
          appState.params.bandKey = bandKey;
          bandSelect.value = bandKey;
          recalculate();
          document.getElementById('calculadora').scrollIntoView({ behavior: 'smooth' });
        });
      });
    }

    if (telescopesCatalogBody) {
      telescopesCatalogBody.innerHTML = PhotonCatalog.TELESCOPES.map(tel => {
        const name = currentLang === 'en' ? (tel.nameEn || tel.name) : tel.name;
        const loc = currentLang === 'en' ? (tel.locationEn || tel.location) : tel.location;
        return `
          <tr>
            <td><strong>${name}</strong><br><span class="note">${loc}</span></td>
            <td class="num">${tel.diameterM.toFixed(2)}</td>
            <td class="num">${tel.obstructionM.toFixed(2)}</td>
            <td class="num">${tel.focalLengthMm.toFixed(0)}</td>
            <td class="num">${(tel.opticalThroughput * 100).toFixed(0)}%</td>
            <td class="num">${tel.pixelSizeUm.toFixed(2)}</td>
            <td class="num">${(tel.qe * 100).toFixed(0)}%</td>
            <td class="num">${tel.readNoiseE.toFixed(1)}</td>
            <td class="num"><button type="button" class="inline-action-btn" data-use-tel="${tel.id}">${t('btn_load')}</button></td>
          </tr>
        `;
      }).join('');

      telescopesCatalogBody.querySelectorAll('[data-use-tel]').forEach(btn => {
        btn.addEventListener('click', () => {
          const telId = btn.getAttribute('data-use-tel');
          telescopeSelect.value = telId;
          applyTelescopePreset(telId);
          document.getElementById('calculadora').scrollIntoView({ behavior: 'smooth' });
        });
      });
    }
  }

  // --- Sync DOM inputs from appState.params ---
  function syncInputsFromState() {
    const p = appState.params;
    radioSourcePoint.checked = p.sourceType === 'point';
    radioSourceExtended.checked = p.sourceType === 'extended';

    const activeMag = p.sourceType === 'point' ? p.magnitude : p.surfaceBrightness;
    labelMagTitle.innerHTML = p.sourceType === 'point' ? t('lbl_mag_point') : t('lbl_mag_ext');
    inputMag.value = activeMag.toFixed(1);
    rangeMag.value = Math.max(5, Math.min(26, activeMag));

    inputSkyMag.value = p.skyMagPerArcsec2.toFixed(1);
    bandSelect.value = p.bandKey;

    inputAirmass.value = p.airmass.toFixed(2);
    inputSeeing.value = p.seeingFwhmArcsec.toFixed(2);
    inputDiameter.value = p.diameterM.toFixed(2);
    inputObstruction.value = p.obstructionM.toFixed(2);
    inputFocal.value = p.focalLengthMm.toFixed(0);
    inputOptThroughput.value = (p.opticalThroughput * 100).toFixed(0);

    inputPixelSize.value = p.pixelSizeUm.toFixed(2);
    selectBinning.value = String(p.binning);
    inputQe.value = (p.qe * 100).toFixed(0);
    inputRn.value = p.readNoiseE.toFixed(1);
    inputDark.value = p.darkCurrentEPerSecPix;
    inputFullWell.value = p.fullWellE;

    inputExp.value = p.exposureS.toFixed(0);
    rangeExp.value = Math.max(1, Math.min(1800, p.exposureS));
    inputNExp.value = p.nExposures;
    inputApMult.value = p.apertureFwhmMultiplier.toFixed(2);
  }

  function applyTelescopePreset(id) {
    const tel = PhotonCatalog.TELESCOPES.find(x => x.id === id);
    if (!tel) return;
    appState.params.diameterM = tel.diameterM;
    appState.params.focalLengthMm = tel.focalLengthMm;
    appState.params.obstructionM = tel.obstructionM;
    appState.params.opticalThroughput = tel.opticalThroughput;
    appState.params.pixelSizeUm = tel.pixelSizeUm;
    appState.params.readNoiseE = tel.readNoiseE;
    appState.params.darkCurrentEPerSecPix = tel.darkCurrentEPerSecPix;
    appState.params.fullWellE = tel.fullWellE;
    appState.params.qe = tel.qe;
    appState.params.airmass = tel.defaultAirmass;
    syncInputsFromState();
    recalculate();
  }

  // --- Preset listeners ---
  telescopeSelect.addEventListener('change', () => applyTelescopePreset(telescopeSelect.value));

  sourceSelect.addEventListener('change', () => {
    const s = PhotonCatalog.SOURCES.find(x => x.id === sourceSelect.value);
    if (!s) return;
    appState.params.sourceType = s.type;
    if (s.type === 'point') appState.params.magnitude = s.mag;
    else appState.params.surfaceBrightness = s.mag;
    syncInputsFromState();
    recalculate();
  });

  skySelect.addEventListener('change', () => {
    const ss = PhotonCatalog.SKY_SITES.find(x => x.id === skySelect.value);
    if (!ss) return;
    appState.params.skyMagPerArcsec2 = ss.magPerArcsec2;
    appState.params.seeingFwhmArcsec = ss.seeingArcsec;
    syncInputsFromState();
    recalculate();
  });

  bandSelect.addEventListener('change', () => {
    appState.params.bandKey = bandSelect.value;
    recalculate();
  });

  btnReset.addEventListener('click', () => {
    appState.params = buildDefaultParams();
    telescopeSelect.value = DEFAULT_TELESCOPE.id;
    sourceSelect.value = DEFAULT_SOURCE.id;
    skySelect.value = DEFAULT_SKY.id;
    bandSelect.value = 'johnson_v';
    syncInputsFromState();
    recalculate();
  });

  // --- Parameter listeners ---
  function onSourceTypeChange(type) {
    appState.params.sourceType = type;
    syncInputsFromState();
    recalculate();
  }

  radioSourcePoint.addEventListener('change', () => { if (radioSourcePoint.checked) onSourceTypeChange('point'); });
  radioSourceExtended.addEventListener('change', () => { if (radioSourceExtended.checked) onSourceTypeChange('extended'); });

  function updateActiveMagnitude(val) {
    if (!Number.isFinite(val)) return;
    if (appState.params.sourceType === 'point') appState.params.magnitude = val;
    else appState.params.surfaceBrightness = val;
    inputMag.value = val.toFixed(1);
    rangeMag.value = Math.max(5, Math.min(26, val));
    recalculate();
  }

  inputMag.addEventListener('input', () => updateActiveMagnitude(parseFloat(inputMag.value)));
  rangeMag.addEventListener('input', () => updateActiveMagnitude(parseFloat(rangeMag.value)));

  function bindNum(el, setter, min = -Infinity, max = Infinity) {
    el.addEventListener('input', () => {
      const val = parseFloat(el.value);
      if (!Number.isFinite(val)) return;
      setter(Math.max(min, Math.min(max, val)));
      recalculate();
    });
  }

  bindNum(inputSkyMag, v => { appState.params.skyMagPerArcsec2 = v; }, 10, 30);
  bindNum(inputAirmass, v => { appState.params.airmass = v; }, 0, 5);
  bindNum(inputSeeing, v => { appState.params.seeingFwhmArcsec = v; }, 0.05, 15);
  bindNum(inputDiameter, v => { appState.params.diameterM = v; }, 0.02, 40);
  bindNum(inputObstruction, v => { appState.params.obstructionM = v; }, 0, 20);
  bindNum(inputFocal, v => { appState.params.focalLengthMm = v; }, 50, 200000);
  bindNum(inputOptThroughput, v => { appState.params.opticalThroughput = v / 100.0; }, 0, 100);
  bindNum(inputPixelSize, v => { appState.params.pixelSizeUm = v; }, 0.5, 50);
  selectBinning.addEventListener('change', () => {
    appState.params.binning = parseInt(selectBinning.value, 10) || 1;
    recalculate();
  });
  bindNum(inputQe, v => { appState.params.qe = v / 100.0; }, 0, 100);
  bindNum(inputRn, v => { appState.params.readNoiseE = v; }, 0, 100);
  bindNum(inputDark, v => { appState.params.darkCurrentEPerSecPix = v; }, 0, 50);
  bindNum(inputFullWell, v => { appState.params.fullWellE = v; }, 100, 1e7);
  bindNum(inputNExp, v => { appState.params.nExposures = Math.max(1, Math.round(v)); }, 1, 10000);
  bindNum(inputApMult, v => { appState.params.apertureFwhmMultiplier = v; }, 0.2, 10);

  function updateExposure(val) {
    if (!Number.isFinite(val) || val < 0.01) return;
    appState.params.exposureS = val;
    inputExp.value = val;
    rangeExp.value = Math.max(1, Math.min(1800, val));
    recalculate();
  }

  inputExp.addEventListener('input', () => updateExposure(parseFloat(inputExp.value)));
  rangeExp.addEventListener('input', () => updateExposure(parseFloat(rangeExp.value)));

  // --- Formatting helpers ---
  function formatDuration(sec) {
    if (!Number.isFinite(sec)) return '∞';
    if (sec < 60) return `${sec.toFixed(1)} s`;
    if (sec < 3600) return `${sec.toFixed(0)} s (${(sec / 60).toFixed(1)} min)`;
    return `${sec.toFixed(0)} s (${(sec / 3600).toFixed(2)} h)`;
  }

  function formatCount(val) {
    if (!Number.isFinite(val)) return '—';
    if (Math.abs(val) >= 1e7) return val.toExponential(2);
    if (Math.abs(val) >= 1000) return val.toLocaleString('en-US', { maximumFractionDigits: 1 });
    return val.toFixed(1);
  }

  function regimeLabel(key) {
    const map = I18N[currentLang].regimes;
    return map[key] || map.none;
  }

  // --- Inverse solvers ---
  function runInverseSolvers() {
    const p = appState.params;
    const nExp = Math.max(1, Math.round(p.nExposures || 1));

    const targetSnr = parseFloat(inputTargetSnr.value);
    if (Number.isFinite(targetSnr) && targetSnr > 0) {
      const tTot = PhotonEngine.solveExposure(p, targetSnr);
      const tSingle = PhotonEngine.solveExposure({ ...p, nExposures: 1 }, targetSnr);
      if (Number.isFinite(tTot)) {
        const tPerSub = tTot / nExp;
        resultSolveExposure.innerHTML = `
          <strong>${formatDuration(tTot)}</strong>
          <span class="solver-detail">${I18N[currentLang].inv_exp_detail(nExp, tPerSub, formatDuration(tSingle))}</span>
        `;
      } else {
        resultSolveExposure.innerHTML = `<strong>${t('inv_unreachable')}</strong><span class="solver-detail">${t('inv_zero_sig')}</span>`;
      }
    }

    const limitSnr = parseFloat(inputLimitSnr.value);
    if (Number.isFinite(limitSnr) && limitSnr > 0) {
      const lim = PhotonEngine.solveLimitingMagnitude(p, limitSnr);
      const unit = p.sourceType === 'extended' ? 'mag/arcsec²' : 'mag';
      const bandName = (PhotonEngine.BANDS[p.bandKey] || PhotonEngine.BANDS.johnson_v).name;
      if (Number.isFinite(lim)) {
        resultSolveLimit.innerHTML = `
          <strong>${lim.toFixed(2)} ${unit}</strong>
          <span class="solver-detail">${I18N[currentLang].inv_lim_detail(bandName, limitSnr, formatDuration(p.exposureS * nExp))}</span>
        `;
      } else {
        resultSolveLimit.innerHTML = `<strong>${t('inv_out_of_range')}</strong><span class="solver-detail">${t('inv_check_params')}</span>`;
      }
    }

    const satPct = parseFloat(inputSatFrac.value);
    if (Number.isFinite(satPct) && satPct > 0) {
      const frac = Math.min(100, Math.max(5, satPct)) / 100.0;
      const tMax = PhotonEngine.solveMaxSubexposure(p, frac);
      const tFull = PhotonEngine.solveMaxSubexposure(p, 1.0);
      resultSolveSat.innerHTML = `
        <strong>${formatDuration(tMax)}</strong>
        <span class="solver-detail">${I18N[currentLang].inv_sat_detail(satPct, frac * p.fullWellE, formatDuration(tFull))}</span>
      `;
    }

    const skyRatio = parseFloat(inputSkyRatio.value);
    if (Number.isFinite(skyRatio) && skyRatio > 0) {
      const tMin = PhotonEngine.solveMinSkyLimitedSubexposure(p, skyRatio);
      if (Number.isFinite(tMin)) {
        resultSolveSkyMin.innerHTML = `
          <strong>${formatDuration(tMin)}</strong>
          <span class="solver-detail">${I18N[currentLang].inv_sky_detail(skyRatio)}</span>
        `;
      } else {
        resultSolveSkyMin.innerHTML = `<strong>N/A</strong><span class="solver-detail">${t('inv_zero_sky')}</span>`;
      }
    }
  }

  btnSolveExposure.addEventListener('click', runInverseSolvers);
  btnSolveLimit.addEventListener('click', runInverseSolvers);
  btnSolveSat.addEventListener('click', runInverseSolvers);
  btnSolveSkyMin.addEventListener('click', runInverseSolvers);
  inputTargetSnr.addEventListener('input', runInverseSolvers);
  inputLimitSnr.addEventListener('input', runInverseSolvers);
  inputSatFrac.addEventListener('input', runInverseSolvers);
  inputSkyRatio.addEventListener('input', runInverseSolvers);

  // --- Main recalculation & rendering ---
  function recalculate() {
    const ledger = PhotonEngine.calculatePhotonBudget(appState.params);
    appState.currentLedger = ledger;

    renderSummary(ledger);
    renderCascadeSection(ledger);
    renderLedgerTable(ledger);
    PhotonPlotter.renderSnrCurve(snrCurveContainer, appState.params, ledger, currentLang);
    runInverseSolvers();
  }

  function renderSummary(ledger) {
    const bottleneckName = formatCascadeStage(ledger.bottleneck, ledger).name.split('(')[0].trim();
    summarySnr.innerHTML = `${ledger.snr.toFixed(2)}<span class="summary-sub">${ledger.band.name} · T_sys = ${(ledger.totalThroughput * 100).toFixed(1)}%</span>`;
    summaryTime.innerHTML = `${ledger.tTotal.toFixed(0)} s<span class="summary-sub">${ledger.nExposures} × ${ledger.exposureS.toFixed(0)} s</span>`;
    summaryRegime.innerHTML = `${regimeLabel(ledger.dominantNoise)}<span class="summary-sub">${t('bottleneck_prefix')}: ${bottleneckName} (${(ledger.bottleneck.stageFactor * 100).toFixed(1)}%)</span>`;

    const satClass = ledger.isSaturated ? 'status-danger' : 'status-ok';
    const satText = ledger.isSaturated ? t('saturated') : t('linear');
    summaryPeak.innerHTML = `<span class="${satClass}">${satText}</span> (${(ledger.saturationFraction * 100).toFixed(1)}%)<span class="summary-sub">${formatCount(ledger.peakPixelElectrons)} / ${formatCount(ledger.fullWellE)} e⁻</span>`;

    summaryAperture.innerHTML = `${ledger.pixelScale.toFixed(2)}"/pix<span class="summary-sub">r = ${ledger.apertureRadiusArcsec.toFixed(2)}", N_pix = ${ledger.nPixExtraction.toFixed(1)}, EE = ${(ledger.encircledEnergy * 100).toFixed(1)}%</span>`;
  }

  function renderCascadeSection(ledger) {
    const aGeomM2 = ledger.geometricAreaCm2 / 10000.0;
    const aEffM2 = ledger.collectingAreaCm2 / 10000.0;
    const toaLabel = ledger.sourceType === 'extended' ? t('toa_ext') : t('toa_pt');

    cascadeMeta.innerHTML = `
      <span>${toaLabel}: <strong>${PhotonPlotter.formatRate(ledger.photonRateTOAPerM2)} ${t('unit_ph_m2')}</strong></span>
      <span>${t('geom_area')}: <strong>${aGeomM2.toFixed(3)} m²</strong> (${formatCount(ledger.geometricAreaCm2)} cm²)</span>
      <span>${t('eff_area')}: <strong>${aEffM2.toFixed(3)} m²</strong> (${(ledger.obstructionThroughput * 100).toFixed(1)}%)</span>
      <span>${t('net_trans')}: <strong>${(ledger.totalThroughput * 100).toFixed(1)}%</strong></span>
    `;

    PhotonPlotter.renderCascade(cascadePlotContainer, ledger, currentLang, formatCascadeStage);

    cascadeTableBody.innerHTML = ledger.cascade.map((st, idx) => {
      const isBottleneck = idx > 0 && st.id === ledger.bottleneck.id;
      const stagePct = `${(st.stageFactor * 100).toFixed(1)}%`;
      const cumPct = `${(st.cumulativeFactor * 100).toFixed(1)}%`;
      const formatted = formatCascadeStage(st, ledger);
      return `
        <tr class="${idx === ledger.cascade.length - 1 ? 'row-total' : ''}">
          <td>${idx + 1}. ${formatted.name}${isBottleneck ? ` <em>${t('largest_loss')}</em>` : ''}</td>
          <td class="num">${stagePct}</td>
          <td class="num">${PhotonPlotter.formatRate(st.rate)} ${formatted.unit}</td>
          <td class="num">${cumPct}</td>
        </tr>
      `;
    }).join('');
  }

  function renderLedgerTable(ledger) {
    const totVar = ledger.totalVariance || 1;
    const rows = [
      {
        label: t('led_src'),
        val: `${formatCount(ledger.S)} e⁻`,
        rate: `${PhotonPlotter.formatRate(ledger.extractedSourceRate)} e⁻/s`,
        varVal: `${formatCount(ledger.varSource)} e⁻²`,
        pct: (ledger.varSource / totVar) * 100,
        dominant: ledger.dominantNoise === 'source_shot'
      },
      {
        label: t('led_sky'),
        val: `${formatCount(ledger.B)} e⁻`,
        rate: `${PhotonPlotter.formatRate(ledger.skyElectronsPerSecInAperture)} e⁻/s`,
        varVal: `${formatCount(ledger.varSky)} e⁻²`,
        pct: (ledger.varSky / totVar) * 100,
        dominant: ledger.dominantNoise === 'sky_background'
      },
      {
        label: t('led_dark'),
        val: `${formatCount(ledger.D)} e⁻`,
        rate: `${PhotonPlotter.formatRate(appState.params.darkCurrentEPerSecPix * ledger.nPixExtraction)} e⁻/s`,
        varVal: `${formatCount(ledger.varDark)} e⁻²`,
        pct: (ledger.varDark / totVar) * 100,
        dominant: ledger.dominantNoise === 'dark_current'
      },
      {
        label: t('led_rn'),
        val: '—',
        rate: `${appState.params.readNoiseE.toFixed(1)} e⁻/pix`,
        varVal: `${formatCount(ledger.varRead)} e⁻²`,
        pct: (ledger.varRead / totVar) * 100,
        dominant: ledger.dominantNoise === 'read_noise'
      }
    ];

    const bodyRows = rows.map(r => `
      <tr>
        <td>${r.label}</td>
        <td class="num">${r.rate}</td>
        <td class="num">${r.val}</td>
        <td class="num">${r.varVal}</td>
        <td class="num">
          <span class="meter-cell">
            <span class="meter-track"><span class="meter-fill ${r.dominant ? 'dominant' : ''}" style="width: ${Math.min(100, Math.max(0, r.pct)).toFixed(1)}%"></span></span>
            <span>${r.pct.toFixed(1)}%</span>
          </span>
        </td>
      </tr>
    `).join('');

    const satClass = ledger.isSaturated ? 'status-danger' : 'status-ok';
    const satState = ledger.isSaturated ? t('saturated') : t('linear');

    ledgerTableBody.innerHTML = `
      ${bodyRows}
      <tr class="row-total">
        <td>${t('led_tot_var')}</td>
        <td class="num">—</td>
        <td class="num">σ = ${formatCount(ledger.totalNoise)} e⁻</td>
        <td class="num">${formatCount(ledger.totalVariance)} e⁻²</td>
        <td class="num">100.0%</td>
      </tr>
      <tr class="row-emphasis">
        <td>${t('led_snr')}</td>
        <td class="num">t = ${ledger.tTotal.toFixed(0)} s</td>
        <td class="num">${ledger.snr.toFixed(2)}</td>
        <td class="num" colspan="2">${regimeLabel(ledger.dominantNoise)}</td>
      </tr>
      <tr>
        <td>${t('led_peak')}</td>
        <td class="num">${PhotonPlotter.formatRate(ledger.peakRatePerPix)} e⁻/s</td>
        <td class="num">${formatCount(ledger.peakPixelElectrons)} / ${formatCount(ledger.fullWellE)} e⁻</td>
        <td class="num">${(ledger.saturationFraction * 100).toFixed(1)}%</td>
        <td class="num"><span class="${satClass}">${satState}</span></td>
      </tr>
    `;
  }

  // --- Initialize ---
  applyLanguage(currentLang, false);
});
