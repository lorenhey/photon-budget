import pytest
import numpy as np
from photon_budget.core.psf import gaussian_encircled_energy
from photon_budget.core.physics import (
    PLANCK_CONSTANT,
    SPEED_OF_LIGHT,
    SPECTRAL_EQUIVALENCIES
)

def test_physical_constants():
    assert np.isclose(SPEED_OF_LIGHT.value, 299792458.0)
    assert np.isclose(PLANCK_CONSTANT.value, 6.62607015e-34)
    assert SPECTRAL_EQUIVALENCIES is not None

def test_gaussian_encircled_energy():
    fwhm = 2.0
    # At radius 0, EE is 0
    assert np.isclose(gaussian_encircled_energy(0.0, fwhm), 0.0)
    
    # At large radius, EE approaches 1.0
    assert np.isclose(gaussian_encircled_energy(20.0, fwhm), 1.0, atol=1e-4)
    
    # At r = sigma, 1 - exp(-0.5) ~ 0.39347
    sigma = fwhm / 2.354820045
    assert np.isclose(gaussian_encircled_energy(sigma, fwhm), 1.0 - np.exp(-0.5), atol=1e-3)
