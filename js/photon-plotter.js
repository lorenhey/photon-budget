/**
 * photon-budget — Scientific SVG Plotter (ES / EN)
 * Publication-style monochromatic / ink-accent plots using CSS variables
 * so light and dark themes switch cleanly without re-hardcoding colors.
 */

const PhotonPlotter = (() => {
  const PLOT_TEXT = {
    es: {
      cascadeAria: 'Cascada de transmisión fotónica a través del tren óptico',
      cascadeSubtitle: 'Fracción acumulada respecto del flujo TOA sobre área geométrica',
      snrAria: 'Curva de relación señal a ruido en función del tiempo de subexposición',
      snrSubtitle: 'SNR acumulado en función del tiempo por subexposición t_sub (eje horizontal logarítmico)',
      satLabel: 'Saturación',
      legendCurrent: (n) => `Estrategia actual (N_exp = ${n})`,
      legendSingle: 'Toma individual (N_exp = 1)',
      xAxisTitle: 'Tiempo por subexposición t_sub'
    },
    en: {
      cascadeAria: 'Photon throughput cascade through the optical train',
      cascadeSubtitle: 'Cumulative fraction relative to TOA flux over geometric aperture',
      snrAria: 'Signal-to-noise ratio curve versus subexposure time',
      snrSubtitle: 'Cumulative SNR versus subexposure time t_sub (logarithmic horizontal axis)',
      satLabel: 'Saturation',
      legendCurrent: (n) => `Current strategy (N_exp = ${n})`,
      legendSingle: 'Single exposure (N_exp = 1)',
      xAxisTitle: 'Subexposure time t_sub'
    }
  };

  function formatRate(val) {
    if (!Number.isFinite(val)) return '—';
    if (val === 0) return '0';
    if (val >= 1e5 || val < 1e-2) return val.toExponential(2);
    if (val >= 100) return val.toFixed(1);
    return val.toFixed(2);
  }

  function formatTimeLabel(sec) {
    if (sec >= 3600) return `${(sec / 3600).toFixed(sec % 3600 === 0 ? 0 : 1)} h`;
    if (sec >= 60) return `${(sec / 60).toFixed(sec % 60 === 0 ? 0 : 1)} m`;
    return `${sec} s`;
  }

  /**
   * Render Photon Throughput Cascade (horizontal bar plot, normalized 0..100%).
   * Strictly sized so labels never clip on the right edge.
   */
  function renderCascade(container, ledger, lang = 'es', stageFormatter = null) {
    if (!container || !ledger || !ledger.cascade || ledger.cascade.length === 0) return;
    const t = PLOT_TEXT[lang === 'en' ? 'en' : 'es'];

    const cascade = ledger.cascade;
    const width = 760;
    const rowH = 30;
    const gap = 8;
    const padTop = 26;
    const padBottom = 34;
    const labelX = 8;
    const barX = 278;
    const barMaxW = 305;
    const valueX = barX + barMaxW + 12;
    const height = padTop + cascade.length * (rowH + gap) + padBottom;

    const axisY = padTop + cascade.length * (rowH + gap) + 4;
    const ticks = [0, 25, 50, 75, 100];
    let gridHtml = '';
    ticks.forEach(pct => {
      const x = barX + (pct / 100) * barMaxW;
      gridHtml += `
        <line x1="${x}" y1="${padTop - 6}" x2="${x}" y2="${axisY}" class="plot-grid" />
        <line x1="${x}" y1="${axisY}" x2="${x}" y2="${axisY + 4}" class="plot-axis" />
        <text x="${x}" y="${axisY + 18}" class="plot-tick" text-anchor="middle">${pct}%</text>
      `;
    });

    let rowsHtml = '';
    cascade.forEach((step, idx) => {
      const y = padTop + idx * (rowH + gap);
      const frac = Math.max(0, Math.min(1, step.cumulativeFactor));
      const barW = frac > 0 ? Math.max(2, frac * barMaxW) : 0;
      const isLast = idx === cascade.length - 1;
      const barClass = isLast ? 'plot-bar-final' : 'plot-bar';
      const formatted = stageFormatter ? stageFormatter(step, ledger) : { name: step.name, unit: step.unit };
      const labelText = formatted.name.length > 42 ? `${formatted.name.slice(0, 40)}…` : formatted.name;
      const valText = `${formatRate(step.rate)} ${formatted.unit} (${(frac * 100).toFixed(1)}%)`;

      rowsHtml += `
        <g>
          <text x="${labelX}" y="${y + 19}" class="plot-row-label">${escapeXml(labelText)}</text>
          <rect x="${barX}" y="${y + 5}" width="${barMaxW}" height="18" class="plot-bar-track" />
          <rect x="${barX}" y="${y + 5}" width="${barW.toFixed(1)}" height="18" class="${barClass}" />
          <text x="${valueX}" y="${y + 19}" class="plot-value-label">${escapeXml(valText)}</text>
        </g>
      `;
    });

    container.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" class="scientific-plot" role="img" aria-label="${escapeXml(t.cascadeAria)}">
        <text x="${barX}" y="14" class="plot-subtitle">${escapeXml(t.cascadeSubtitle)}</text>
        ${gridHtml}
        <line x1="${barX}" y1="${padTop - 6}" x2="${barX}" y2="${axisY}" class="plot-axis" />
        <line x1="${barX}" y1="${axisY}" x2="${barX + barMaxW}" y2="${axisY}" class="plot-axis" />
        ${rowsHtml}
      </svg>
    `;
  }

  /**
   * Render SNR vs Subexposure Time Curve (log-x, linear-y)
   */
  function renderSnrCurve(container, baseParams, currentLedger, lang = 'es') {
    if (!container || !baseParams || !currentLedger) return;
    const t = PLOT_TEXT[lang === 'en' ? 'en' : 'es'];

    const width = 760;
    const height = 285;
    const padL = 66;
    const padR = 26;
    const padT = 30;
    const padB = 48;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const nExp = Math.max(1, Math.round(baseParams.nExposures || 1));
    const currentExp = Math.max(1, baseParams.exposureS || 1);

    const minT = 1;
    const maxT = Math.max(3600, Math.pow(10, Math.ceil(Math.log10(currentExp))));
    const nPts = 64;
    const times = [];
    for (let i = 0; i <= nPts; i++) {
      const logT = Math.log10(minT) + (i / nPts) * (Math.log10(maxT) - Math.log10(minT));
      times.push(Math.pow(10, logT));
    }

    const snrMulti = times.map(tVal =>
      PhotonEngine.calculatePhotonBudget({ ...baseParams, exposureS: tVal, nExposures: nExp }).snr
    );
    const snrSingle = nExp > 1
      ? times.map(tVal => PhotonEngine.calculatePhotonBudget({ ...baseParams, exposureS: tVal, nExposures: 1 }).snr)
      : null;

    const rawMax = Math.max(1, currentLedger.snr, ...snrMulti);
    const maxSnr = niceUpperBound(rawMax);

    const logMin = Math.log10(minT);
    const logMax = Math.log10(maxT);

    function map(tVal, snr) {
      const clampedT = Math.max(minT, Math.min(maxT, tVal));
      const px = padL + ((Math.log10(clampedT) - logMin) / (logMax - logMin)) * plotW;
      const py = padT + plotH - (Math.max(0, snr) / maxSnr) * plotH;
      return { px, py };
    }

    const buildPath = (arr) => arr.map((val, i) => {
      const pt = map(times[i], val);
      return `${i === 0 ? 'M' : 'L'} ${pt.px.toFixed(1)} ${pt.py.toFixed(1)}`;
    }).join(' ');

    const mainPath = buildPath(snrMulti);
    const singlePath = snrSingle ? buildPath(snrSingle) : '';

    let gridHtml = '';
    const candidateTimeTicks = [1, 3, 10, 30, 60, 180, 600, 1800, 3600, 7200, 14400];
    const timeTicks = candidateTimeTicks.filter(tt => tt >= minT && tt <= maxT);
    timeTicks.forEach(tt => {
      const p = map(tt, 0);
      gridHtml += `
        <line x1="${p.px.toFixed(1)}" y1="${padT}" x2="${p.px.toFixed(1)}" y2="${padT + plotH}" class="plot-grid" />
        <line x1="${p.px.toFixed(1)}" y1="${padT + plotH}" x2="${p.px.toFixed(1)}" y2="${padT + plotH - 5}" class="plot-axis" />
        <text x="${p.px.toFixed(1)}" y="${padT + plotH + 17}" class="plot-tick" text-anchor="middle">${formatTimeLabel(tt)}</text>
      `;
    });

    const ySteps = 4;
    for (let i = 0; i <= ySteps; i++) {
      const st = (maxSnr * i) / ySteps;
      const p = map(minT, st);
      const label = maxSnr >= 100 ? st.toFixed(0) : (maxSnr >= 10 ? st.toFixed(1) : st.toFixed(2));
      gridHtml += `
        <line x1="${padL}" y1="${p.py.toFixed(1)}" x2="${padL + plotW}" y2="${p.py.toFixed(1)}" class="plot-grid" />
        <line x1="${padL}" y1="${p.py.toFixed(1)}" x2="${padL + 5}" y2="${p.py.toFixed(1)}" class="plot-axis" />
        <text x="${padL - 8}" y="${(p.py + 4).toFixed(1)}" class="plot-tick" text-anchor="end">${label}</text>
      `;
    }

    const tSat = PhotonEngine.solveMaxSubexposure(baseParams, 1.0);
    let satHtml = '';
    if (Number.isFinite(tSat) && tSat >= minT && tSat <= maxT) {
      const sp = map(tSat, maxSnr);
      const labelAnchor = sp.px > padL + plotW - 130 ? 'end' : 'start';
      const labelDx = labelAnchor === 'end' ? -6 : 6;
      satHtml = `
        <line x1="${sp.px.toFixed(1)}" y1="${padT}" x2="${sp.px.toFixed(1)}" y2="${padT + plotH}" class="plot-sat-line" />
        <text x="${(sp.px + labelDx).toFixed(1)}" y="${padT + 14}" class="plot-sat-label" text-anchor="${labelAnchor}">
          ${escapeXml(t.satLabel)} t = ${tSat.toFixed(0)} s
        </text>
      `;
    }

    const curPt = map(currentExp, currentLedger.snr);
    const placeLeft = curPt.px > padL + plotW * 0.58;
    const placeBelow = curPt.py < padT + 42;
    const labelAnchor = placeLeft ? 'end' : 'start';
    const labelX = curPt.px + (placeLeft ? -10 : 10);
    const labelY = curPt.py + (placeBelow ? 18 : -10);
    const markerText = `t_sub = ${currentExp.toFixed(0)} s (${nExp}×) → SNR = ${currentLedger.snr.toFixed(1)}`;

    const legendHtml = nExp > 1
      ? `
        <g transform="translate(${padL + 12}, ${padT + 14})">
          <line x1="0" y1="0" x2="22" y2="0" class="plot-curve-main" />
          <text x="28" y="4" class="plot-legend">${escapeXml(t.legendCurrent(nExp))}</text>
          <line x1="0" y1="16" x2="22" y2="16" class="plot-curve-ref" />
          <text x="28" y="20" class="plot-legend">${escapeXml(t.legendSingle)}</text>
        </g>
      `
      : `
        <g transform="translate(${padL + 12}, ${padT + 14})">
          <line x1="0" y1="0" x2="22" y2="0" class="plot-curve-main" />
          <text x="28" y="4" class="plot-legend">${escapeXml(t.legendSingle)}</text>
        </g>
      `;

    container.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" class="scientific-plot" role="img" aria-label="${escapeXml(t.snrAria)}">
        <text x="${padL}" y="17" class="plot-subtitle">${escapeXml(t.snrSubtitle)}</text>
        ${gridHtml}
        <rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" class="plot-frame" />
        ${satHtml}
        ${singlePath ? `<path d="${singlePath}" class="plot-curve-ref" />` : ''}
        <path d="${mainPath}" class="plot-curve-main" />
        <line x1="${curPt.px.toFixed(1)}" y1="${curPt.py.toFixed(1)}" x2="${curPt.px.toFixed(1)}" y2="${padT + plotH}" class="plot-drop-line" />
        <circle cx="${curPt.px.toFixed(1)}" cy="${curPt.py.toFixed(1)}" r="4.5" class="${currentLedger.isSaturated ? 'plot-point-sat' : 'plot-point'}" />
        <text x="${labelX.toFixed(1)}" y="${labelY.toFixed(1)}" class="${currentLedger.isSaturated ? 'plot-point-label-sat' : 'plot-point-label'}" text-anchor="${labelAnchor}">
          ${escapeXml(markerText)}
        </text>
        ${legendHtml}
        <text x="${padL + plotW / 2}" y="${height - 10}" class="plot-axis-title" text-anchor="middle">${escapeXml(t.xAxisTitle)}</text>
        <text x="18" y="${padT + plotH / 2}" class="plot-axis-title" text-anchor="middle" transform="rotate(-90 18 ${padT + plotH / 2})">SNR</text>
      </svg>
    `;
  }

  function niceUpperBound(val) {
    const padded = val * 1.12;
    const exp = Math.floor(Math.log10(padded));
    const base = Math.pow(10, exp);
    const frac = padded / base;
    let nice;
    if (frac <= 1.2) nice = 1.2;
    else if (frac <= 1.5) nice = 1.5;
    else if (frac <= 2.0) nice = 2.0;
    else if (frac <= 2.5) nice = 2.5;
    else if (frac <= 3.0) nice = 3.0;
    else if (frac <= 4.0) nice = 4.0;
    else if (frac <= 5.0) nice = 5.0;
    else if (frac <= 6.0) nice = 6.0;
    else if (frac <= 8.0) nice = 8.0;
    else nice = 10.0;
    return nice * base;
  }

  function escapeXml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  return {
    renderCascade,
    renderSnrCurve,
    formatRate
  };
})();
