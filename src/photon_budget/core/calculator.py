import os
import math
import numpy as np
import astropy.units as u
from synphot import Observation as SynObservation
from synphot import SourceSpectrum, SpectralElement
from astropy.modeling.models import Const1D
from pydantic import BaseModel

from ..models.config import PhotonBudgetConfig
from ..models.source import PointSource, ExtendedSource
from .spectra import build_source_spectrum, build_sky_spectrum, load_curve
from .psf import gaussian_encircled_energy

class PhotonLedgerResult(BaseModel):
    # Total rates
    source_electrons_per_sec: float = 0.0
    sky_electrons_per_sec_per_arcsec2: float = 0.0
    sky_electrons_per_sec_per_pixel: float = 0.0
    
    # Exposure level
    subexposure_time_s: float = 0.0
    num_exposures: int = 1
    total_exposure_time_s: float = 0.0
    
    # Extracted Signal in aperture
    extracted_source_electrons: float = 0.0
    extracted_sky_electrons: float = 0.0
    extracted_dark_electrons: float = 0.0
    
    # Noise terms (Variances)
    source_variance: float = 0.0
    sky_variance: float = 0.0
    dark_variance: float = 0.0
    read_variance: float = 0.0
    total_variance: float = 0.0
    
    # Final Metrics
    snr: float = 0.0
    peak_pixel_electrons: float = 0.0
    is_saturated: bool = False

class RatesResult(BaseModel):
    source_electrons_per_sec: float
    sky_electrons_per_sec_per_arcsec2: float
    sky_electrons_per_sec_per_pixel: float
    pixel_area_arcsec2: float
    encircled_energy: float
    npix_extraction: float
    aperture_area_arcsec2: float

