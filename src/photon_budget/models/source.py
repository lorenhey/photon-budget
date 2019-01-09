from typing import Literal, Optional, Union, Dict, Any
from pydantic import BaseModel, Field

class PhotometryDefinition(BaseModel):
    system: Literal["AB", "Vega", "ST"]
    magnitude: float
    band: str  # Could be a string identifying a standard bandpass, or a reference

class EmissionLine(BaseModel):
    wavelength_nm: float
    integrated_flux: float
    flux_unit: str  # e.g., "erg / (cm2 s)"
    width_nm: Optional[float] = None

class PointSource(BaseModel):
    type: Literal["point"] = "point"
    photometry: Optional[PhotometryDefinition] = None
    emission_lines: Optional[list[EmissionLine]] = None
    spectrum_file: Optional[str] = None
    # For future: blackbody, powerlaw etc.

class ExtendedSource(BaseModel):
    type: Literal["extended"] = "extended"
    surface_brightness: float
    sb_unit: str  # e.g. "mag/arcsec2"
    photometry_system: Literal["AB", "Vega", "ST"]
    band: str

SourceModel = Union[PointSource, ExtendedSource]
