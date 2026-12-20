"""Grand Palais envelope controls, using bridge coordinates. Run from the repo root."""
import argparse
import sys
from pathlib import Path

import numpy as np

base = Path('research/bridge-survey')
sys.path[:0] = [str(base), str(base / 'axes')]
from survey import TILE, bridge
from optics import project


def fetch():
    import laspy

    tile_url = TILE.replace('_6863_', '_6864_')
    bounds = laspy.copc.Bounds(mins=np.array([649463, 6863000, 52]),
                             maxs=np.array([649630, 6863250, 100]))
    with laspy.CopcReader.open(tile_url, http_num_threads=4) as tile:
        p = tile.query(bounds=bounds)
        return np.column_stack((p.x, p.y, p.z, p.classification, p.point_source_id,
                                p.synthetic, p.withheld, p.return_number))


def check(raw):
    p = bridge(raw)
    print('Classes', np.unique(p[:, 3]), 'strips', np.unique(p[:, 4]))
    p = p[p[:, 3] != 65]
    for x,z in [(-92.5,-218),(-92.5,-185),(-92.5,-181),(-92.5,-175),(-109,-220),
                (-114,-220),(-74,-220),(-138,-270),(-93,-360),(-178,-270)]:
        q = p[(abs(p[:,0]-x)<.85) & (abs(p[:,2]-z)<.85)]
        print(x, z, len(q), 'strips', np.unique(q[:,4]), 'median', np.median(q[:,1]).round(2))
    # Fixed A45530 pose used in the north gallery trial. No roof points fitted.
    cam = [18.479018,2.53857,7.96251,-21.887164,.749337,.004749,38.524866,.26175]
    uv = project(cam, p[:,:3], (2560,1900))
    for u,v in [(591,1153),(610,1123),(635,1095),(660,1074),(684,1055),(700,1047)]:
        top = np.min(uv[abs(uv[:,0]-u)<3,1])
        print('A45530 scan', u, v, 'modern envelope', round(top,1), 'offset', round(top-v,1))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--cache', type=Path)
    args = parser.parse_args()
    if args.cache and args.cache.exists():
        raw = np.load(args.cache, allow_pickle=False)
    else:
        raw = fetch()
        if args.cache:
            np.save(args.cache, raw)
    check(raw)
