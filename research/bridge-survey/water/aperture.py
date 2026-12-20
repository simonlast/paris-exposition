"""Angular partition error against facet quadrature across the A73764X aperture."""
import numpy as np
import rays


def slab(p, d):
    """Return the lower and upper direction cosines for the bridge, per water point."""
    # Oblique coordinates from the four-cap survey. Parameter in horizontal metres.
    transform = np.array([[1., .0065], [.106, 1.]]) / (1 - .0065 * .106)
    horizontal = d[:, [0, 2]]
    horizontal /= np.linalg.norm(horizontal, axis=1, keepdims=True)
    q = p[:, [0, 2]] @ transform.T
    velocity = horizontal @ transform.T
    limits = [20., 53.5]
    # All plate rays travel east and none is parallel to the long or short edges.
    assert np.all(np.abs(velocity) > 1e-6)
    a, b = (-q - limits) / velocity, (-q + limits) / velocity
    near = np.maximum(0, np.max(np.minimum(a, b), axis=1))
    far = np.maximum(0, np.min(np.maximum(a, b), axis=1))
    station = np.clip((q[:, 1] + far * velocity[:, 1]) / 53.5, -1, 1)
    height = 7.48 - (107 / 17) * station ** 2
    lo, hi = height / np.hypot(height, far), 9.15 / np.hypot(near, 9.15)
    return np.where(far > near, lo, 1), np.where(far > near, hi, 1)


def fractions(mu, sd, lo, hi, k):
    """Integrate the compact parabola between the two limits, clipped at the horizon."""
    def cdf(value):
        t = np.clip((value - mu) / (k * sd), -1, 1)
        return .5 + .25 * t * (3 - t * t)

    return (cdf(hi) - cdf(lo)) / (1 - cdf(0))


def compare():
    rows = np.arange(371, 570)
    u, v = np.meshgrid(np.arange(80, 260, 5), rows)
    p, d = rays.rays(u.ravel() + .5, v.ravel() + .5)
    w, r = rays.integral(d[:, 1], np.sqrt(rays.variance(p, d)))
    w /= w.sum(axis=1, keepdims=True)
    angle = np.arcsin(r)
    mean = (w * angle).sum(axis=1)
    sd = np.sqrt((w * (angle - mean[:, None]) ** 2).sum(axis=1))
    lo, hi = slab(p, d)
    exact = (w * ((r > lo[:, None]) & (r < hi[:, None]))).sum(axis=1)

    triple = np.sin(mean[:, None] + sd[:, None] * np.array([[-1.31, 0, 1.31]]))
    three = ((triple >= lo[:, None]) & (triple <= hi[:, None])) @ np.array([.28, .44, .28])
    # Linearize direction cosine around the angular mean for the compact fit.
    estimate = fractions(np.sin(mean), sd * np.cos(mean), lo, hi, 2.)
    assert np.all((estimate >= 0) & (estimate <= 1))
    print(len(mean), "rays. RMS of blocked fraction")
    for label, values in [("three samples", three), ("partition", estimate)]:
        print(label, round(np.sqrt(np.mean((values - exact) ** 2)), 5))
    print("row  reference  three samples  partition")
    results = np.stack([exact, three, estimate], axis=1).reshape(len(rows), -1, 3)
    for row in [383, 409, 415, 421, 428, 435, 445, 455, 465, 475, 485, 550]:
        print(row, np.round(results[row - rows[0]].mean(axis=0), 3))


if __name__ == "__main__":
    compare()
