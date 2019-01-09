import numpy as np

def gaussian_encircled_energy(radius: float, fwhm: float) -> float:
    """Calculate encircled energy fraction for a 2D Gaussian.
    radius: aperture radius
    fwhm: Full Width at Half Maximum
    """
    sigma = fwhm / 2.3548200450309493
    # Encircled energy for 2D gaussian is 1 - exp(-r^2 / (2 * sigma^2))
    return 1.0 - np.exp(- (radius**2) / (2 * sigma**2))

def moffat_encircled_energy(radius: float, fwhm: float, beta: float = 4.765) -> float:
    """Calculate encircled energy for a Moffat profile."""
    # alpha = FWHM / (2 * sqrt(2^(1/beta) - 1))
    alpha = fwhm / (2 * np.sqrt(2**(1/beta) - 1))
    # Encircled energy = 1 - (1 + (r/alpha)^2)^(1-beta)
    return 1.0 - (1 + (radius/alpha)**2)**(1 - beta)
