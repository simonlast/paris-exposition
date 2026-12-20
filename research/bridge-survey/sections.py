"""Northeast landing sections, in the survey environment."""
import argparse
from pathlib import Path
import sys
import numpy as np

sys.path.insert(0, "research/bridge-survey/axes")
from survey import TILE, bridge


def fetch():
    import laspy
    bounds = laspy.copc.Bounds(
        mins=np.array([649663, 6862889, 24]), maxs=np.array([649708, 6862942, 42])
    )
    with laspy.CopcReader.open(TILE, http_num_threads=1) as tile:
        p = tile.query(bounds=bounds)
        return np.column_stack((p.x, p.y, p.z, p.classification,
                                p.point_source_id, p.synthetic, p.withheld,
                                p.return_number))


def sections(raw):
    x, y, z, _, strips, *_ = bridge(raw).T
    u = (x - .1 * (z + 56)) / np.hypot(1, .1)
    d = -(z + .1 * x + 56) / np.hypot(1, .1)
    print("u, samples, strips, median at d4, median at d10, inland p99")
    for i in range(27, 52, 4):
        q = abs(u - i) < 1
        low = q & (y > -6.5) & (y < -5.5)
        medians = [np.median(y[q & (abs(d - a) < .5)]) for a in (4, 10)]
        print(i, low.sum(), len(set(strips[low])), *np.round(medians, 2),
              round(np.percentile(d[low], 99), 2))
    print("u, samples, strips, median stair height")
    for i in [35.3, 38.5, 41.3, 43.5, 46.1, 49]:
        q = (abs(u - i) < .1) & (d > 18.56) & (d < 20.92)
        print(i, q.sum(), len(set(strips[q])), round(np.median(y[q]), 2))

    facade = (y > -5.5) & (y < -.3)
    for name, coord, mask in [
        ("river d", d, (u > 25.4) & (u < 28) & (d > 8) & (d < 13) & facade),
        ("east u", u, (u > 27.5) & (u < 29) & (d > 9.75) & (d < 12.55) & facade),
    ]:
        print(name, len(coord[mask]), "points", np.unique(strips[mask], return_counts=True),
              "p10/median/p90", np.round(np.percentile(coord[mask], [10, 50, 90]), 3))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", type=Path, help="Read or create a local .npy cache")
    cache = parser.parse_args().cache
    if cache is not None and cache.exists():
        raw = np.load(cache)
    else:
        raw = fetch()
        if cache is not None:
            np.save(cache, raw)
    sections(raw)
