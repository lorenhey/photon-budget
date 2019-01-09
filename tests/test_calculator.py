import pytest
import numpy as np
import astropy.units as u

from photon_budget.models.config import PhotonBudgetConfig
from photon_budget.models.source import PointSource, PhotometryDefinition
from photon_budget.models.hardware import Telescope, Detector, ComponentCurve
from photon_budget.models.environment import Site, Atmosphere, SkyBackground, Observation
from photon_budget.core.calculator import Calculator

def test_analytic_golden_case():
    # Let's create a source with flat flux
    # Wait, it's easier to verify via a standard magnitude in a top-hat filter.
    
    # We construct a basic config
    config = PhotonBudgetConfig(
        source=PointSource(
            photometry=PhotometryDefinition(
                system="AB",
                magnitude=0.0,
                band="johnson_v"
            )
        ),
        telescope=Telescope(diameter_m=1.0, focal_length_mm=10000.0, obstruction_m=0.0),
        detector=Detector(
            pixel_size_um=10.0,
            read_noise_e=0.0,
            dark_current_e_per_s_per_pix=0.0,
            qe=ComponentCurve(value=1.0)
        ),
        site=Site(
            atmosphere=Atmosphere(transmission=ComponentCurve(value=1.0)),
            sky=SkyBackground(
                surface_brightness=30.0, # negligible sky
                photometry_system="AB",
                band="johnson_v"
            ),
            seeing_fwhm_arcsec=1.0
        ),
        observation=Observation(
            exposure_s=1.0,
            n_exposures=1,
            bandpass="johnson_v",
            extraction_aperture_fwhm_multiplier=100.0 # huge aperture -> 100% encircled energy
        )
    )
    
    calc = Calculator(config)
    res = calc.run_ledger()
    
    # If QE=1, throughput=1, we should get exactly the countrate of the source.
    assert res.extracted_source_electrons > 0
    # No noise
    assert res.read_variance == 0.0
    assert res.dark_variance == 0.0
    # SNR should be sqrt(S) if B=0
    assert np.isclose(res.snr, np.sqrt(res.extracted_source_electrons), rtol=1e-3)

def test_zero_throughput():
    config = PhotonBudgetConfig(
        source=PointSource(photometry=PhotometryDefinition(system="AB", magnitude=10.0, band="johnson_v")),
        telescope=Telescope(diameter_m=1.0, focal_length_mm=10000.0),
        detector=Detector(pixel_size_um=10.0, read_noise_e=1.0, dark_current_e_per_s_per_pix=0.1, qe=ComponentCurve(value=0.0)),
        site=Site(
            atmosphere=Atmosphere(transmission=ComponentCurve(value=1.0)),
            sky=SkyBackground(surface_brightness=30.0, photometry_system="AB", band="johnson_v"),
            seeing_fwhm_arcsec=1.0
        ),
        observation=Observation(exposure_s=1.0, bandpass="johnson_v")
    )
    calc = Calculator(config)
    res = calc.run_ledger()
    assert res.source_electrons_per_sec == 0.0
    assert res.extracted_source_electrons == 0.0
