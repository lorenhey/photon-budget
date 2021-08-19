from typing import Optional
from pydantic import BaseModel
from .source import SourceModel
from .hardware import Telescope, OpticalTrain, Detector
from .environment import Site, Observation

class PhotonBudgetConfig(BaseModel):
    schema_version: int = 1
    source: SourceModel
    telescope: Telescope
    optical_train: Optional[OpticalTrain] = None
    detector: Detector
    site: Site
    observation: Observation
