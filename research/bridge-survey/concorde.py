"""Independent controls for the Pont de la Concorde silhouette.

Run with numpy, laspy and lazrs. Provide an optional folder for point caches.
The reprojection lengths are horizontal plan bounds, not opacity measurements.
"""
import argparse
from pathlib import Path
import sys

import numpy as np

root = next(p for p in Path(__file__).resolve().parents if (p / "research/bridge-survey/axes").exists())
sys.path.insert(0, str(root / "research/bridge-survey/axes"))
from survey import bridge, TILE


def sample(cache, key, tile, bounds):
    path = cache / (key + ".npy")
    if not path.exists():
        import laspy
        url = TILE.replace("_0649_", f"_{tile:04d}_")
        with laspy.CopcReader.open(url, http_num_threads=2) as reader:
            p = reader.query(bounds=laspy.copc.Bounds(*map(np.array, bounds)))
            np.save(path, np.column_stack((p.x, p.y, p.z, p.classification, p.point_source_id,
                                           p.synthetic, p.withheld, p.return_number)))
    return bridge(np.load(path)).T[:3]


def survey(cache):
    x, y, z = sample(cache, "pont", 650, [[650000,6862700,24], [650156,6862924,43]])
    for side in [-1, 1]:
        edges = []
        for t in range(-57, 52):
            q = x + .4*z
            f = (abs(z-t)<.5) & (abs((q-445)*side-20)<4) & (y>.03) & (y<2.6)
            if f.sum()>10:
                edges.append([t,np.percentile(q[f], 50+side*45)])
        t, m = np.array(edges).T
        good = abs(m-np.median(m)) < 1
        delta, origin = np.polyfit(t[good],m[good],1)
        print("edge x at z=0, dx/dz, metres retained", round(origin,3), round(delta-.4,4), good.sum())

    k = np.hypot(1,.398)
    b, u = ((x-444.8)*.398-z)/k, (x-444.8+.398*z)/k
    for station in [-48,-17,17,48]:
        f = (abs(b-station)<6) & (y < -1) & (y > -7) & (abs(u)>17) & (abs(u)<24)
        print("pier", station, "count", f.sum(), "10/50/90", np.round(np.percentile(b[f],[10,50,90]),2))

    add = sample(cache, "bend", 649, [[649884,6862741,24], [649999.99,6862936,37]])
    x, y, z = np.hstack(([x,y,z], add))
    for t in [300,310,330,345,360,380,400]:
        f = (abs(x-t)<3) & (z+.1*x>5) & (y<=-7)
        print("southern water",t,f.sum(),round(np.percentile(z[f],99),1))


def sight():
    k = np.hypot(1,.398)
    b = np.arange(-74.5,74.5,.01)+.005
    x = 444.8 + (.398*b-7.35)/k
    z = (-b-.398*7.35)/k
    for eye in [43,0,-43]:
        for label, row in [
            ("straight", [(365,19.5),(405,15.5),(445,11.5)]),
            ("bend", [(368,19.2),(409,65.8)]),
            ("low", [(300,24),(310,24),(330,27),(345,31),(360,37),(380,44),(400,52),(410,56)]),
            ("high", [(280,38),(330,43),(350,44),(390,60)]),
            ("plan", [(346,34),(414,59)]),
        ]:
            ok = np.ones_like(x,dtype=bool)
            for px, pz in row:
                ok &= (eye+(z-eye)*(px-19)/(x-19)<pz) | (px>x)
            spans = [(-74.5,-49.5),(-46.5,-18.5),(-15.5,15.5),(18.5,46.5),(49.5,74.5)]
            print(eye,label,np.round([.01*sum(ok & (b>=a) & (b<c)) for a,c in spans],1))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache",type=Path)
    args = parser.parse_args()
    if args.cache:
        args.cache.mkdir(parents=True,exist_ok=True)
        survey(args.cache)
    sight()