class Calculator:
    def __init__(self, config: PhotonBudgetConfig):
        self.config = config

    def get_collecting_area(self) -> u.Quantity:
        d = self.config.telescope.diameter_m * u.m
        obstruction = self.config.telescope.obstruction_m * u.m
        area = np.pi * (d/2)**2 - np.pi * (obstruction/2)**2
        return area.to(u.cm**2)

    def get_pixel_scale(self) -> float:
        p_um = self.config.detector.pixel_size_um
        f_mm = self.config.telescope.focal_length_mm
        return 206.265 * p_um / f_mm

    def compute_rates(self) -> RatesResult:
        # 1. Source Spectrum
        source_sp = build_source_spectrum(self.config.source)
        
        # 2. System Throughput
        atm_trans = load_curve(self.config.site.atmosphere.transmission)
        opt_trans = SpectralElement(Const1D, amplitude=1.0)
        
        # If there's a filter explicitly provided in observation config
        if hasattr(self.config.observation, 'bandpass') and self.config.observation.bandpass:
            try:
                bp = SpectralElement.from_filter(self.config.observation.bandpass)
            except Exception:
                if os.path.exists(self.config.observation.bandpass):
                    bp = SpectralElement.from_file(self.config.observation.bandpass)
                else:
                    raise ValueError(f"Unknown band {self.config.observation.bandpass}")
            opt_trans = opt_trans * bp
            
        if self.config.optical_train:
            for comp in self.config.optical_train.components:
                comp_curve = load_curve(comp.throughput)
                opt_trans = opt_trans * comp_curve
        qe = load_curve(self.config.detector.qe)
        
        total_sys = atm_trans * opt_trans * qe
        
        # 3. Area and Count rates
        area = self.get_collecting_area()
        obs = SynObservation(source_sp, total_sys)
        try:
            rate = obs.countrate(area=area).value
        except Exception:
            rate = 0.0
        
        sky_sp = build_sky_spectrum(self.config.site.sky)
        sky_obs = SynObservation(sky_sp, total_sys)
        try:
            sky_rate_per_arcsec2 = sky_obs.countrate(area=area).value
        except Exception:
            sky_rate_per_arcsec2 = 0.0
        
        pixel_scale = self.get_pixel_scale()
        pixel_area = (pixel_scale * self.config.detector.binning)**2
        
        # 4. Extraction
        if isinstance(self.config.source, PointSource):
            fwhm = self.config.site.seeing_fwhm_arcsec
            
            if self.config.observation.extraction_aperture_radius_arcsec:
                r = self.config.observation.extraction_aperture_radius_arcsec
            elif self.config.observation.extraction_aperture_fwhm_multiplier:
                r = fwhm * self.config.observation.extraction_aperture_fwhm_multiplier
            else:
                r = 1.346 * (fwhm / 2.355)
            
            ee = gaussian_encircled_energy(r, fwhm)
            aperture_area_arcsec2 = np.pi * r**2
            npix = aperture_area_arcsec2 / pixel_area
        else:
            if self.config.observation.extraction_aperture_radius_arcsec:
                r = self.config.observation.extraction_aperture_radius_arcsec
                aperture_area_arcsec2 = np.pi * r**2
                npix = aperture_area_arcsec2 / pixel_area
            else:
                npix = 1.0
                aperture_area_arcsec2 = pixel_area
            ee = 1.0 # not used the same way
            
        return RatesResult(
            source_electrons_per_sec=rate,
            sky_electrons_per_sec_per_arcsec2=sky_rate_per_arcsec2,
            sky_electrons_per_sec_per_pixel=sky_rate_per_arcsec2 * pixel_area,
            pixel_area_arcsec2=pixel_area,
            encircled_energy=ee,
            npix_extraction=npix,
            aperture_area_arcsec2=aperture_area_arcsec2
        )

    def run_ledger(self, rates: RatesResult = None, t_sub: float = None, n_exp: int = None, flux_multiplier: float = 1.0) -> PhotonLedgerResult:
        if rates is None:
            rates = self.compute_rates()
            
        t_sub = t_sub if t_sub is not None else self.config.observation.exposure_s
        n_exp = n_exp if n_exp is not None else self.config.observation.n_exposures
        t_total = t_sub * n_exp
        
        res = PhotonLedgerResult()
        res.source_electrons_per_sec = rates.source_electrons_per_sec * flux_multiplier
        res.sky_electrons_per_sec_per_arcsec2 = rates.sky_electrons_per_sec_per_arcsec2
        res.sky_electrons_per_sec_per_pixel = rates.sky_electrons_per_sec_per_pixel
        
        res.subexposure_time_s = t_sub
        res.num_exposures = n_exp
        res.total_exposure_time_s = t_total
        
        if isinstance(self.config.source, PointSource):
            S = res.source_electrons_per_sec * rates.encircled_energy * t_total
        else:
            S = res.source_electrons_per_sec * rates.aperture_area_arcsec2 * t_total
            
        B = res.sky_electrons_per_sec_per_pixel * rates.npix_extraction * t_total
        D = self.config.detector.dark_current_e_per_s_per_pix * rates.npix_extraction * t_total
        RN2 = (self.config.detector.read_noise_e ** 2) * rates.npix_extraction * n_exp
        
        res.extracted_source_electrons = S
        res.extracted_sky_electrons = B
        res.extracted_dark_electrons = D
        
        res.source_variance = S
        res.sky_variance = B
        res.dark_variance = D
        res.read_variance = RN2
        
        res.total_variance = S + B + D + RN2
        if res.total_variance > 0:
            res.snr = S / np.sqrt(res.total_variance)
        else:
            res.snr = 0.0
            
        # 6. Saturation check (Peak pixel)
        if isinstance(self.config.source, PointSource):
            fwhm = self.config.site.seeing_fwhm_arcsec
            sigma = fwhm / 2.355
            peak_fraction = rates.pixel_area_arcsec2 / (2 * np.pi * sigma**2)
            peak_fraction = min(peak_fraction, 1.0)
            
            peak_e_per_sub = res.source_electrons_per_sec * peak_fraction * t_sub
            peak_sky_per_sub = res.sky_electrons_per_sec_per_pixel * t_sub
            peak_dark_per_sub = self.config.detector.dark_current_e_per_s_per_pix * t_sub
            
            res.peak_pixel_electrons = peak_e_per_sub + peak_sky_per_sub + peak_dark_per_sub
            
            limit_e = self.config.detector.full_well_e
            if self.config.detector.adc_max_adu is not None:
                adc_limit_e = self.config.detector.adc_max_adu * self.config.detector.gain_e_per_adu
                limit_e = min(limit_e, adc_limit_e)
                
            res.is_saturated = res.peak_pixel_electrons > limit_e
        else:
            peak_e_per_sub = res.source_electrons_per_sec * rates.pixel_area_arcsec2 * t_sub
            peak_sky_per_sub = res.sky_electrons_per_sec_per_pixel * t_sub
            peak_dark_per_sub = self.config.detector.dark_current_e_per_s_per_pix * t_sub
            
            res.peak_pixel_electrons = peak_e_per_sub + peak_sky_per_sub + peak_dark_per_sub
            
            limit_e = self.config.detector.full_well_e
            if self.config.detector.adc_max_adu is not None:
                adc_limit_e = self.config.detector.adc_max_adu * self.config.detector.gain_e_per_adu
                limit_e = min(limit_e, adc_limit_e)
                
            res.is_saturated = res.peak_pixel_electrons > limit_e
            
        return res
