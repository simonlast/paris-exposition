"""python3 pack.py TILES.npz OUT : one picture that holds the index of the cells and their light."""
import sys, json, numpy as np
from look import looks, top
z = np.load(sys.argv[1]); ids, dims, h, T, lo, rim = z['ids'], z['dims'], float(z['h']), z['T'].astype('f4'), z['lo'], z['rim']
A = looks(T)
# Which way the light comes from, for the relief of a face: from -1 to 1 in each byte.
B = np.zeros_like(A); B[..., :3] = np.rint(np.clip(T[..., 7:10], -1, 1) * 127) + 128 if T.shape[-1] > 7 else 128
# Tiles with an edge of the sun come first, so that their number tells where it lies.
k = z['crossed']; on = np.zeros(len(ids), bool); on[k] = True; order = np.concatenate([k, np.flatnonzero(~on)]); edges = len(k)
A, B, ids, rim = A[order], B[order], ids[order], rim[order]
W = 8192; cols = W // 8; n = len(ids); idx = np.zeros(int(np.prod(dims)) * 6, 'u4'); idx[ids] = np.arange(n) + 1
# A face near the border of two cells may be read from either: a trunk is drawn a little simpler than it was traced.
r = ids // 6; c = np.stack([r // (dims[1] * dims[2]), r // dims[2] % dims[1], r % dims[2]], 1); ax = ids % 6 // 2; more = 0
for d, on in ((-1, rim[:, 0] < .05), (1, rim[:, 1] > 7 * h - .05)):
    k = np.flatnonzero(on); q = c[k].copy(); q[np.arange(len(k)), ax[k]] += d; inn = ((q >= 0) & (q < dims)).all(1); k, q = k[inn], q[inn]
    j = ((q[:, 0] * dims[1] + q[:, 1]) * dims[2] + q[:, 2]) * 6 + ids[k] % 6; free = idx[j] == 0; idx[j[free]] = k[free] + 1; more += free.sum()
head = -(-len(idx) // W); head8 = -(-head // 8) * 8; rows = -(-n // cols)
M = np.zeros((head8 + rows * 8, W, 4), 'u1'); I = M[:head].reshape(-1, 4)
I[:len(idx), 0], I[:len(idx), 1], I[:len(idx), 2] = idx & 255, idx >> 8 & 255, idx >> 16
P = np.zeros((rows * cols, 8, 8, 4), 'u1'); P[:n] = A; M[head8:] = P.reshape(rows, cols, 8, 8, 4).transpose(0, 2, 1, 3, 4).reshape(rows * 8, W, 4)
# The finer sun: 32 x 32 spots, four tiles to a block, one in each channel.
b = -(-edges // 4); q = np.zeros((b * 4, 32, 32), 'u1'); q[:edges, :29, :29] = z['sun']; q[:edges, 29:, :29] = z['sun'][:, -1:]; q[:edges, :, 29:] = q[:edges, :, 28:29]
wide = W // 32; r2 = -(-b // wide); Q = np.zeros((r2 * wide, 32, 32, 4), 'u1'); Q[:b] = q.reshape(b, 4, 32, 32).transpose(0, 2, 3, 1)
fine = M.shape[0]; M = np.concatenate([M, Q.reshape(r2, wide, 32, 32, 4).transpose(0, 2, 1, 3, 4).reshape(r2 * 32, W, 4)])
ways = M.shape[0]; P = np.zeros((rows * cols, 8, 8, 4), 'u1'); P[:n] = B; M = np.concatenate([M, P.reshape(rows, cols, 8, 8, 4).transpose(0, 2, 1, 3, 4).reshape(rows * 8, W, 4)])
assert len(M) <= 8192, 'Taller than a card can hold: %d rows' % len(M)
import zlib, gzip
raw = M.tobytes(); open(sys.argv[2] + '.bin', 'wb').write(gzip.compress(raw, 6))
json.dump(dict(lo=[float(x) for x in lo], step=h, dims=[int(x) for x in dims], width=W, height=int(M.shape[0]), first=int(head8), top=top, edges=int(edges), fine=int(fine), ways=int(ways)), open(sys.argv[2] + '.json', 'w'))
from PIL import Image; import io, os
b = io.BytesIO(); Image.fromarray(M[head8:, :, :3]).save(b, 'WEBP', quality=90, method=4)
print('tiles', n, 'also', more, 'memory MB', M.nbytes / 1e6, 'index MB', head8 * W * 4 / 1e6, 'gzip MB', os.path.getsize(sys.argv[2] + '.bin') / 1e6, 'webp q90 MB', len(b.getvalue()) / 1e6)
