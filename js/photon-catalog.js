/**
 * PhotonBudget - Astronomical Catalogs & Instrument Presets
 */

const PhotonCatalog = (() => {
  const TELESCOPES = [
    {
      id: 'robotic_05',
      name: 'Telescopio Robótico de Sondeo (0.50m f/8 RC)',
      diameterM: 0.50,
      focalLengthMm: 4000.0,
      obstructionM: 0.15,
      opticalThroughput: 0.85,
      pixelSizeUm: 3.76,
      readNoiseE: 1.5,
      darkCurrentEPerSecPix: 0.001,
      fullWellE: 50000,
      qe: 0.85,
      description: 'Ritchey-Chrétien de 50 cm para búsqueda automática de supernovas, NEOs y tránsitos exoplanetarios.'
    },
    {
      id: 'casleo_215',
      name: 'CASLEO — Telescopio Jorge Sahade (2.15m)',
      diameterM: 2.15,
      focalLengthMm: 18275.0,
      obstructionM: 0.70,
      opticalThroughput: 0.80,
      pixelSizeUm: 13.5,
      readNoiseE: 4.8,
      darkCurrentEPerSecPix: 0.003,
      fullWellE: 100000,
      qe: 0.88,
      description: 'Telescopio mayor de Argentina en el Complejo Astronómico El Leoncito, San Juan (2552 msnm).'
    },
    {
      id: 'eaba_154',
      name: 'EABA — Telescopio Bosque Alegre (1.54m)',
      diameterM: 1.54,
      focalLengthMm: 7460.0,
      obstructionM: 0.45,
      opticalThroughput: 0.78,
      pixelSizeUm: 9.0,
      readNoiseE: 6.5,
      darkCurrentEPerSecPix: 0.010,
      fullWellE: 75000,
      qe: 0.80,
      description: 'Histórico reflector de la Universidad Nacional de Córdoba en las Sierras Chicas.'
    },
    {
      id: 'vlt_82',
      name: 'VLT — Very Large Telescope UT (8.20m)',
      diameterM: 8.20,
      focalLengthMm: 44100.0,
      obstructionM: 1.10,
      opticalThroughput: 0.88,
      pixelSizeUm: 15.0,
      readNoiseE: 3.8,
      darkCurrentEPerSecPix: 0.001,
      fullWellE: 120000,
      qe: 0.92,
      description: 'Unidad de 8.2 metros en el Observatorio Paranal de la ESO, Desierto de Atacama.'
    },
    {
      id: 'hst_24',
      name: 'Hubble Space Telescope (HST 2.40m / WFC3)',
      diameterM: 2.40,
      focalLengthMm: 57600.0,
      obstructionM: 0.79,
      opticalThroughput: 0.75,
      pixelSizeUm: 15.0,
      readNoiseE: 3.1,
      darkCurrentEPerSecPix: 0.0005,
      fullWellE: 80000,
      qe: 0.90,
      description: 'Observatorio espacial en órbita baja terrestre sin extinción atmosférica ni fondo de dispersión Rayleigh.'
    },
    {
      id: 'amateur_250',
      name: 'Setup Astrofotográfico Avanzado (0.25m f/4 + IMX571)',
      diameterM: 0.25,
      focalLengthMm: 1000.0,
      obstructionM: 0.07,
      opticalThroughput: 0.88,
      pixelSizeUm: 3.76,
      readNoiseE: 1.2,
      darkCurrentEPerSecPix: 0.0008,
      fullWellE: 51000,
      qe: 0.82,
      description: 'Reflector Newtoniano rápido con sensor sCMOS retroiluminado refrigerado a -10°C.'
    }
  ];

  const SOURCES = [
    {
      id: 'supernova_18',
      name: 'Supernova extragaláctica (V = 18.0 mag)',
      type: 'point',
      mag: 18.0,
      description: 'Supernova tipo Ia en galaxia intermedia, objetivo típico para curvas de luz fotométricas.'
    },
    {
      id: 'quasar_215',
      name: 'Cuásar tenue de alto redshift (V = 21.5 mag)',
      type: 'point',
      mag: 21.5,
      description: 'Núcleo activo de galaxia distante, desafío de alta integración y sustracción de cielo.'
    },
    {
      id: 'asteroid_195',
      name: 'Asteroide del cinturón principal (V = 19.5 mag)',
      type: 'point',
      mag: 19.5,
      description: 'Cuerpo menor del sistema solar con movimiento propio apreciable.'
    },
    {
      id: 'exoplanet_host_112',
      name: 'Estrella anfitriona de exoplaneta (V = 11.2 mag)',
      type: 'point',
      mag: 11.2,
      description: 'Estrella brillante para fotometría de tránsito de altísima precisión (SNR > 500).'
    },
    {
      id: 'galaxy_diffuse_22',
      name: 'Galaxia elíptica difusa (μ = 22.0 mag/arcsec²)',
      type: 'extended',
      mag: 22.0,
      description: 'Emisión extendida de brillo superficial tenue.'
    }
  ];

  const SKY_SITES = [
    {
      id: 'sky_leoncito',
      name: 'Reserva Oscura (El Leoncito / Atacama — 21.8 mag/arcsec²)',
      magPerArcsec2: 21.8,
      seeingArcsec: 1.2
    },
    {
      id: 'sky_rural',
      name: 'Cielo Rural Limpio (21.2 mag/arcsec²)',
      magPerArcsec2: 21.2,
      seeingArcsec: 1.8
    },
    {
      id: 'sky_suburban',
      name: 'Cielo Periurbano / Suburbano (19.5 mag/arcsec²)',
      magPerArcsec2: 19.5,
      seeingArcsec: 2.5
    },
    {
      id: 'sky_moon',
      name: 'Noche con Luna Llena (18.0 mag/arcsec²)',
      magPerArcsec2: 18.0,
      seeingArcsec: 2.2
    },
    {
      id: 'sky_urban',
      name: 'Cielo Urbano con Polución Lumínica (17.5 mag/arcsec²)',
      magPerArcsec2: 17.5,
      seeingArcsec: 3.2
    }
  ];

  return {
    TELESCOPES,
    SOURCES,
    SKY_SITES
  };
})();
