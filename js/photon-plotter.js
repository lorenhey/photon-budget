/**
 * PhotonBudget - Interactive SVG Visualizer
 * Renders:
 * 1. Photon Loss Waterfall Cascade (Top of Atmosphere -> Detector electrons)
 * 2. Noise Variance Donut Breakdown (Source shot, Sky, Dark, Read noise)
 * 3. SNR vs. Exposure Time Progression Curve
 */

const PhotonPlotter = (() => {

  /**
   * Render the Photon Loss Cascade Waterfall Chart.
   */
  function renderCascade(container, cascade) {
    if (!container || !cascade || cascade.length === 0) return;

    const width = 640;
    const height = 240;
    const maxVal = cascade[0].photons || 1;

    let barsHtml = '';
    const barHeight = 28;
    const gap = 16;
    const startY = 30;

    const colors = ['#38bdf8', '#0ea5e9', '#0284c7', '#0369a1', '#10b981'];

    cascade.forEach((step, idx) => {
      const y = startY + idx * (barHeight + gap);
      // Logarithmic scaling for huge dynamic range or normalized fraction
      const frac = Math.max(0.015, Math.min(1.0, step.photons / maxVal));
      const barW = frac * 380;
      const color = colors[idx % colors.length];

      barsHtml += `
        <g class="transition-all duration-300">
          <text x="15" y="${y + 18}" fill="#cbd5e1" font-size="11" font-family="system-ui" font-weight="500">
            ${step.name}
          </text>
          <rect x="200" y="${y}" width="${barW}" height="${barHeight}" rx="4" fill="${color}" opacity="0.85"/>
          <text x="${200 + barW + 10}" y="${y + 18}" fill="#94a3b8" font-size="10" font-family="monospace">
            ${formatScientific(step.photons)} fotones/s (${step.percent.toFixed(1)}%)
          </text>
        </g>
      `;
    });

    container.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" class="w-full h-auto bg-slate-950 rounded-lg border border-slate-800 shadow-inner">
        <text x="15" y="18" fill="#64748b" font-size="10" font-family="monospace" uppercase font-weight="bold">
          CASCADA DE PÉRDIDAS FOTÓNICAS A TRAVÉS DEL TREN ÓPTICO
        </text>
        ${barsHtml}
      </svg>
    `;
  }

  /**
   * Render the Noise Variance Donut Chart.
   */
  function renderNoiseDonut(container, ledger) {
    if (!container || !ledger) return;

    const width = 300;
    const height = 240;
    const cx = 110;
    const cy = 120;
    const rOuter = 75;
    const rInner = 45;

    const total = ledger.totalVariance || 1;
    const slices = [
      { label: 'Disparo Fuente (S)', val: ledger.varSource, color: '#38bdf8' },
      { label: 'Fondo Cielo (B)', val: ledger.varSky, color: '#f59e0b' },
      { label: 'Corriente Oscura (D)', val: ledger.varDark, color: '#a855f7' },
      { label: 'Ruido Lectura (RN²)', val: ledger.varRead, color: '#f43f5e' }
    ];

    let currentAngle = -Math.PI / 2;
    let pathsHtml = '';

    slices.forEach(slice => {
      const frac = slice.val / total;
      if (frac <= 0) return;
      const angle = frac * 2 * Math.PI;
      const endAngle = currentAngle + angle;

      const x1 = cx + rOuter * Math.cos(currentAngle);
      const y1 = cy + rOuter * Math.sin(currentAngle);
      const x2 = cx + rOuter * Math.cos(endAngle);
      const y2 = cy + rOuter * Math.sin(endAngle);

      const x3 = cx + rInner * Math.cos(endAngle);
      const y3 = cy + rInner * Math.sin(endAngle);
      const x4 = cx + rInner * Math.cos(currentAngle);
      const y4 = cy + rInner * Math.sin(currentAngle);

      const largeArc = angle > Math.PI ? 1 : 0;

      const d = `
        M ${x1} ${y1}
        A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${x2} ${y2}
        L ${x3} ${y3}
        A ${rInner} ${rInner} 0 ${largeArc} 0 ${x4} ${y4}
        Z
      `;

      pathsHtml += `<path d="${d}" fill="${slice.color}" opacity="0.9" stroke="#0f172a" stroke-width="1.5"/>`;
      currentAngle = endAngle;
    });

    // Legend
    let legendHtml = '';
    slices.forEach((slice, idx) => {
      const pct = ((slice.val / total) * 100).toFixed(1);
      legendHtml += `
        <div class="flex items-center gap-2 text-[10px]">
          <span class="w-2.5 h-2.5 rounded-full inline-block" style="background-color: ${slice.color};"></span>
          <span class="text-slate-300 font-medium">${slice.label}:</span>
          <span class="font-mono text-slate-400 font-bold ml-auto">${pct}%</span>
        </div>
      `;
    });

    // Dominant regime text
    let regimeBadge = '';
    if (ledger.dominantNoise === 'source_shot') regimeBadge = '<span class="text-sky-400 font-bold">Source-Shot Limited</span>';
    else if (ledger.dominantNoise === 'sky_background') regimeBadge = '<span class="text-amber-400 font-bold">Sky-Background Limited</span>';
    else if (ledger.dominantNoise === 'read_noise') regimeBadge = '<span class="text-rose-400 font-bold">Read-Noise Limited</span>';
    else regimeBadge = '<span class="text-purple-400 font-bold">Dark-Current Limited</span>';

    container.innerHTML = `
      <div class="flex flex-col sm:flex-row items-center gap-4 bg-slate-950 p-4 rounded-lg border border-slate-800">
        <svg viewBox="0 0 ${width} ${height}" class="w-48 h-auto flex-shrink-0">
          ${pathsHtml}
          <circle cx="${cx}" cy="${cy}" r="${rInner - 2}" fill="#0f172a"/>
          <text x="${cx}" y="${cy - 2}" fill="#cbd5e1" font-size="11" font-family="monospace" font-weight="bold" text-anchor="middle">
            SNR
          </text>
          <text x="${cx}" y="${cy + 15}" fill="#38bdf8" font-size="14" font-family="monospace" font-weight="bold" text-anchor="middle">
            ${ledger.snr.toFixed(1)}
          </text>
        </svg>

        <div class="flex-1 space-y-2 w-full">
          <div class="border-b border-slate-800 pb-1 flex justify-between items-center text-xs">
            <span class="text-slate-400">Régimen Dominante:</span>
            ${regimeBadge}
          </div>
          <div class="space-y-1.5 pt-1">
            ${legendHtml}
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Render SNR Growth vs Exposure Time Curve.
   */
  function renderSnrCurve(container, baseParams, currentExp) {
    if (!container || !baseParams) return;

    const width = 640;
    const height = 240;
    const padL = 55;
    const padR = 25;
    const padT = 25;
    const padB = 40;

    const times = [1, 5, 10, 30, 60, 120, 300, 600, 1200, 1800, 3600];
    const snrs = times.map(t => {
      const res = PhotonEngine.calculatePhotonBudget({ ...baseParams, exposureS: t, nExposures: 1 });
      return res.snr;
    });

    const maxTime = times[times.length - 1];
    const maxSnr = Math.max(10, Math.max(...snrs) * 1.15);

    function map(t, snr) {
      const px = padL + (Math.log10(t) / Math.log10(maxTime)) * (width - padL - padR);
      const py = (height - padB) - (snr / maxSnr) * (height - padT - padB);
      return { px, py };
    }

    let curvePath = '';
    for (let i = 0; i < times.length; i++) {
      const pt = map(times[i], snrs[i]);
      curvePath += (i === 0 ? `M ${pt.px} ${pt.py}` : ` L ${pt.px} ${pt.py}`);
    }

    // Current operating point
    const curRes = PhotonEngine.calculatePhotonBudget({ ...baseParams, exposureS: currentExp, nExposures: 1 });
    const curPt = map(Math.max(1, currentExp), curRes.snr);

    // Grid & labels
    let gridHtml = '';
    const timeTicks = [1, 10, 60, 600, 3600];
    timeTicks.forEach(tt => {
      const p = map(tt, 0);
      gridHtml += `
        <line x1="${p.px}" y1="${padT}" x2="${p.px}" y2="${height - padB}" stroke="#1e293b" stroke-dasharray="2 3"/>
        <text x="${p.px}" y="${height - padB + 14}" fill="#64748b" font-size="9" font-family="monospace" text-anchor="middle">
          ${tt >= 60 ? `${tt/60}m` : `${tt}s`}
        </text>
      `;
    });

    const snrTicks = [0, maxSnr * 0.25, maxSnr * 0.5, maxSnr * 0.75, maxSnr];
    snrTicks.forEach(st => {
      const p = map(1, st);
      gridHtml += `
        <line x1="${padL}" y1="${p.py}" x2="${width - padR}" y2="${p.py}" stroke="#1e293b" stroke-dasharray="2 3"/>
        <text x="${padL - 8}" y="${p.py + 3}" fill="#64748b" font-size="9" font-family="monospace" text-anchor="end">
          ${st.toFixed(0)}
        </text>
      `;
    });

    container.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" class="w-full h-auto bg-slate-950 rounded-lg border border-slate-800 shadow-inner">
        <text x="15" y="16" fill="#64748b" font-size="10" font-family="monospace" uppercase font-weight="bold">
          CURVA DE RELACIÓN SEÑAL-RUIDO (SNR) VS. TIEMPO DE EXPOSICIÓN (SUBEXPOSICIÓN INDIVIDUAL)
        </text>
        <g id="grid">${gridHtml}</g>
        <path d="${curvePath}" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="${curPt.px}" cy="${curPt.py}" r="5" fill="#f59e0b" stroke="#ffffff" stroke-width="1.5"/>
        <text x="${curPt.px + 8}" y="${curPt.py - 6}" fill="#f59e0b" font-size="10" font-family="monospace" font-weight="bold">
          t=${currentExp}s, SNR=${curRes.snr.toFixed(1)}
        </text>
        <text x="${width/2}" y="${height - 8}" fill="#cbd5e1" font-size="10" font-family="system-ui" font-weight="600" text-anchor="middle">
          Tiempo de Exposición (escala logarítmica)
        </text>
        <text x="18" y="${height/2}" fill="#cbd5e1" font-size="10" font-family="system-ui" font-weight="600" text-anchor="middle" transform="rotate(-90 18 ${height/2})">
          SNR
        </text>
      </svg>
    `;
  }

  function formatScientific(val) {
    if (val >= 1e6) return val.toExponential(2);
    if (val >= 100) return val.toFixed(0);
    if (val >= 1) return val.toFixed(2);
    if (val > 0) return val.toExponential(2);
    return '0';
  }

  return {
    renderCascade,
    renderNoiseDonut,
    renderSnrCurve
  };
})();
