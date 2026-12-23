"""How much sun reaches each point of the air, kept only where something near cuts it: python3 air.py keep.npy OUT x0 y0 z0 x1 y1 z1 step"""
import sys, json
from common import *
import common as C
from scipy.ndimage import gaussian_filter
def look(job):
    p, seed, h = job; rng = np.random.default_rng(seed); e = np.zeros(len(p), 'f4')
    for _ in range(8):
        r, b = .00465 * np.sqrt(rng.random(len(p))), 6.2832 * rng.random(len(p))
        d = S + (r * np.cos(b))[:, None] * side + (r * np.sin(b))[:, None] * rise
        e += C.scene.run((p + (rng.random((len(p), 3)) - .5) * h).astype('f4'), d.astype('f4'), query='OCCLUDED') < 0
    return e / 8
load(sys.argv[1]); lo, hi, h = np.array(sys.argv[3:6], 'f4'), np.array(sys.argv[6:9], 'f4'), float(sys.argv[9]); t = time.time()
n = np.round((hi - lo) / h).astype(int); g = np.stack(np.meshgrid(*[lo[i] + (np.arange(n[i]) + .5) * h for i in range(3)], indexing='ij'), -1).reshape(-1, 3)
with mp.get_context('fork').Pool(4) as pool: v = np.concatenate(pool.map(look, [(g[a:a + 40000], a, h) for a in range(0, len(g), 40000)], chunksize=1)).reshape(n)
about = gaussian_filter(v, 1.6 / h, mode='nearest')
# Single sprinkles between leaves add up to a milky veil. Only shafts a hand wide and more count.
q = np.clip((gaussian_filter(v, .3 / h, mode='nearest') - .07) / .33, 0, 1); v = v * q * q * (3 - 2 * q)
kept = v * np.clip((1 - about - .42) * 2.2, 0, 1)
rim = np.ones(n, 'f4')
for i in (0, 2): 
    d = np.minimum(np.arange(n[i]), n[i] - 1 - np.arange(n[i])) * h; s = [1, 1, 1]; s[i] = -1; rim = rim * np.clip(d / 3, 0, 1).reshape(s)
top = np.arange(n[1])[::-1] * h; rim = rim * np.clip(top / 2, 0, 1).reshape(1, -1, 1)
a = (kept * rim * 255 + .5).astype('u1'); a.transpose(2, 1, 0).tofile(sys.argv[2] + '.air')
json.dump(dict(lo=[float(x) for x in lo], size=[float(x) for x in n * h], dims=[int(x) for x in n]), open(sys.argv[2] + '-air.json', 'w'))
print(n, a.nbytes / 1e6, 'MB', round(time.time() - t), 's')
