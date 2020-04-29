/**
 * photon-budget — Reference Catalogs & Instrument Presets
 */

const PhotonCatalog = (() => {
  const TELESCOPES = [
    {
      id: 'robotic_05',
      name: 'Sondeo robótico 0.50 m f/8 RC',
      location: 'Sitio terrestre genérico',
      diameterM: 0.50,
      focalLengthMm: 4000.0,
      obstructionM: 0.15,
      opticalThroughput: 0.85,
      pixelSizeUm: 3.76,
      readNoiseE: 1.5,
      darkCurrentEPerSecPix: 0.001,
      fullWellE: 50000,
      qe: 0.85,
      defaultAirmass: 1.2,
      description: 'Ritchey-Chrétien de 0.50 m con sensor CMOS retroiluminado para seguimiento de transitorios y fotometría de campo.'
    },
    {
      id: 'casleo_215',
      name: 'CASLEO — Jorge Sahade (2.15 m)',
      location: 'El Leoncito, San Juan (2552 m)',
      diameterM: 2.15,
      focalLengthMm: 18275.0,
      obstructionM: 0.70,
      opticalThroughput: 0.80,
      pixelSizeUm: 13.5,
      readNoiseE: 4.8,
      darkCurrentEPerSecPix: 0.003,
      fullWellE: 100000,
      qe: 0.88,
      defaultAirmass: 1.2,
      description: 'Reflector de 2.15 m del Complejo Astronómico El Leoncito, San Juan, Argentina.'
    },
    {
      id: 'eaba_154',
      name: 'EABA — Bosque Alegre (1.54 m)',
      location: 'Sierras Chicas, Córdoba',
      diameterM: 1.54,
      focalLengthMm: 7460.0,
      obstructionM: 0.45,
      opticalThroughput: 0.78,
      pixelSizeUm: 9.0,
      readNoiseE: 6.5,
      darkCurrentEPerSecPix: 0.010,
      fullWellE: 75000,
      qe: 0.80,
      defaultAirmass: 1.2,
      description: 'Reflector de 1.54 m de la Estación Astrofísica de Bosque Alegre (UNC).'
    },
    {
      id: 'vlt_82',
      name: 'VLT — Unit Telescope (8.20 m)',
      location: 'Cerro Paranal, Chile',
      diameterM: 8.20,
      focalLengthMm: 44100.0,
      obstructionM: 1.10,
      opticalThroughput: 0.88,
      pixelSizeUm: 15.0,
      readNoiseE: 3.8,
      darkCurrentEPerSecPix: 0.001,
      fullWellE: 120000,
      qe: 0.92,
      defaultAirmass: 1.15,
      description: 'Telescopio unitario de 8.20 m del Observatorio Paranal (ESO).'
    },
    {
      id: 'hst_24',
      name: 'HST — Hubble Space Telescope (2.40 m)',
      location: 'Órbita baja terrestre',
      diameterM: 2.40,
      focalLengthMm: 57600.0,
      obstructionM: 0.79,
      opticalThroughput: 0.75,
      pixelSizeUm: 15.0,
      readNoiseE: 3.1,
      darkCurrentEPerSecPix: 0.0005,
      fullWellE: 80000,
      qe: 0.90,
      defaultAirmass: 0.0,
      description: 'Observatorio espacial sin extinción atmosférica (masa de aire X = 0 en este modelo).'
    },
    {
      id: 'amateur_250',
      name: 'Reflector 0.25 m f/4 + sCMOS',
      location: 'Equipo portátil',
      diameterM: 0.25,
      focalLengthMm: 1000.0,
      obstructionM: 0.07,
      opticalThroughput: 0.88,
      pixelSizeUm: 3.76,
      readNoiseE: 1.2,
      darkCurrentEPerSecPix: 0.0008,
      fullWellE: 51000,
      qe: 0.82,
      defaultAirmass: 1.3,
      description: 'Newtoniano rápido de 250 mm con sensor CMOS refrigerado de bajo ruido de lectura.'
    }
  ];

  const SOURCES = [
    {
      id: 'supernova_18',
      name: 'Supernova extragaláctica (18.0 mag, puntual)',
      type: 'point',
      mag: 18.0,
      description: 'Fuente puntual típica para seguimiento fotométrico de curva de luz.'
    },
    {
      id: 'quasar_215',
      name: 'Cuásar tenue (21.5 mag, puntual)',
      type: 'point',
      mag: 21.5,
      description: 'Fuente puntual débil dominada por ruido de fondo de cielo.'
    },
    {
      id: 'asteroid_195',
      name: 'Asteroide del cinturón principal (19.5 mag, puntual)',
      type: 'point',
      mag: 19.5,
      description: 'Objeto de brillo intermedio para astrometría y fotometría de rotación.'
    },
    {
      id: 'exoplanet_host_112',
      name: 'Estrella brillante de tránsito (11.2 mag, puntual)',
      type: 'point',
      mag: 11.2,
      description: 'Estrella brillante en régimen dominado por ruido de disparo y riesgo de saturación.'
    },
    {
      id: 'galaxy_diffuse_22',
      name: 'Región galáctica difusa (22.0 mag/arcsec², extendida)',
      type: 'extended',
      mag: 22.0,
      description: 'Fuente extendida uniforme parametrizada por brillo superficial.'
    }
  ];

  const SKY_SITES = [
    {
      id: 'sky_leoncito',
      name: 'Sitio oscuro de altura (21.8 mag/arcsec², seeing 1.2")',
      magPerArcsec2: 21.8,
      seeingArcsec: 1.2
    },
    {
      id: 'sky_rural',
      name: 'Cielo rural (21.2 mag/arcsec², seeing 1.8")',
      magPerArcsec2: 21.2,
      seeingArcsec: 1.8
    },
    {
      id: 'sky_suburban',
      name: 'Cielo periurbano (19.5 mag/arcsec², seeing 2.5")',
      magPerArcsec2: 19.5,
      seeingArcsec: 2.5
    },
    {
      id: 'sky_moon',
      name: 'Noche con luna llena (18.0 mag/arcsec², seeing 2.2")',
      magPerArcsec2: 18.0,
      seeingArcsec: 2.2
    },
    {
      id: 'sky_urban',
      name: 'Cielo urbano (17.5 mag/arcsec², seeing 3.2")',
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
