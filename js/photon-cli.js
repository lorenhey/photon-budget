/**
 * PhotonBudget - CliEmulator
 * In-browser interactive terminal emulating the 'pbudget' / 'photon-budget' CLI tool.
 */

const CliEmulator = (() => {
  let outputElement = null;
  let inputElement = null;
  let appStateRef = null;
  let executeAction = null;

  const COMMAND_HISTORY = [];
  let historyIndex = -1;

  function init(outputEl, inputEl, appState, actionCallback) {
    outputElement = outputEl;
    inputElement = inputEl;
    appStateRef = appState;
    executeAction = actionCallback;

    printBanner();

    inputElement.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const cmd = inputElement.value.trim();
        if (cmd) {
          COMMAND_HISTORY.push(cmd);
          historyIndex = COMMAND_HISTORY.length;
          printLine(`$ ${cmd}`, 'text-emerald-400 font-bold');
          executeCommand(cmd);
          inputElement.value = '';
          scrollBottom();
        }
      } else if (e.key === 'ArrowUp') {
        if (historyIndex > 0) {
          historyIndex--;
          inputElement.value = COMMAND_HISTORY[historyIndex];
        }
      } else if (e.key === 'ArrowDown') {
        if (historyIndex < COMMAND_HISTORY.length - 1) {
          historyIndex++;
          inputElement.value = COMMAND_HISTORY[historyIndex];
        } else {
          historyIndex = COMMAND_HISTORY.length;
          inputElement.value = '';
        }
      }
    });
  }

  function printBanner() {
    printLine('photon-budget v2.0.0 — Transparent Astrophysical Photon Accounting Ledger', 'text-cyan-400 font-bold');
    printLine('Contabilidad fotónica rigurosa desde la fuente celeste hasta los electrones del detector.\nEscribí "help" para ver comandos o "demo" para iniciar.\n', 'text-slate-400');
  }

  function printLine(text, className = 'text-slate-200') {
    if (!outputElement) return;
    const div = document.createElement('div');
    div.className = className;
    div.textContent = text;
    outputElement.appendChild(div);
  }

  function scrollBottom() {
    if (outputElement) outputElement.scrollTop = outputElement.scrollHeight;
  }

  function executeCommand(rawInput) {
    const parts = rawInput.split(' ').filter(Boolean);
    let cmd = parts[0];
    let args = parts.slice(1);

    if ((cmd === 'photon-budget' || cmd === 'pbudget') && parts.length > 1) {
      cmd = parts[1];
      args = parts.slice(2);
    }

    switch (cmd) {
      case 'help':
        printLine('Comandos soportados:', 'text-amber-400 font-semibold');
        printLine('  pbudget calculate             Calcula el presupuesto de fotones y SNR actual.');
        printLine('  pbudget losses                Muestra la cascada de pérdidas fotónicas.');
        printLine('  pbudget exposure --snr <val>  Calcula el tiempo de exposición requerido.');
        printLine('  pbudget limit --snr <val>     Calcula la magnitud límite para el tiempo actual.');
        printLine('  pbudget presets               Lista los telescopios preconfigurados.');
        printLine('  demo                          Ejecuta una demostración guiada completa.');
        printLine('  clear                         Limpia la terminal.');
        break;

      case 'clear':
        if (outputElement) outputElement.innerHTML = '';
        break;

      case 'presets':
        printLine('--- TELESCOPIOS PRECONFIGURADOS ---', 'text-cyan-400 font-bold');
        PhotonCatalog.TELESCOPES.forEach(t => {
          printLine(`  [${t.id.padEnd(12)}] ${t.name.padEnd(45)} D: ${t.diameterM}m | f: ${t.focalLengthMm}mm | QE: ${(t.qe*100).toFixed(0)}%`);
        });
        break;

      case 'calculate':
        if (!appStateRef || !appStateRef.currentLedger) {
          printLine('Calculando presupuesto...', 'text-slate-400');
          if (executeAction) executeAction('recalculate', null);
        }
        const res = appStateRef.currentLedger;
        printLine('=== LEDGER FOTÓNICO & SEÑAL / RUIDO ===', 'text-emerald-400 font-bold');
        printLine(`Banda Fotométrica:    ${res.band.name} (λ0 = ${res.band.lambda0_angstrom} Å, Δλ = ${res.band.delta_lambda_angstrom} Å)`);
        printLine(`Electrones Fuente:    ${res.S.toFixed(1)} e- (Tasa: ${res.sourceElectronsPerSec.toFixed(2)} e-/s, EE: ${(res.encircledEnergy*100).toFixed(1)}%)`);
        printLine(`Electrones Fondo:     ${res.B.toFixed(1)} e- (Área apertura: ${res.apertureAreaArcsec2.toFixed(2)} arcsec², Pixeles: ${res.nPixExtraction.toFixed(1)})`);
        printLine(`Electrones Oscura:    ${res.D.toFixed(1)} e- (Corriente: ${appStateRef.params.darkCurrentEPerSecPix} e-/s/pix)`);
        printLine(`Varianza Lectura:     ${res.varRead.toFixed(1)} e-² (RN: ${appStateRef.params.readNoiseE} e- en ${res.nExposures} exp)`);
        printLine(`Varianza Total:       ${res.totalVariance.toFixed(1)} e-²`);
        printLine(`Relación S/N (SNR):   ${res.snr.toFixed(2)} [${res.dominantNoise}]`, 'text-cyan-400 font-bold');
        printLine(`Píxel más brillante:  ${res.peakPixelElectrons.toFixed(0)} e- / ${res.fullWellE} e- (${res.isSaturated ? 'SATURADO' : 'Lineal'})`);
        break;

      case 'losses':
        if (appStateRef && appStateRef.currentLedger) {
          printLine('=== CASCADA DE PÉRDIDAS FOTÓNICAS ===', 'text-sky-400 font-bold');
          appStateRef.currentLedger.cascade.forEach((step, idx) => {
            printLine(`  ${(idx + 1)}. ${step.name.padEnd(30)} ${step.photons.toExponential(2)} fotones/s  (${step.percent.toFixed(1)}%)`);
          });
        }
        break;

      case 'exposure':
        let targetSNR = 100.0;
        const snrIdx = args.indexOf('--snr');
        if (snrIdx !== -1 && args[snrIdx + 1]) {
          targetSNR = parseFloat(args[snrIdx + 1]);
        }
        const reqTime = PhotonEngine.solveExposure(appStateRef.params, targetSNR);
        printLine(`Cálculo inverso: Tiempo para alcanzar SNR = ${targetSNR}:`, 'text-amber-400 font-bold');
        printLine(`Tiempo total requerido: ${reqTime.toFixed(1)} segundos (${(reqTime / 60).toFixed(2)} minutos)`, 'text-white font-mono');
        break;

      case 'limit':
        let limSNR = 5.0;
        const limIdx = args.indexOf('--snr');
        if (limIdx !== -1 && args[limIdx + 1]) {
          limSNR = parseFloat(args[limIdx + 1]);
        }
        const limMag = PhotonEngine.solveLimitingMagnitude(appStateRef.params, limSNR);
        printLine(`Cálculo inverso: Magnitud límite para SNR = ${limSNR} en ${appStateRef.params.exposureS * appStateRef.params.nExposures}s:`, 'text-amber-400 font-bold');
        printLine(`Magnitud límite V: ${limMag.toFixed(2)} mag`, 'text-emerald-400 font-mono font-bold');
        break;

      case 'demo':
        printLine('=== INICIANDO DEMOSTRACIÓN DE CONTABILIDAD FOTÓNICA ===', 'text-amber-400 font-bold');
        printLine('Cargando escenario: Telescopio Robótico 0.50m en cielo rural observando supernova V=18.0 mag...', 'text-slate-300');
        if (executeAction) executeAction('load_preset', 'robotic_05');
        setTimeout(() => {
          executeCommand('calculate');
          setTimeout(() => {
            executeCommand('losses');
            printLine('\nDemostración finalizada. Podés ajustar los controles ópticos o resolver tiempos de exposición.', 'text-emerald-400 font-semibold');
          }, 500);
        }, 400);
        break;

      default:
        printLine(`Comando no reconocido: "${cmd}". Escribí "help" para ver la lista de comandos disponibles.`, 'text-rose-400');
        break;
    }
  }

  return {
    init,
    printLine,
    executeCommand
  };
})();
