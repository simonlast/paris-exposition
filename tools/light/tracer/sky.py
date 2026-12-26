"""The clear sky of Hosek and Wilkie for the height of the sun, mixed with cloud."""
import mitsuba as mi
import numpy as np


def sky(sun, cloud, turbidity=3.0, wide=256):
    """The sky as a picture, once round and from the top down. Level ground under it gets 1 in every colour."""
    high = wide // 2
    v, u = (np.mgrid[0:high, 0:wide].astype('f8') + 0.5) / np.array([high, wide])[:, None, None]
    polar, round_ = v * np.pi, u * 2 * np.pi
    d = np.stack([np.sin(polar) * np.cos(round_), np.cos(polar), np.sin(polar) * np.sin(round_)], -1)
    # Mitsuba's sky has its top at z.
    s = np.asarray(sun, 'f8') / np.linalg.norm(sun)
    clear = mi.load_dict({
        'type': 'sunsky', 'turbidity': turbidity, 'sun_scale': 0.0,
        'sun_direction': [s[0], -s[2], max(s[1], 0.02)],
        'albedo': {'type': 'rgb', 'value': 0.2},
    })
    si = mi.SurfaceInteraction3f()
    w = d[: high // 2].reshape(-1, 3)
    si.wi = -mi.Vector3f(np.stack([w[:, 0], -w[:, 2], w[:, 1]]).astype('f4'))
    out = np.zeros((high, wide, 3))
    out[: high // 2] = np.array(clear.eval(si)).T.reshape(high // 2, wide, 3)
    # An overcast sky is three times as bright above as at the horizon (CIE).
    grey = np.where(d[..., 1] > 0, (1 + 2 * d[..., 1]) / 3, 0)[..., None] * np.ones(3)
    solid = np.sin(polar)[..., None] * np.maximum(d[..., 1:2], 0)
    level = lambda a: a / ((a * solid).sum((0, 1)).mean() / solid.sum())
    mixed = level(out) * (1 - cloud) + level(grey) * cloud
    # The look gives the sky its colour. What stays here is how it changes from place to place.
    return (mixed / ((mixed * solid).sum((0, 1)) / solid.sum())).astype('f4')
