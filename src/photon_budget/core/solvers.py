import numpy as np
from scipy.optimize import root_scalar

from .calculator import Calculator, PhotonLedgerResult

def solve_for_exposure(calc: Calculator, target_snr: float) -> float:
    """Find the total exposure time needed to reach a target SNR, assuming 1 exposure.
    If subexposures are fixed, we would solve for n_exposures instead.
    """
    rates = calc.compute_rates()
    
    # We want to solve for t_total
    def obj_func(t):
        res = calc.run_ledger(rates=rates, t_sub=t, n_exp=1)
        return res.snr - target_snr
        
    try:
        # Bracket between 0.1s and 1000 hours
        sol = root_scalar(obj_func, bracket=[0.001, 3.6e6], method='brentq')
        return sol.root
    except ValueError:
        return float('nan')

def solve_for_limiting_magnitude(calc: Calculator, target_snr: float, t_sub: float, n_exp: int) -> float:
    """Find the magnitude that yields the target SNR for a given exposure strategy.
    Only works if the source has a magnitude defined (we scale the flux).
    Since magnitude scales logarithmically, we solve for a flux multiplier.
    """
    rates = calc.compute_rates()
    
    def obj_func(mult):
        res = calc.run_ledger(rates=rates, t_sub=t_sub, n_exp=n_exp, flux_multiplier=mult)
        return res.snr - target_snr
        
    try:
        # Flux multiplier bracket
        sol = root_scalar(obj_func, bracket=[1e-10, 1e10], method='brentq')
        mult = sol.root
        
        # Original magnitude
        if hasattr(calc.config.source, 'photometry') and calc.config.source.photometry:
            m0 = calc.config.source.photometry.magnitude
            # m = m0 - 2.5 log10(mult)
            return m0 - 2.5 * np.log10(mult)
        elif hasattr(calc.config.source, 'surface_brightness'):
            m0 = calc.config.source.surface_brightness
            return m0 - 2.5 * np.log10(mult)
        else:
            return float('nan')
    except ValueError:
        return float('nan')
