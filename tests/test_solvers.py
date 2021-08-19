import pytest
import numpy as np

from photon_budget.models.config import PhotonBudgetConfig
from photon_budget.models.source import PointSource, PhotometryDefinition
from photon_budget.models.hardware import Telescope, Detector, ComponentCurve
from photon_budget.models.environment import Site, Atmosphere, SkyBackground, Observation
from photon_budget.core.calculator import Calculator
from photon_budget.core.solvers import solve_for_exposure, solve_for_limiting_magnitude

@pytest.fixture
def base_config():
    return PhotonBudgetConfig(
        source=PointSource(
            photometry=PhotometryDefinition(
                system="AB",
                magnitude=15.0,
                band="johnson_v"
            )
        ),
        telescope=Telescope(diameter_m=1.0, focal_length_mm=10000.0),
        detector=Detector(
            pixel_size_um=10.0,
            read_noise_e=5.0,
            dark_current_e_per_s_per_pix=0.1,
            qe=ComponentCurve(value=0.8)
        ),
        site=Site(
            atmosphere=Atmosphere(transmission=ComponentCurve(value=1.0)),
            sky=SkyBackground(
                surface_brightness=21.0,
                photometry_system="AB",
                band="johnson_v"
            ),
            seeing_fwhm_arcsec=1.5
        ),
        observation=Observation(
            exposure_s=100.0,
            n_exposures=1,
            bandpass="johnson_v"
        )
    )

def test_inverse_roundtrip(base_config):
    calc = Calculator(base_config)
    res = calc.run_ledger()
    snr = res.snr
    
    # Solve for exposure using that SNR
    t_sub = solve_for_exposure(calc, snr)
    assert np.isclose(t_sub, base_config.observation.exposure_s, rtol=1e-3)
    
def test_limiting_magnitude_roundtrip(base_config):
    calc = Calculator(base_config)
    res = calc.run_ledger()
    snr = res.snr
    
    # Solve for magnitude using that SNR
    mag = solve_for_limiting_magnitude(calc, snr, base_config.observation.exposure_s, 1)
    assert np.isclose(mag, base_config.source.photometry.magnitude, rtol=1e-3)
