import astropy.units as u
from astropy.constants import c, h

# Centralize constants so we don't hardcode h and c everywhere
SPEED_OF_LIGHT = c
PLANCK_CONSTANT = h

# Helpful equivalencies
SPECTRAL_EQUIVALENCIES = u.spectral()
PHOTON_EQUIVALENCIES = u.spectral() + u.spectral_density(1 * u.AA)  # Will need wavelength Context for flux
