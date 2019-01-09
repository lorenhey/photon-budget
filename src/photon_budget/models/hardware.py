from typing import Optional, List, Literal
from pydantic import BaseModel, Field

class ComponentCurve(BaseModel):
    # A reference to a CSV or embedded data
    file: Optional[str] = None
    value: Optional[float] = None  # if flat

class Telescope(BaseModel):
    diameter_m: float
    focal_length_mm: float
    obstruction_m: float = 0.0
    
class OpticalComponent(BaseModel):
    id: str
    type: Literal["mirror", "lens", "filter", "window", "other"]
    throughput: ComponentCurve

class OpticalTrain(BaseModel):
    components: List[OpticalComponent] = []

class Detector(BaseModel):
    pixel_size_um: float
    read_noise_e: float
    dark_current_e_per_s_per_pix: float
    full_well_e: float = float("inf")
    adc_max_adu: Optional[float] = None
    gain_e_per_adu: float = 1.0
    qe: ComponentCurve
    binning: int = 1
