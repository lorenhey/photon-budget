/**
 * photon-budget — Optical & Astronomical Photon Engine (client-side)
 * End-to-end photon accounting ledger, atmospheric transmission,
 * CCD signal-to-noise ratio (SNR) equation, and inverse solvers.
 */

const PhotonEngine = (() => {
  const H_PLANCK_ERG_S = 6.62607015e-27;
  const C_LIGHT_CM_S = 2.99792458e10;
  const FWHM_TO_SIGMA = 2.3548200450309493;

  // Standard photometric bands (approximate rectangular-passband reference parameters)
  const BANDS = {
    johnson_u: { name: 'Johnson U', system: 'Johnson-Cousins', lambda0_angstrom: 3650, delta_lambda_angstrom: 680, f0_erg_s_cm2_ang: 4.18e-9, ext_coeff: 0.50 },
    johnson_b: { name: 'Johnson B', system: 'Johnson-Cousins', lambda0_angstrom: 4400, delta_lambda_angstrom: 980, f0_erg_s_cm2_ang: 6.32e-9, ext_coeff: 0.25 },
    johnson_v: { name: 'Johnson V', system: 'Johnson-Cousins', lambda0_angstrom: 5500, delta_lambda_angstrom: 880, f0_erg_s_cm2_ang: 3.63e-9, ext_coeff: 0.15 },
    cousins_r: { name: 'Cousins R', system: 'Johnson-Cousins', lambda0_angstrom: 6500, delta_lambda_angstrom: 1380, f0_erg_s_cm2_ang: 2.18e-9, ext_coeff: 0.10 },
    cousins_i: { name: 'Cousins I', system: 'Johnson-Cousins', lambda0_angstrom: 8000, delta_lambda_angstrom: 1490, f0_erg_s_cm2_ang: 1.13e-9, ext_coeff: 0.07 },
    sdss_u:    { name: "SDSS u'",   system: 'SDSS',            lambda0_angstrom: 3551, delta_lambda_angstrom: 570, f0_erg_s_cm2_ang: 4.88e-9, ext_coeff: 0.52 },
    sdss_g:    { name: "SDSS g'",   system: 'SDSS',            lambda0_angstrom: 4686, delta_lambda_angstrom: 1270, f0_erg_s_cm2_ang: 5.46e-9, ext_coeff: 0.20 },
    sdss_r:    { name: "SDSS r'",   system: 'SDSS',            lambda0_angstrom: 6165, delta_lambda_angstrom: 1150, f0_erg_s_cm2_ang: 2.47e-9, ext_coeff: 0.11 },
    sdss_i:    { name: "SDSS i'",   system: 'SDSS',            lambda0_angstrom: 7481, delta_lambda_angstrom: 1240, f0_erg_s_cm2_ang: 1.39e-9, ext_coeff: 0.08 },
    sdss_z:    { name: "SDSS z'",   system: 'SDSS',            lambda0_angstrom: 8931, delta_lambda_angstrom: 990, f0_erg_s_cm2_ang: 8.42e-10, ext_coeff: 0.05 }
  };

  function getGeometricAreaCm2(diameterM) {
    const dCm = Math.max(0.0, diameterM) * 100.0;
    return (Math.PI / 4.0) * dCm * dCm;
  }

  function getCollectingAreaCm2(diameterM, obstructionM = 0.0) {
    const dCm = Math.max(0.0, diameterM) * 100.0;
    const obsCm = Math.min(dCm, Math.max(0.0, obstructionM) * 100.0);
    return Math.max(0.0, (Math.PI / 4.0) * (dCm * dCm - obsCm * obsCm));
  }

  function getPixelScaleArcsec(pixelSizeUm, focalLengthMm, binning = 1) {
    if (focalLengthMm <= 0) return 0.0;
    return (206.265 * pixelSizeUm * binning) / focalLengthMm;
  }

  function getAtmosphericTransmission(airmass, extCoeff) {
    if (airmass <= 0) return 1.0;
    return Math.pow(10.0, -0.4 * extCoeff * airmass);
  }

  function gaussianEncircledEnergy(radiusArcsec, fwhmArcsec) {
    if (fwhmArcsec <= 0) return 1.0;
    if (radiusArcsec <= 0) return 0.0;
    const sigma = fwhmArcsec / FWHM_TO_SIGMA;
    return 1.0 - Math.exp(-(radiusArcsec * radiusArcsec) / (2.0 * sigma * sigma));
  }

  function calculatePhotonBudget(params) {
    const {
      magnitude = 18.0,
      bandKey = 'johnson_v',
      sourceType = 'point',
      surfaceBrightness = 22.0,

      airmass = 1.2,
      seeingFwhmArcsec = 1.8,
      customAtmTransmission = null,

      diameterM = 0.5,
      focalLengthMm = 4000.0,
      obstructionM = 0.15,
      opticalThroughput = 0.85,

      pixelSizeUm = 3.76,
      binning = 1,
      qe = 0.85,
      readNoiseE = 1.5,
      darkCurrentEPerSecPix = 0.001,
      fullWellE = 50000,

      skyMagPerArcsec2 = 21.2,

      exposureS = 300.0,
      nExposures = 10,
      apertureFwhmMultiplier = 1.35
    } = params;

    const band = BANDS[bandKey] || BANDS.johnson_v;

    // 1. Photon energy at band center
    const lambdaCm = band.lambda0_angstrom * 1e-8;
    const ePhotonErg = (H_PLANCK_ERG_S * C_LIGHT_CM_S) / lambdaCm;

    // 2. Geometry & spatial extraction aperture
    const geometricAreaCm2 = getGeometricAreaCm2(diameterM);
    const collectingAreaCm2 = getCollectingAreaCm2(diameterM, obstructionM);
    const obstructionThroughput = geometricAreaCm2 > 0 ? collectingAreaCm2 / geometricAreaCm2 : 0.0;

    const pixelScale = getPixelScaleArcsec(pixelSizeUm, focalLengthMm, binning);
    const pixelAreaArcsec2 = pixelScale * pixelScale;

    const apertureRadiusArcsec = Math.max(0.05, apertureFwhmMultiplier * seeingFwhmArcsec);
    const apertureAreaArcsec2 = Math.PI * apertureRadiusArcsec * apertureRadiusArcsec;
    const nPixExtraction = pixelAreaArcsec2 > 0 ? Math.max(1.0, apertureAreaArcsec2 / pixelAreaArcsec2) : 1.0;
    const encircledEnergy = sourceType === 'point'
      ? gaussianEncircledEnergy(apertureRadiusArcsec, seeingFwhmArcsec)
      : 1.0;

    // 3. Atmospheric transmission
    const atmTrans = customAtmTransmission !== null
      ? Math.max(0.0, Math.min(1.0, customAtmTransmission))
      : getAtmosphericTransmission(airmass, band.ext_coeff);

    const optTrans = Math.max(0.0, Math.min(1.0, opticalThroughput));
    const qeVal = Math.max(0.0, Math.min(1.0, qe));

    // 4. Incident source flux at Top of Atmosphere (TOA)
    const activeMag = sourceType === 'point' ? magnitude : surfaceBrightness;
    const fluxDensityTOA = band.f0_erg_s_cm2_ang * Math.pow(10.0, -0.4 * activeMag);
    const totalFluxTOA = fluxDensityTOA * band.delta_lambda_angstrom; // erg/s/cm^2 (or per arcsec^2)
    const photonFluxTOAPerCm2 = totalFluxTOA / ePhotonErg;

    // For extended sources, integrate over the extraction aperture solid angle from the start
    const angularFactor = sourceType === 'extended' ? apertureAreaArcsec2 : 1.0;
    const photonRateTOAPerM2 = photonFluxTOAPerCm2 * angularFactor * 10000.0;

    // 5. Stage-by-stage optical train photon cascade (all referred to telescope geometric aperture)
    const stageTOA = photonFluxTOAPerCm2 * angularFactor * geometricAreaCm2;
    const stageGround = stageTOA * atmTrans;
    const stageAperture = stageGround * obstructionThroughput;
    const stageOptics = stageAperture * optTrans;
    const stageDetector = stageOptics * qeVal;
    const stageExtracted = stageDetector * encircledEnergy;

    const sourceElectronsPerSec = stageDetector;
    const extractedSourceRate = stageExtracted;

    // 6. Sky background rates (same system throughput convention as Python core)
    const skyFluxDensity = band.f0_erg_s_cm2_ang * Math.pow(10.0, -0.4 * skyMagPerArcsec2);
    const skyFlux = skyFluxDensity * band.delta_lambda_angstrom;
    const skyPhotonsPerCm2Sec = skyFlux / ePhotonErg;
    const skyElectronsPerSecPerArcsec2 = skyPhotonsPerCm2Sec * atmTrans * collectingAreaCm2 * optTrans * qeVal;
    const skyElectronsPerSecPerPixel = skyElectronsPerSecPerArcsec2 * pixelAreaArcsec2;
    const skyElectronsPerSecInAperture = skyElectronsPerSecPerPixel * nPixExtraction;

    // 7. Integration totals
    const expSec = Math.max(0.0, exposureS);
    const nExp = Math.max(1, Math.round(nExposures));
    const tTotal = expSec * nExp;

    const S = extractedSourceRate * tTotal;
    const B = skyElectronsPerSecInAperture * tTotal;
    const D = Math.max(0.0, darkCurrentEPerSecPix) * nPixExtraction * tTotal;
    const RN2 = (readNoiseE * readNoiseE) * nPixExtraction * nExp;

    // 8. Variances & CCD SNR equation
    const varSource = S;
    const varSky = B;
    const varDark = D;
    const varRead = RN2;
    const totalVariance = varSource + varSky + varDark + varRead;
    const totalNoise = Math.sqrt(totalVariance);
    const snr = totalVariance > 0 ? (S / totalNoise) : 0.0;

    // 9. Peak pixel saturation check (per subexposure)
    let peakSourceRatePerPix = 0.0;
    if (sourceType === 'point') {
      const sigma = seeingFwhmArcsec / FWHM_TO_SIGMA;
      const peakFraction = sigma > 0 ? Math.min(1.0, pixelAreaArcsec2 / (2.0 * Math.PI * sigma * sigma)) : 1.0;
      peakSourceRatePerPix = sourceElectronsPerSec * peakFraction;
    } else {
      const extRatePerArcsec2 = apertureAreaArcsec2 > 0 ? (stageDetector / apertureAreaArcsec2) : 0.0;
      peakSourceRatePerPix = extRatePerArcsec2 * pixelAreaArcsec2;
    }
    const peakRatePerPix = peakSourceRatePerPix + skyElectronsPerSecPerPixel + Math.max(0.0, darkCurrentEPerSecPix);
    const peakPixelElectrons = peakRatePerPix * expSec;
    const saturationFraction = fullWellE > 0 ? (peakPixelElectrons / fullWellE) : 0.0;
    const isSaturated = fullWellE > 0 && peakPixelElectrons > fullWellE;

    // 10. Dominant noise regime
    let dominantNoise = 'sky_background';
    const maxVar = Math.max(varSource, varSky, varDark, varRead);
    if (totalVariance <= 0) dominantNoise = 'none';
    else if (maxVar === varSource) dominantNoise = 'source_shot';
    else if (maxVar === varSky) dominantNoise = 'sky_background';
    else if (maxVar === varRead) dominantNoise = 'read_noise';
    else dominantNoise = 'dark_current';

    // 11. Auditable cascade ledger
    const baseRate = stageTOA > 0 ? stageTOA : 1.0;
    const cascade = [
      {
        id: 'toa',
        name: 'Tope de atmósfera (área geométrica)',
        unit: 'fot/s',
        rate: stageTOA,
        stageFactor: 1.0,
        cumulativeFactor: stageTOA > 0 ? 1.0 : 0.0
      },
      {
        id: 'atmosphere',
        name: airmass <= 0 ? 'Sin atmósfera (espacio)' : `Tras atmósfera (X = ${airmass.toFixed(2)}, k = ${band.ext_coeff.toFixed(2)})`,
        unit: 'fot/s',
        rate: stageGround,
        stageFactor: atmTrans,
        cumulativeFactor: stageGround / baseRate
      },
      {
        id: 'obstruction',
        name: 'Tras obstrucción central',
        unit: 'fot/s',
        rate: stageAperture,
        stageFactor: obstructionThroughput,
        cumulativeFactor: stageAperture / baseRate
      },
      {
        id: 'optics',
        name: 'Tras tren óptico y filtro',
        unit: 'fot/s',
        rate: stageOptics,
        stageFactor: optTrans,
        cumulativeFactor: stageOptics / baseRate
      },
      {
        id: 'detector',
        name: 'Fotoelectrones generados (QE)',
        unit: 'e-/s',
        rate: stageDetector,
        stageFactor: qeVal,
        cumulativeFactor: stageDetector / baseRate
      },
      {
        id: 'extraction',
        name: sourceType === 'point'
          ? `Señal extraída (EE, r = ${apertureRadiusArcsec.toFixed(2)}")`
          : `Señal extraída (apertura r = ${apertureRadiusArcsec.toFixed(2)}")`,
        unit: 'e-/s',
        rate: stageExtracted,
        stageFactor: encircledEnergy,
        cumulativeFactor: stageExtracted / baseRate
      }
    ];

    // Identify bottleneck stage (strictly excluding TOA)
    const lossStages = cascade.slice(1);
    let bottleneck = lossStages[0];
    for (const st of lossStages) {
      if (st.stageFactor < bottleneck.stageFactor) {
        bottleneck = st;
      }
    }

    return {
      band,
      magnitude,
      surfaceBrightness,
      sourceType,
      geometricAreaCm2,
      collectingAreaCm2,
      obstructionThroughput,
      photonRateTOAPerM2,
      pixelScale,
      pixelAreaArcsec2,
      apertureRadiusArcsec,
      encircledEnergy,
      nPixExtraction,
      apertureAreaArcsec2,
      atmTrans,
      opticalThroughput: optTrans,
      qe: qeVal,
      sourceElectronsPerSec,
      extractedSourceRate,
      skyElectronsPerSecPerArcsec2,
      skyElectronsPerSecPerPixel,
      skyElectronsPerSecInAperture,
      exposureS: expSec,
      nExposures: nExp,
      tTotal,
      S,
      B,
      D,
      RN2,
      varSource,
      varSky,
      varDark,
      varRead,
      totalVariance,
      totalNoise,
      snr,
      peakRatePerPix,
      peakPixelElectrons,
      fullWellE,
      saturationFraction,
      isSaturated,
      dominantNoise,
      cascade,
      bottleneck,
      totalThroughput: stageTOA > 0 ? (stageExtracted / stageTOA) : 0.0
    };
  }

  /**
   * Inverse Solver 1: Total exposure time required for target SNR
   * keeping the configured number of exposures (nExposures).
   */
  function solveExposure(params, targetSNR) {
    if (targetSNR <= 0) return 0.0;
    const nExp = Math.max(1, Math.round(params.nExposures || 1));
    const unit = calculatePhotonBudget({ ...params, exposureS: 1.0, nExposures: 1 });
    const sRate = unit.extractedSourceRate;
    const bRate = unit.skyElectronsPerSecInAperture;
    const dRate = Math.max(0.0, params.darkCurrentEPerSecPix || 0) * unit.nPixExtraction;
    const rnVar = (params.readNoiseE * params.readNoiseE) * unit.nPixExtraction * nExp;

    if (sRate <= 0) return Infinity;

    const snr2 = targetSNR * targetSNR;
    const A = sRate * sRate;
    const B = snr2 * (sRate + bRate + dRate);
    const C = snr2 * rnVar;

    const discr = B * B + 4.0 * A * C;
    if (discr < 0) return Infinity;

    const tTotal = (B + Math.sqrt(discr)) / (2.0 * A);
    return Math.max(0.001, tTotal);
  }

  /**
   * Inverse Solver 2: Limiting magnitude (or surface brightness if extended)
   * for target SNR at current exposure strategy.
   */
  function solveLimitingMagnitude(params, targetSNR) {
    if (targetSNR <= 0) return Infinity;
    let lowMag = 0.0;
    let highMag = 35.0;
    const field = params.sourceType === 'extended' ? 'surfaceBrightness' : 'magnitude';

    const brightTest = calculatePhotonBudget({ ...params, [field]: lowMag });
    if (brightTest.snr < targetSNR) return NaN;

    for (let iter = 0; iter < 50; iter++) {
      const midMag = 0.5 * (lowMag + highMag);
      const res = calculatePhotonBudget({ ...params, [field]: midMag });
      if (res.snr > targetSNR) {
        lowMag = midMag;
      } else {
        highMag = midMag;
      }
    }
    return 0.5 * (lowMag + highMag);
  }

  /**
   * Inverse Solver 3: Maximum subexposure before hitting target full-well fraction.
   */
  function solveMaxSubexposure(params, saturationFraction = 0.8) {
    const res = calculatePhotonBudget(params);
    if (res.peakRatePerPix <= 0 || res.fullWellE <= 0) return Infinity;
    return (Math.max(0.05, Math.min(1.0, saturationFraction)) * res.fullWellE) / res.peakRatePerPix;
  }

  /**
   * Inverse Solver 4: Minimum subexposure for sky-background variance per pixel
   * to exceed read-noise variance by the declared ratio (B_pix = ratio * RN^2).
   */
  function solveMinSkyLimitedSubexposure(params, skyToReadVarRatio = 10.0) {
    const res = calculatePhotonBudget(params);
    const rn2 = params.readNoiseE * params.readNoiseE;
    if (rn2 <= 0) return 0.0;
    if (res.skyElectronsPerSecPerPixel <= 0) return Infinity;
    return (Math.max(0.1, skyToReadVarRatio) * rn2) / res.skyElectronsPerSecPerPixel;
  }

  return {
    BANDS,
    getGeometricAreaCm2,
    getCollectingAreaCm2,
    getPixelScaleArcsec,
    getAtmosphericTransmission,
    gaussianEncircledEnergy,
    calculatePhotonBudget,
    solveExposure,
    solveLimitingMagnitude,
    solveMaxSubexposure,
    solveMinSkyLimitedSubexposure
  };
})();
