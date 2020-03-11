/**
 * PhotonBudget - Main Application Controller
 * Coordinates UI inputs, real-time photon accounting calculations,
 * inverse solver execution, interactive SVG plotting, and CLI terminal.
 */

document.addEventListener('DOMContentLoaded', () => {
  const appState = {
    params: {
      magnitude: 18.0,
      bandKey: 'johnson_v',
      sourceType: 'point',
      surfaceBrightness: 21.0,

      airmass: 1.2,
      seeingFwhmArcsec: 2.0,
      customAtmTransmission: null,

      diameterM: 0.50,
      focalLengthMm: 4000.0,
      obstructionM: 0.15,
      opticalThroughput: 0.85,

      pixelSizeUm: 3.76,
      binning: 1,
      qe: 0.85,
      readNoiseE: 1.5,
      darkCurrentEPerSecPix: 0.001,
      fullWellE: 50000,

      skyMagPerArcsec2: 21.0,

      exposureS: 300.0,
      nExposures: 10,
      apertureFwhmMultiplier: 1.35
    },
    currentLedger: null
  };

  // DOM Elements
  const telescopeSelect = document.getElementById('preset-telescope-select');
  const sourceSelect = document.getElementById('preset-source-select');
  const skySelect = document.getElementById('preset-sky-select');
  const bandSelect = document.getElementById('filter-band-select');

  const inputMag = document.getElementById('input-magnitude');
  const labelMag = document.getElementById('label-mag-val');
  const inputDiameter = document.getElementById('input-diameter');
  const labelDiameter = document.getElementById('label-diameter-val');
  const inputFocal = document.getElementById('input-focal-length');
  const labelFocal = document.getElementById('label-focal-val');
  const inputSeeing = document.getElementById('input-seeing');
  const labelSeeing = document.getElementById('label-seeing-val');
  const inputAirmass = document.getElementById('input-airmass');
  const labelAirmass = document.getElementById('label-airmass-val');
  const inputRn = document.getElementById('input-read-noise');
  const labelRn = document.getElementById('label-rn-val');
  const inputExp = document.getElementById('input-exposure');
  const labelExp = document.getElementById('label-exp-val');
  const inputNExp = document.getElementById('input-n-exposures');
  const labelNExp = document.getElementById('label-nexp-val');

  // Inverse Solvers
  const inputTargetSnr = document.getElementById('input-target-snr');
  const btnSolveExposure = document.getElementById('btn-solve-exposure');
  const resultSolveExposure = document.getElementById('exposure-solution-result');
  const inputLimitSnr = document.getElementById('input-limit-snr');
  const btnSolveLimit = document.getElementById('btn-solve-limit');
  const resultSolveLimit = document.getElementById('limit-solution-result');

  // Quick Metrics
  const metricSnr = document.getElementById('metric-snr');
  const metricSourceRate = document.getElementById('metric-source-rate');
  const metricSkyRate = document.getElementById('metric-sky-rate');
  const metricPlateScale = document.getElementById('metric-plate-scale');
  const metricRegime = document.getElementById('metric-regime');

  // Table & Plots
  const ledgerTable = document.getElementById('ledger-table-body');
  const cascadePlotContainer = document.getElementById('cascade-plot-container');
  const donutPlotContainer = document.getElementById('donut-plot-container');
  const snrCurveContainer = document.getElementById('snr-curve-container');

  // Tab Navigation
  const tabButtons = document.querySelectorAll('.nav-tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.getAttribute('data-tab');
      tabButtons.forEach(b => {
        if (b.getAttribute('data-tab') === tabId) {
          b.classList.add('active-tab');
          b.classList.remove('inactive-tab');
        } else {
          b.classList.remove('active-tab');
          b.classList.add('inactive-tab');
        }
      });
      tabContents.forEach(c => {
        if (c.id === `tab-${tabId}`) c.classList.remove('hidden');
        else c.classList.add('hidden');
      });
    });
  });

  // Populate Selects
  PhotonCatalog.TELESCOPES.forEach(t => {
    const opt = document.createElement('option');
    opt.value = t.id;
    opt.textContent = `${t.name} (D=${t.diameterM}m)`;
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
    skySelect.appendChild(opt);
  });

  Object.entries(PhotonEngine.BANDS).forEach(([key, b]) => {
    const opt = document.createElement('option');
    opt.value = key;
    opt.textContent = `${b.name} (${b.lambda0_angstrom} Å)`;
    if (key === 'johnson_v') opt.selected = true;
    bandSelect.appendChild(opt);
  });

  // Bind Listeners
  telescopeSelect.addEventListener('change', () => {
    const t = PhotonCatalog.TELESCOPES.find(x => x.id === telescopeSelect.value);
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

    inputDiameter.value = t.diameterM;
    labelDiameter.textContent = `${t.diameterM.toFixed(2)} m`;
    inputFocal.value = t.focalLengthMm;
    labelFocal.textContent = `${t.focalLengthMm.toFixed(0)} mm`;
    inputRn.value = t.readNoiseE;
    labelRn.textContent = `${t.readNoiseE.toFixed(1)} e-`;

    recalculate();
  });

  sourceSelect.addEventListener('change', () => {
    const s = PhotonCatalog.SOURCES.find(x => x.id === sourceSelect.value);
    if (!s) return;
    appState.params.magnitude = s.mag;
    appState.params.sourceType = s.type;
    inputMag.value = s.mag;
    labelMag.textContent = `${s.mag.toFixed(1)} mag`;
    recalculate();
  });

  skySelect.addEventListener('change', () => {
    const ss = PhotonCatalog.SKY_SITES.find(x => x.id === skySelect.value);
    if (!ss) return;
    appState.params.skyMagPerArcsec2 = ss.magPerArcsec2;
    appState.params.seeingFwhmArcsec = ss.seeingArcsec;
    inputSeeing.value = ss.seeingArcsec;
    labelSeeing.textContent = `${ss.seeingArcsec.toFixed(1)}"`;
    recalculate();
  });

  bandSelect.addEventListener('change', () => {
    appState.params.bandKey = bandSelect.value;
    recalculate();
  });

  inputMag.addEventListener('input', () => {
    appState.params.magnitude = parseFloat(inputMag.value);
    labelMag.textContent = `${appState.params.magnitude.toFixed(1)} mag`;
    recalculate();
  });

  inputDiameter.addEventListener('input', () => {
    appState.params.diameterM = parseFloat(inputDiameter.value);
    labelDiameter.textContent = `${appState.params.diameterM.toFixed(2)} m`;
    recalculate();
  });

  inputFocal.addEventListener('input', () => {
    appState.params.focalLengthMm = parseFloat(inputFocal.value);
    labelFocal.textContent = `${appState.params.focalLengthMm.toFixed(0)} mm`;
    recalculate();
  });

  inputSeeing.addEventListener('input', () => {
    appState.params.seeingFwhmArcsec = parseFloat(inputSeeing.value);
    labelSeeing.textContent = `${appState.params.seeingFwhmArcsec.toFixed(1)}"`;
    recalculate();
  });

  inputAirmass.addEventListener('input', () => {
    appState.params.airmass = parseFloat(inputAirmass.value);
    labelAirmass.textContent = `${appState.params.airmass.toFixed(2)}`;
    recalculate();
  });

  inputRn.addEventListener('input', () => {
    appState.params.readNoiseE = parseFloat(inputRn.value);
    labelRn.textContent = `${appState.params.readNoiseE.toFixed(1)} e-`;
    recalculate();
  });

  inputExp.addEventListener('input', () => {
    appState.params.exposureS = parseFloat(inputExp.value);
    labelExp.textContent = `${appState.params.exposureS.toFixed(0)} s`;
    recalculate();
  });

  inputNExp.addEventListener('input', () => {
    appState.params.nExposures = parseInt(inputNExp.value) || 1;
    labelNExp.textContent = `${appState.params.nExposures}`;
    recalculate();
  });

  // Inverse Solvers
  btnSolveExposure.addEventListener('click', () => {
    const target = parseFloat(inputTargetSnr.value) || 100.0;
    const reqSec = PhotonEngine.solveExposure(appState.params, target);
    resultSolveExposure.innerHTML = `
      <div class="p-2 bg-slate-900 rounded border border-cyan-800 text-xs">
        <span class="text-slate-400">Tiempo para SNR=${target}:</span>
        <span class="font-bold text-cyan-400 font-mono ml-1">${reqSec.toFixed(1)} s</span>
        <span class="text-slate-500 text-[11px]">(${(reqSec/60).toFixed(1)} min)</span>
      </div>
    `;
  });

  btnSolveLimit.addEventListener('click', () => {
    const target = parseFloat(inputLimitSnr.value) || 5.0;
    const limMag = PhotonEngine.solveLimitingMagnitude(appState.params, target);
    resultSolveLimit.innerHTML = `
      <div class="p-2 bg-slate-900 rounded border border-emerald-800 text-xs">
        <span class="text-slate-400">Magnitud límite (${target}σ):</span>
        <span class="font-bold text-emerald-400 font-mono ml-1">${limMag.toFixed(2)} mag</span>
      </div>
    `;
  });

  function recalculate() {
    const ledger = PhotonEngine.calculatePhotonBudget(appState.params);
    appState.currentLedger = ledger;

    // Update Quick Metric Cards
    metricSnr.textContent = ledger.snr.toFixed(1);
    metricSourceRate.textContent = `${ledger.sourceElectronsPerSec.toFixed(1)} e-/s`;
    metricSkyRate.textContent = `${ledger.skyElectronsPerSecPerPixel.toFixed(3)} e-/s/pix`;
    metricPlateScale.textContent = `${ledger.pixelScale.toFixed(2)}"/pix`;

    let regName = 'Fondo de Cielo';
    let regColor = 'text-amber-400';
    if (ledger.dominantNoise === 'source_shot') { regName = 'Disparo Fuente'; regColor = 'text-sky-400'; }
    else if (ledger.dominantNoise === 'read_noise') { regName = 'Ruido Lectura'; regColor = 'text-rose-400'; }
    else if (ledger.dominantNoise === 'dark_current') { regName = 'Corriente Oscura'; regColor = 'text-purple-400'; }
    metricRegime.innerHTML = `<span class="${regColor} font-bold">${regName}</span>`;

    // Update Detailed Table
    renderTable(ledger);

    // Update Plots
    PhotonPlotter.renderCascade(cascadePlotContainer, ledger.cascade);
    PhotonPlotter.renderNoiseDonut(donutPlotContainer, ledger);
    PhotonPlotter.renderSnrCurve(snrCurveContainer, appState.params, appState.params.exposureS);
  }

  function renderTable(ledger) {
    if (!ledgerTable) return;
    ledgerTable.innerHTML = `
      <tr class="border-b border-slate-800/80">
        <td class="py-2 text-slate-400 font-medium">Fotoelectrones de la Fuente (S)</td>
        <td class="py-2 text-right font-mono font-bold text-sky-400">${ledger.S.toFixed(1)} e-</td>
        <td class="py-2 text-right font-mono text-slate-400">${((ledger.varSource / ledger.totalVariance) * 100).toFixed(1)}% var</td>
      </tr>
      <tr class="border-b border-slate-800/80">
        <td class="py-2 text-slate-400 font-medium">Fotoelectrones de Fondo de Cielo (B)</td>
        <td class="py-2 text-right font-mono font-bold text-amber-400">${ledger.B.toFixed(1)} e-</td>
        <td class="py-2 text-right font-mono text-slate-400">${((ledger.varSky / ledger.totalVariance) * 100).toFixed(1)}% var</td>
      </tr>
      <tr class="border-b border-slate-800/80">
        <td class="py-2 text-slate-400 font-medium">Electrones Térmicos de Corriente Oscura (D)</td>
        <td class="py-2 text-right font-mono text-purple-400 font-semibold">${ledger.D.toFixed(1)} e-</td>
        <td class="py-2 text-right font-mono text-slate-400">${((ledger.varDark / ledger.totalVariance) * 100).toFixed(1)}% var</td>
      </tr>
      <tr class="border-b border-slate-800/80">
        <td class="py-2 text-slate-400 font-medium">Varianza de Ruido de Lectura (σ_RN²)</td>
        <td class="py-2 text-right font-mono text-rose-400 font-semibold">${ledger.RN2.toFixed(1)} e-²</td>
        <td class="py-2 text-right font-mono text-slate-400">${((ledger.varRead / ledger.totalVariance) * 100).toFixed(1)}% var</td>
      </tr>
      <tr class="border-b border-slate-800/80 bg-slate-900/40">
        <td class="py-2 text-slate-200 font-semibold">Varianza de Ruido Total (σ_total²)</td>
        <td class="py-2 text-right font-mono font-bold text-slate-100">${ledger.totalVariance.toFixed(1)} e-²</td>
        <td class="py-2 text-right font-mono text-slate-400">100.0%</td>
      </tr>
      <tr class="border-b border-slate-800/80">
        <td class="py-2 text-slate-400 font-medium">Ruido Total Eficaz (σ_total = √Var)</td>
        <td class="py-2 text-right font-mono font-bold text-slate-200">${Math.sqrt(ledger.totalVariance).toFixed(1)} e-</td>
        <td class="py-2 text-right font-mono text-slate-400">—</td>
      </tr>
      <tr class="border-b border-slate-800/80 bg-cyan-950/20">
        <td class="py-2.5 text-cyan-300 font-bold">Relación Señal a Ruido (SNR = S / σ)</td>
        <td class="py-2.5 text-right font-mono font-bold text-cyan-400 text-sm">${ledger.snr.toFixed(2)}</td>
        <td class="py-2.5 text-right font-mono text-cyan-300 font-semibold">${ledger.isSaturated ? 'SATURADO' : 'Lineal'}</td>
      </tr>
      <tr>
        <td class="py-2 text-slate-400 font-medium">Electrones en Píxel Central / Pozo Lleno</td>
        <td class="py-2 text-right font-mono ${ledger.isSaturated ? 'text-rose-400 font-bold' : 'text-slate-300'}">
          ${ledger.peakPixelElectrons.toFixed(0)} / ${ledger.fullWellE} e-
        </td>
        <td class="py-2 text-right font-mono text-slate-400">
          ${((ledger.peakPixelElectrons / ledger.fullWellE) * 100).toFixed(1)}%
        </td>
      </tr>
    `;
  }

  // CLI Emulator
  const cliOutput = document.getElementById('cli-terminal-output');
  const cliInput = document.getElementById('cli-terminal-input');
  if (cliOutput && cliInput) {
    CliEmulator.init(cliOutput, cliInput, appState, (action, payload) => {
      if (action === 'recalculate') {
        recalculate();
      } else if (action === 'load_preset') {
        telescopeSelect.value = payload;
        telescopeSelect.dispatchEvent(new Event('change'));
      }
    });
  }

  // Initial Calculation
  recalculate();
});
