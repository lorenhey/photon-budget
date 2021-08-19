from typing import Optional, Literal
from pydantic import BaseModel
from .hardware import ComponentCurve

class Atmosphere(BaseModel):
    transmission: ComponentCurve
    airmass: float = 1.0

class SkyBackground(BaseModel):
    surface_brightness: float
    sb_unit: str = "mag/arcsec2"
    photometry_system: Literal["AB", "Vega", "ST"] = "AB"
    band: str
    spectrum_file: Optional[str] = None

class Site(BaseModel):
    atmosphere: Atmosphere
    sky: SkyBackground
    seeing_fwhm_arcsec: float

class Observation(BaseModel):
    exposure_s: float
    n_exposures: int = 1
    bandpass: Optional[str] = None
    extraction_aperture_radius_arcsec: Optional[float] = None
    extraction_aperture_fwhm_multiplier: Optional[float] = None
