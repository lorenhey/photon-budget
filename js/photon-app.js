/**
 * photon-budget — Web Application Controller
 * Pure vanilla JS: theme manager (system/light/dark), synchronized parameter form,
 * auditable photon cascade, CCD ledger, scientific SVG plots, inverse solvers,
 * and dynamic reference catalog tables.
 */

document.addEventListener('DOMContentLoaded', () => {
  const THEME_STORAGE_KEY = 'photon-budget-theme';

  // --- Theme toggle (default: system) ---
  const themeButtons = document.querySelectorAll('.theme-btn[data-theme-choice]');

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
  const DEFAULT_SKY = PhotonCatalog.SKY_SITES[1]; // Cielo rural (21.2 mag/arcsec², seeing 1.8")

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

  // Reference catalog tables
  const bandsCatalogBody = document.getElementById('catalog-bands-body');
  const telescopesCatalogBody = document.getElementById('catalog-telescopes-body');

  // --- Populate presets & catalogs ---
  PhotonCatalog.TELESCOPES.forEach(t => {
    const opt = document.createElement('option');
    opt.value = t.id;
    opt.textContent = t.name;
    telescopeSelect.appendChild(opt);
  });

  PhotonCatalog.SOURCES.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = s.name;
    sourceSelect.appendChild(opt);
  });

  PhotonCatalog.SKY_SITES.forEach(ss => {
    const opt = document.createElement('option');
    opt.value = ss.id;
    opt.textContent = ss.name;
    if (ss.id === DEFAULT_SKY.id) opt.selected = true;
    skySelect.appendChild(opt);
  });

  Object.entries(PhotonEngine.BANDS).forEach(([key, b]) => {
    const opt = document.createElement('option');
    opt.value = key;
    opt.textContent = `${b.name} (${b.lambda0_angstrom} Å)`;
    if (key === 'johnson_v') opt.selected = true;
    bandSelect.appendChild(opt);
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
          <td class="num"><button type="button" class="inline-action-btn" data-use-band="${key}">Usar</button></td>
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
      telescopesCatalogBody.innerHTML = PhotonCatalog.TELESCOPES.map(t => `
        <tr>
          <td><strong>${t.name}</strong><br><span class="note">${t.location}</span></td>
          <td class="num">${t.diameterM.toFixed(2)}</td>
          <td class="num">${t.obstructionM.toFixed(2)}</td>
          <td class="num">${t.focalLengthMm.toFixed(0)}</td>
          <td class="num">${(t.opticalThroughput * 100).toFixed(0)}%</td>
          <td class="num">${t.pixelSizeUm.toFixed(2)}</td>
          <td class="num">${(t.qe * 100).toFixed(0)}%</td>
          <td class="num">${t.readNoiseE.toFixed(1)}</td>
          <td class="num"><button type="button" class="inline-action-btn" data-use-tel="${t.id}">Cargar</button></td>
        </tr>
      `).join('');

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
    labelMagTitle.innerHTML = p.sourceType === 'point'
      ? 'Magnitud <span class="field-unit">(mag)</span>'
      : 'Brillo superficial <span class="field-unit">(mag/arcsec²)</span>';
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
    const t = PhotonCatalog.TELESCOPES.find(x => x.id === id);
    if (!t) return;
    appState.params.diameterM = t.diameterM;
    appState.params.focalLengthMm = t.focalLengthMm;
    appState.params.obstructionM = t.obstructionM;
    appState.params.opticalThroughput = t.opticalThroughput;
    appState.params.pixelSizeUm = t.pixelSizeUm;
    appState.params.readNoiseE = t.readNoiseE;
    appState.params.darkCurrentEPerSecPix = t.darkCurrentEPerSecPix;
    appState.params.fullWellE = t.fullWellE;
    appState.params.qe = t.qe;
    appState.params.airmass = t.defaultAirmass;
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
    switch (key) {
      case 'source_shot': return 'Disparo de fuente (shot)';
      case 'sky_background': return 'Fondo de cielo';
      case 'read_noise': return 'Ruido de lectura';
      case 'dark_current': return 'Corriente oscura';
      default: return 'Sin ruido';
    }
  }

  // --- Inverse solvers ---
  function runInverseSolvers() {
    const p = appState.params;
    const nExp = Math.max(1, Math.round(p.nExposures || 1));

    // 1. Required exposure for target SNR
    const targetSnr = parseFloat(inputTargetSnr.value);
    if (Number.isFinite(targetSnr) && targetSnr > 0) {
      const tTot = PhotonEngine.solveExposure(p, targetSnr);
      const tSingle = PhotonEngine.solveExposure({ ...p, nExposures: 1 }, targetSnr);
      if (Number.isFinite(tTot)) {
        const tPerSub = tTot / nExp;
        resultSolveExposure.innerHTML = `
          <strong>${formatDuration(tTot)}</strong>
          <span class="solver-detail">Con ${nExp} tomas: ${tPerSub.toFixed(1)} s/toma · En 1 toma: ${formatDuration(tSingle)}</span>
        `;
      } else {
        resultSolveExposure.innerHTML = `<strong>No alcanzable</strong><span class="solver-detail">Tasa de señal nula en las condiciones actuales.</span>`;
      }
    }

    // 2. Limiting magnitude / surface brightness
    const limitSnr = parseFloat(inputLimitSnr.value);
    if (Number.isFinite(limitSnr) && limitSnr > 0) {
      const lim = PhotonEngine.solveLimitingMagnitude(p, limitSnr);
      const unit = p.sourceType === 'extended' ? 'mag/arcsec²' : 'mag';
      const bandName = (PhotonEngine.BANDS[p.bandKey] || PhotonEngine.BANDS.johnson_v).name;
      if (Number.isFinite(lim)) {
        resultSolveLimit.innerHTML = `
          <strong>${lim.toFixed(2)} ${unit}</strong>
          <span class="solver-detail">Banda ${bandName}, SNR = ${limitSnr.toFixed(1)} en ${formatDuration(p.exposureS * nExp)}</span>
        `;
      } else {
        resultSolveLimit.innerHTML = `<strong>Fuera de rango</strong><span class="solver-detail">Revisá señal y parámetros de exposición.</span>`;
      }
    }

    // 3. Max subexposure before saturation fraction
    const satPct = parseFloat(inputSatFrac.value);
    if (Number.isFinite(satPct) && satPct > 0) {
      const frac = Math.min(100, Math.max(5, satPct)) / 100.0;
      const tMax = PhotonEngine.solveMaxSubexposure(p, frac);
      const tFull = PhotonEngine.solveMaxSubexposure(p, 1.0);
      resultSolveSat.innerHTML = `
        <strong>${formatDuration(tMax)}</strong>
        <span class="solver-detail">Al ${satPct.toFixed(0)}% del pozo (${(frac * p.fullWellE).toFixed(0)} e⁻) · 100% pozo en ${formatDuration(tFull)}</span>
      `;
    }

    // 4. Minimum subexposure for sky-limited regime
    const skyRatio = parseFloat(inputSkyRatio.value);
    if (Number.isFinite(skyRatio) && skyRatio > 0) {
      const tMin = PhotonEngine.solveMinSkyLimitedSubexposure(p, skyRatio);
      if (Number.isFinite(tMin)) {
        resultSolveSkyMin.innerHTML = `
          <strong>${formatDuration(tMin)}</strong>
          <span class="solver-detail">Criterio B_pix = ${skyRatio.toFixed(1)} × σ_RN² por píxel y toma</span>
        `;
      } else {
        resultSolveSkyMin.innerHTML = `<strong>N/A</strong><span class="solver-detail">Tasa de cielo nula por píxel.</span>`;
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
    PhotonPlotter.renderSnrCurve(snrCurveContainer, appState.params, ledger);
    runInverseSolvers();
  }

  function renderSummary(ledger) {
    summarySnr.innerHTML = `${ledger.snr.toFixed(2)}<span class="summary-sub">${ledger.band.name} · T_sys = ${(ledger.totalThroughput * 100).toFixed(1)}%</span>`;
    summaryTime.innerHTML = `${ledger.tTotal.toFixed(0)} s<span class="summary-sub">${ledger.nExposures} × ${ledger.exposureS.toFixed(0)} s</span>`;
    summaryRegime.innerHTML = `${regimeLabel(ledger.dominantNoise)}<span class="summary-sub">Cuello: ${ledger.bottleneck.name.split('(')[0].trim()} (${(ledger.bottleneck.stageFactor * 100).toFixed(1)}%)</span>`;

    const satClass = ledger.isSaturated ? 'status-danger' : 'status-ok';
    const satText = ledger.isSaturated ? 'SATURADO' : 'Lineal';
    summaryPeak.innerHTML = `<span class="${satClass}">${satText}</span> (${(ledger.saturationFraction * 100).toFixed(1)}%)<span class="summary-sub">${formatCount(ledger.peakPixelElectrons)} / ${formatCount(ledger.fullWellE)} e⁻</span>`;

    summaryAperture.innerHTML = `${ledger.pixelScale.toFixed(2)}"/pix<span class="summary-sub">r = ${ledger.apertureRadiusArcsec.toFixed(2)}", N_pix = ${ledger.nPixExtraction.toFixed(1)}, EE = ${(ledger.encircledEnergy * 100).toFixed(1)}%</span>`;
  }

  function renderCascadeSection(ledger) {
    const aGeomM2 = ledger.geometricAreaCm2 / 10000.0;
    const aEffM2 = ledger.collectingAreaCm2 / 10000.0;
    const toaLabel = ledger.sourceType === 'extended'
      ? 'Flujo TOA en apertura / m²'
      : 'Flujo incidente TOA (por m²)';

    cascadeMeta.innerHTML = `
      <span>${toaLabel}: <strong>${PhotonPlotter.formatRate(ledger.photonRateTOAPerM2)} fot/s/m²</strong></span>
      <span>Área geométrica: <strong>${aGeomM2.toFixed(3)} m²</strong> (${formatCount(ledger.geometricAreaCm2)} cm²)</span>
      <span>Área efectiva: <strong>${aEffM2.toFixed(3)} m²</strong> (${(ledger.obstructionThroughput * 100).toFixed(1)}%)</span>
      <span>Transmisión neta TOA→señal: <strong>${(ledger.totalThroughput * 100).toFixed(1)}%</strong></span>
    `;

    PhotonPlotter.renderCascade(cascadePlotContainer, ledger);

    cascadeTableBody.innerHTML = ledger.cascade.map((st, idx) => {
      const isBottleneck = idx > 0 && st.id === ledger.bottleneck.id;
      const stagePct = `${(st.stageFactor * 100).toFixed(1)}%`;
      const cumPct = `${(st.cumulativeFactor * 100).toFixed(1)}%`;
      return `
        <tr class="${idx === ledger.cascade.length - 1 ? 'row-total' : ''}">
          <td>${idx + 1}. ${st.name}${isBottleneck ? ' <em>(mayor pérdida)</em>' : ''}</td>
          <td class="num">${stagePct}</td>
          <td class="num">${PhotonPlotter.formatRate(st.rate)} ${st.unit}</td>
          <td class="num">${cumPct}</td>
        </tr>
      `;
    }).join('');
  }

  function renderLedgerTable(ledger) {
    const totVar = ledger.totalVariance || 1;
    const rows = [
      {
        label: 'Señal de la fuente (S)',
        val: `${formatCount(ledger.S)} e⁻`,
        rate: `${PhotonPlotter.formatRate(ledger.extractedSourceRate)} e⁻/s`,
        varVal: `${formatCount(ledger.varSource)} e⁻²`,
        pct: (ledger.varSource / totVar) * 100,
        dominant: ledger.dominantNoise === 'source_shot'
      },
      {
        label: 'Fondo de cielo en apertura (B)',
        val: `${formatCount(ledger.B)} e⁻`,
        rate: `${PhotonPlotter.formatRate(ledger.skyElectronsPerSecInAperture)} e⁻/s`,
        varVal: `${formatCount(ledger.varSky)} e⁻²`,
        pct: (ledger.varSky / totVar) * 100,
        dominant: ledger.dominantNoise === 'sky_background'
      },
      {
        label: 'Corriente oscura en apertura (D)',
        val: `${formatCount(ledger.D)} e⁻`,
        rate: `${PhotonPlotter.formatRate(appState.params.darkCurrentEPerSecPix * ledger.nPixExtraction)} e⁻/s`,
        varVal: `${formatCount(ledger.varDark)} e⁻²`,
        pct: (ledger.varDark / totVar) * 100,
        dominant: ledger.dominantNoise === 'dark_current'
      },
      {
        label: 'Ruido de lectura (N_pix · N_exp · σ_RN²)',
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
    const satState = ledger.isSaturated ? 'SATURADO' : 'Lineal';

    ledgerTableBody.innerHTML = `
      ${bodyRows}
      <tr class="row-total">
        <td>Varianza total (σ_total²)</td>
        <td class="num">—</td>
        <td class="num">σ = ${formatCount(ledger.totalNoise)} e⁻</td>
        <td class="num">${formatCount(ledger.totalVariance)} e⁻²</td>
        <td class="num">100.0%</td>
      </tr>
      <tr class="row-emphasis">
        <td>Relación señal / ruido (SNR)</td>
        <td class="num">t = ${ledger.tTotal.toFixed(0)} s</td>
        <td class="num">${ledger.snr.toFixed(2)}</td>
        <td class="num" colspan="2">${regimeLabel(ledger.dominantNoise)}</td>
      </tr>
      <tr>
        <td>Píxel central / pozo lleno</td>
        <td class="num">${PhotonPlotter.formatRate(ledger.peakRatePerPix)} e⁻/s</td>
        <td class="num">${formatCount(ledger.peakPixelElectrons)} / ${formatCount(ledger.fullWellE)} e⁻</td>
        <td class="num">${(ledger.saturationFraction * 100).toFixed(1)}%</td>
        <td class="num"><span class="${satClass}">${satState}</span></td>
      </tr>
    `;
  }

  // --- Initialize ---
  renderCatalogTables();
  syncInputsFromState();
  recalculate();
});
