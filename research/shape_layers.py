"""Compare registered forms independently at several scales, in chart units.

Each image must be a scalar array at the same pitch. There is no alignment,
search, histogram matching or orientation adjustment of the candidate.
"""
from dataclasses import dataclass
import numpy as np
from scipy.ndimage import gaussian_filter


def ridges(image, sigma):
    """Contrast and direction encoded by the traceless Hessian.

    A bright ridge at theta gives the direction (cos 2theta, sin 2theta).
    A dark one reverses the sign. A smooth illumination ramp has no ridge.
    Bound the response of dominant contours without amplifying flat areas.
    """
    image = np.asarray(image, dtype=float)

    def derivative(y, x):
        return gaussian_filter(image, sigma, order=(y, x), mode="reflect")

    v = np.stack([derivative(2, 0) - derivative(0, 2), -2 * derivative(1, 1)])
    power = np.sum(v*v, axis=0)
    return v / np.sqrt(power + power.mean() + 1e-12)


@dataclass(frozen=True)
class Agreement:
    repeat: float
    match: float
    shifted: float
    energy: float


def score(a, b, candidate, bounds, shift=13):
    """Use both references to weight repeatable orientation at each location.

    Report a displaced negative control, with no wrap or padding.
    Energy compares the magnitude of the candidate and the average reference.
    """
    x, y, X, Y = bounds
    if a.shape != b.shape or a.shape != candidate.shape:
        raise ValueError('Layers must share a chart')
    if not (shift <= x < X <= a.shape[2]-shift and 0 <= y < Y <= a.shape[1]):
        raise ValueError('Control or region outside the chart')
    p = a[:, y:Y, x:X]
    q = b[:, y:Y, x:X]
    weight = np.maximum(np.sum(p*q, axis=0), 0)
    ref = (p+q)/2

    def cosine(u, v, w=1):
        dot = np.sum(u*v*w)
        return dot / max(np.sqrt(np.sum(w*u*u)*np.sum(w*v*v)), 1e-12)

    def match(dx):
        return cosine(ref, candidate[:, y:Y, x+dx:X+dx], weight)

    def norm(x):
        return np.sqrt(np.sum(x*x))

    ratio = norm(candidate[:, y:Y, x:X]) / max(norm(ref), 1e-12)
    return Agreement(cosine(p, q), match(0), (match(-shift)+match(shift))/2, ratio)
