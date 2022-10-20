/**
 * PhotonBudget - Optical & Astronomical Photon Engine
 * End-to-end photon accounting ledger, atmospheric transmission,
 * CCD signal-to-noise ratio (SNR) equation, and inverse solvers.
 */

const PhotonEngine = (() => {
  // Physical Constants (CGS)
  const H_PLANCK_ERG_S = 6.62607015e-27;
  const C_LIGHT_CM_S = 2.99792458e10;
  const ARCSEC_PER_RAD = 206264.806247;

  // Standard Photometric Bands
  const BANDS = {
    johnson_u: { name: 'Johnson U', lambda0_angstrom: 3650, delta_lambda_angstrom: 680, f0_erg_s_cm2_ang: 4.18e-9, ext_coeff: 0.50 },
    johnson_b: { name: 'Johnson B', lambda0_angstrom: 4400, delta_lambda_angstrom: 980, f0_erg_s_cm2_ang: 6.32e-9, ext_coeff: 0.25 },
    johnson_v: { name: 'Johnson V', lambda0_angstrom: 5500, delta_lambda_angstrom: 880, f0_erg_s_cm2_ang: 3.63e-9, ext_coeff: 0.15 },
    cousins_r: { name: 'Cousins R', lambda0_angstrom: 6500, delta_lambda_angstrom: 1380, f0_erg_s_cm2_ang: 2.18e-9, ext_coeff: 0.10 },
    cousins_i: { name: 'Cousins I', lambda0_angstrom: 8000, delta_lambda_angstrom: 1490, f0_erg_s_cm2_ang: 1.13e-9, ext_coeff: 0.07 },
    sdss_u:    { name: 'SDSS u\'',  lambda0_angstrom: 3551, delta_lambda_angstrom: 570, f0_erg_s_cm2_ang: 4.88e-9, ext_coeff: 0.52 },
    sdss_g:    { name: 'SDSS g\'',  lambda0_angstrom: 4686, delta_lambda_angstrom: 1270, f0_erg_s_cm2_ang: 5.46e-9, ext_coeff: 0.20 },
    sdss_r:    { name: 'SDSS r\'',  lambda0_angstrom: 6165, delta_lambda_angstrom: 1150, f0_erg_s_cm2_ang: 2.47e-9, ext_coeff: 0.11 },
    sdss_i:    { name: 'SDSS i\'',  lambda0_angstrom: 7481, delta_lambda_angstrom: 1240, f0_erg_s_cm2_ang: 1.39e-9, ext_coeff: 0.08 },
    sdss_z:    { name: 'SDSS z\'',  lambda0_angstrom: 8931, delta_lambda_angstrom: 990, f0_erg_s_cm2_ang: 8.42e-10, ext_coeff: 0.05 }
  };

  /**
   * Calculate effective collecting area of telescope (cm^2).
   */
  function getCollectingAreaCm2(diameterM, obstructionM = 0.0) {
    const dCm = diameterM * 100.0;
    const obsCm = obstructionM * 100.0;
    const area = (Math.PI / 4.0) * (dCm * dCm - obsCm * obsCm);
    return Math.max(0.0, area);
  }

  /**
   * Plate scale (arcsec / pixel).
   */
  function getPixelScaleArcsec(pixelSizeUm, focalLengthMm, binning = 1) {
    return (206.265 * pixelSizeUm * binning) / focalLengthMm;
  }

  /**
   * Atmospheric transmission.
   */
  function getAtmosphericTransmission(airmass, extCoeff) {
    // T = 10^(-0.4 * k * X)
    return Math.pow(10.0, -0.4 * extCoeff * airmass);
  }

  /**
   * Encircled energy fraction in a Gaussian PSF:
   * EE(r) = 1 - exp(- r^2 / (2 * sigma^2)), where sigma = FWHM / 2.35482.
   */
  function gaussianEncircledEnergy(radiusArcsec, fwhmArcsec) {
    if (fwhmArcsec <= 0 || radiusArcsec <= 0) return 1.0;
    const sigma = fwhmArcsec / 2.354820045;
    return 1.0 - Math.exp(-(radiusArcsec * radiusArcsec) / (2.0 * sigma * sigma));
  }

  /**
   * Full Photon Accounting Ledger & SNR Computation.
   */
  function calculatePhotonBudget(params) {
    const {
      // Source
      magnitude = 18.0,
      bandKey = 'johnson_v',
      sourceType = 'point', // 'point' or 'extended'
      surfaceBrightness = 21.0,

      // Atmosphere & Site
      airmass = 1.2,
      seeingFwhmArcsec = 2.0,
      customAtmTransmission = null,

      // Telescope
      diameterM = 0.5,
      focalLengthMm = 4000.0,
      obstructionM = 0.15,
      opticalThroughput = 0.85, // mirrors + lenses + filter

      // Detector
      pixelSizeUm = 3.76,
      binning = 1,
      qe = 0.80,
      readNoiseE = 1.5,
      darkCurrentEPerSecPix = 0.001,
      fullWellE = 50000,

      // Sky Background
      skyMagPerArcsec2 = 21.0,

      // Observation
      exposureS = 300.0,
      nExposures = 10,
      apertureFwhmMultiplier = 1.35
    } = params;

    const band = BANDS[bandKey] || BANDS.johnson_v;

    // 1. Photon energy at band center (erg)
    const lambdaCm = band.lambda0_angstrom * 1e-8;
    const ePhotonErg = (H_PLANCK_ERG_S * C_LIGHT_CM_S) / lambdaCm;

    // 2. Incident Flux at Top of Atmosphere (TOA)
    const fluxDensityTOA = band.f0_erg_s_cm2_ang * Math.pow(10.0, -0.4 * magnitude);
    const totalFluxTOA = fluxDensityTOA * band.delta_lambda_angstrom; // erg / s / cm^2
    const photonRateTOAPerCm2 = totalFluxTOA / ePhotonErg; // photons / s / cm^2

    // 3. Atmospheric Extinction
    const atmTrans = customAtmTransmission !== null ? customAtmTransmission : getAtmosphericTransmission(airmass, band.ext_coeff);
    const photonRateGroundPerCm2 = photonRateTOAPerCm2 * atmTrans;

    // 4. Telescope Collection
    const collectingAreaCm2 = getCollectingAreaCm2(diameterM, obstructionM);
    const collectedPhotonsPerSec = photonRateGroundPerCm2 * collectingAreaCm2;

    // 5. Optical Train & Filter
    const photonsHittingDetectorPerSec = collectedPhotonsPerSec * opticalThroughput;

    // 6. Detector Electron Generation
    const sourceElectronsPerSec = photonsHittingDetectorPerSec * qe;

    // 7. Spatial Scales & Extraction Aperture
    const pixelScale = getPixelScaleArcsec(pixelSizeUm, focalLengthMm, binning);
    const pixelAreaArcsec2 = pixelScale * pixelScale;

    let apertureRadiusArcsec = 0;
    let encircledEnergy = 1.0;
    let nPixExtraction = 1.0;
    let apertureAreaArcsec2 = pixelAreaArcsec2;

    if (sourceType === 'point') {
      const sigma = seeingFwhmArcsec / 2.354820045;
      apertureRadiusArcsec = apertureFwhmMultiplier * seeingFwhmArcsec;
      encircledEnergy = gaussianEncircledEnergy(apertureRadiusArcsec, seeingFwhmArcsec);
      apertureAreaArcsec2 = Math.PI * apertureRadiusArcsec * apertureRadiusArcsec;
      nPixExtraction = Math.max(1.0, apertureAreaArcsec2 / pixelAreaArcsec2);
    } else {
      apertureRadiusArcsec = apertureFwhmMultiplier * seeingFwhmArcsec;
      apertureAreaArcsec2 = Math.PI * apertureRadiusArcsec * apertureRadiusArcsec;
      nPixExtraction = Math.max(1.0, apertureAreaArcsec2 / pixelAreaArcsec2);
    }

    // 8. Sky Background Photons & Electrons
    const skyFluxDensity = band.f0_erg_s_cm2_ang * Math.pow(10.0, -0.4 * skyMagPerArcsec2);
    const skyFlux = skyFluxDensity * band.delta_lambda_angstrom;
    const skyPhotonsPerCm2Sec = skyFlux / ePhotonErg;
    const skyElectronsPerSecPerArcsec2 = skyPhotonsPerCm2Sec * atmTrans * collectingAreaCm2 * opticalThroughput * qe;
    const skyElectronsPerSecPerPixel = skyElectronsPerSecPerArcsec2 * pixelAreaArcsec2;
    const skyElectronsPerSecInAperture = skyElectronsPerSecPerPixel * nPixExtraction;

    // 9. Integration Times
    const tTotal = exposureS * nExposures;

    // 10. Extracted Signal (S) and Background/Dark Counts (Electrons)
    let S = 0;
    if (sourceType === 'point') {
      S = sourceElectronsPerSec * encircledEnergy * tTotal;
    } else {
      // Extended source
      const extFluxDensity = band.f0_erg_s_cm2_ang * Math.pow(10.0, -0.4 * surfaceBrightness);
      const extPhotonsPerCm2Sec = (extFluxDensity * band.delta_lambda_angstrom) / ePhotonErg;
      const extEPerSecArcsec2 = extPhotonsPerCm2Sec * atmTrans * collectingAreaCm2 * opticalThroughput * qe;
      S = extEPerSecArcsec2 * apertureAreaArcsec2 * tTotal;
    }

    const B = skyElectronsPerSecInAperture * tTotal;
    const D = darkCurrentEPerSecPix * nPixExtraction * tTotal;
    const RN2 = (readNoiseE * readNoiseE) * nPixExtraction * nExposures;

    // 11. Variances & SNR (CCD Equation)
    const varSource = S;
    const varSky = B;
    const varDark = D;
    const varRead = RN2;
    const totalVariance = varSource + varSky + varDark + varRead;

    const snr = totalVariance > 0 ? (S / Math.sqrt(totalVariance)) : 0.0;

    // 12. Saturation & Peak Pixel Check
    const sigma = seeingFwhmArcsec / 2.354820045;
    const peakFraction = Math.min(1.0, pixelAreaArcsec2 / (2.0 * Math.PI * sigma * sigma));
    const peakSourceEPerSub = sourceElectronsPerSec * peakFraction * exposureS;
    const peakSkyEPerSub = skyElectronsPerSecPerPixel * exposureS;
    const peakDarkEPerSub = darkCurrentEPerSecPix * exposureS;
    const peakPixelElectrons = peakSourceEPerSub + peakSkyEPerSub + peakDarkEPerSub;
    const isSaturated = peakPixelElectrons > fullWellE;

    // 13. Regime Diagnosis
    let dominantNoise = 'sky';
    const maxVar = Math.max(varSource, varSky, varDark, varRead);
    if (maxVar === varSource) dominantNoise = 'source_shot';
    else if (maxVar === varSky) dominantNoise = 'sky_background';
    else if (maxVar === varRead) dominantNoise = 'read_noise';
    else dominantNoise = 'dark_current';

    // 14. Photon Losses Cascade Stages
    const cascade = [
      { name: 'Top of Atmosphere (1 m²)', photons: photonRateTOAPerCm2 * 10000.0, percent: 100.0 },
      { name: 'Nivel del Suelo (1 m²)', photons: photonRateGroundPerCm2 * 10000.0, percent: atmTrans * 100.0 },
      { name: 'Apertura del Telescopio', photons: collectedPhotonsPerSec, percent: (collectedPhotonsPerSec / (photonRateTOAPerCm2 * collectingAreaCm2 || 1)) * 100.0 },
      { name: 'Tras el Tren Óptico', photons: photonsHittingDetectorPerSec, percent: (photonsHittingDetectorPerSec / (photonRateTOAPerCm2 * collectingAreaCm2 || 1)) * 100.0 },
      { name: 'Electrones Detectados (QE)', photons: sourceElectronsPerSec, percent: (sourceElectronsPerSec / (photonRateTOAPerCm2 * collectingAreaCm2 || 1)) * 100.0 }
    ];

    return {
      band,
      magnitude,
      sourceType,
      collectingAreaCm2,
      pixelScale,
      pixelAreaArcsec2,
      apertureRadiusArcsec,
      encircledEnergy,
      nPixExtraction,
      apertureAreaArcsec2,
      atmTrans,
      opticalThroughput,
      sourceElectronsPerSec,
      skyElectronsPerSecPerPixel,
      skyElectronsPerSecInAperture,
      exposureS,
      nExposures,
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
      snr,
      peakPixelElectrons,
      fullWellE,
      isSaturated,
      dominantNoise,
      cascade
    };
  }

  /**
   * Inverse Solver: Calculate exposure time required to reach target SNR.
   */
  function solveExposure(params, targetSNR) {
    if (targetSNR <= 0) return 0;
    // S = sRate * t
    // Total Variance = (sRate + bRate + dRate) * t + rnRate
    // SNR^2 = (sRate^2 * t^2) / ( (sRate + bRate + dRate)*t + rnRate )
    // Let a = sRate^2, b = SNR^2 * (sRate + bRate + dRate), c = SNR^2 * rnRate
    // a * t^2 - b * t - c = 0
    const test = calculatePhotonBudget({ ...params, exposureS: 1.0, nExposures: 1 });
    const sRate = test.sourceElectronsPerSec * test.encircledEnergy;
    const bRate = test.skyElectronsPerSecInAperture;
    const dRate = params.darkCurrentEPerSecPix * test.nPixExtraction;
    const rnVar = (params.readNoiseE * params.readNoiseE) * test.nPixExtraction * (params.nExposures || 1);

    if (sRate <= 0) return Infinity;

    const A = sRate * sRate;
    const B = targetSNR * targetSNR * (sRate + bRate + dRate);
    const C = targetSNR * targetSNR * rnVar;

    const discr = B * B + 4.0 * A * C;
    if (discr < 0) return Infinity;

    const tTotal = (B + Math.sqrt(discr)) / (2.0 * A);
    return Math.max(0.01, tTotal);
  }

  /**
   * Inverse Solver: Calculate limiting magnitude for a given SNR and exposure.
   */
  function solveLimitingMagnitude(params, targetSNR) {
    let lowMag = 5.0;   // Very bright
    let highMag = 32.0; // Very faint

    for (let iter = 0; iter < 45; iter++) {
      const midMag = (lowMag + highMag) / 2.0;
      const res = calculatePhotonBudget({ ...params, magnitude: midMag });
      if (res.snr > targetSNR) {
        lowMag = midMag; // Can go fainter
      } else {
        highMag = midMag;
      }
    }
    return (lowMag + highMag) / 2.0;
  }

  return {
    BANDS,
    getCollectingAreaCm2,
    getPixelScaleArcsec,
    getAtmosphericTransmission,
    gaussianEncircledEnergy,
    calculatePhotonBudget,
    solveExposure,
    solveLimitingMagnitude
  };
})();
