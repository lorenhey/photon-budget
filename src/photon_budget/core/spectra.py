import os
import numpy as np
from astropy import units as u
from synphot import SourceSpectrum, SpectralElement
from astropy.modeling.models import Const1D
from synphot.models import Empirical1D, ConstFlux1D, Gaussian1D
from synphot.spectrum import BaseSpectrum
import pandas as pd

from ..models.hardware import ComponentCurve
from ..models.source import SourceModel, PointSource, ExtendedSource
from ..models.environment import SkyBackground

def load_curve(curve: ComponentCurve, default_value: float = 1.0) -> SpectralElement:
    """Load a ComponentCurve into a synphot SpectralElement."""
    if curve.value is not None:
        return SpectralElement(Const1D, amplitude=curve.value)
    if curve.file is not None:
        if not os.path.exists(curve.file):
            raise FileNotFoundError(f"Curve file not found: {curve.file}")
        
        # Determine format based on extension or load using pandas for csv
        if curve.file.endswith('.csv'):
            df = pd.read_csv(curve.file)
            waves = df.iloc[:, 0].values * u.nm # Assume nm for now, TODO: better handling
            trans = df.iloc[:, 1].values
            return SpectralElement(Empirical1D, points=waves, lookup_table=trans)
        else:
            return SpectralElement.from_file(curve.file)
    return SpectralElement(Const1D, amplitude=default_value)

def build_source_spectrum(source: SourceModel) -> SourceSpectrum:
    """Build a synphot SourceSpectrum from a SourceModel."""
    if isinstance(source, PointSource):
        if source.photometry:
            # We use synphot to create a source with given magnitude
            # We need to know the bandpass. For V1, we create a flat spectrum in F_nu or F_lambda 
            # and normalize it. synphot.SourceSpectrum has normalization methods.
            
            # Simple assumption: flat F_nu (AB magnitude convention is flat F_nu)
            sp = SourceSpectrum(ConstFlux1D, amplitude=1.0 * u.ABmag)
            
            # Load bandpass
            try:
                bp = SpectralElement.from_filter(source.photometry.band)
            except Exception:
                # Fallback to top-hat or assume band is a file
                if os.path.exists(source.photometry.band):
                    bp = SpectralElement.from_file(source.photometry.band)
                else:
                    raise ValueError(f"Unknown band {source.photometry.band}")
                    
            sys = source.photometry.system
            if sys == "AB":
                flux_unit = u.ABmag
            elif sys == "ST":
                flux_unit = u.STmag
            elif sys == "Vega":
                flux_unit = u.VEGAmag
            else:
                raise ValueError(f"Unsupported photometry system: {sys}")
                
            return sp.normalize(source.photometry.magnitude * flux_unit, bp)
        elif source.emission_lines:
            # Superpose gaussian lines
            sp = SourceSpectrum(ConstFlux1D, amplitude=0 * u.erg / (u.cm**2 * u.s * u.AA))
            for line in source.emission_lines:
                flux = line.integrated_flux * u.Unit(line.flux_unit)
                # Ensure width is handled, default to delta-like narrow gaussian
                sigma = line.width_nm * u.nm if line.width_nm else 0.01 * u.nm
                amplitude = flux / (sigma * np.sqrt(2 * np.pi))
                line_sp = SourceSpectrum(Gaussian1D, mean=line.wavelength_nm * u.nm, 
                                         stddev=sigma, amplitude=amplitude)
                sp = sp + line_sp
            return sp
        elif source.spectrum_file:
            return SourceSpectrum.from_file(source.spectrum_file)
        else:
            raise ValueError("PointSource must define photometry, emission_lines, or spectrum_file.")
    elif isinstance(source, ExtendedSource):
        # Extended sources are given as surface brightness.
        # We need to handle this specially in the calculator (multiply by solid angle).
        # We return the spectrum per arcsec^2.
        sp = SourceSpectrum(ConstFlux1D, amplitude=1.0 * u.ABmag)
        try:
            bp = SpectralElement.from_filter(source.band)
        except Exception:
            if os.path.exists(source.band):
                bp = SpectralElement.from_file(source.band)
            else:
                raise ValueError(f"Unknown band {source.band}")
                
        sys = source.photometry_system
        if sys == "AB":
            flux_unit = u.ABmag
        elif sys == "ST":
            flux_unit = u.STmag
        elif sys == "Vega":
            flux_unit = u.VEGAmag
        
        return sp.normalize(source.surface_brightness * flux_unit, bp)

def build_sky_spectrum(sky: SkyBackground) -> SourceSpectrum:
    if sky.spectrum_file:
        return SourceSpectrum.from_file(sky.spectrum_file)
    
    sp = SourceSpectrum(ConstFlux1D, amplitude=1.0 * u.ABmag)
    try:
        bp = SpectralElement.from_filter(sky.band)
    except Exception:
        if os.path.exists(sky.band):
            bp = SpectralElement.from_file(sky.band)
        else:
            raise ValueError(f"Unknown band {sky.band}")
            
    sys = sky.photometry_system
    if sys == "AB":
        flux_unit = u.ABmag
    elif sys == "ST":
        flux_unit = u.STmag
    elif sys == "Vega":
        flux_unit = u.VEGAmag
    
    return sp.normalize(sky.surface_brightness * flux_unit, bp)
