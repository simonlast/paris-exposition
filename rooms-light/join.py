# Puts the changed blocks of 48 rooms into the store of light that is in the bucket. join.py <old store> <out>
import gzip, hashlib, json, os, sys

here = os.path.dirname(os.path.abspath(__file__))
name = '42836df8e419c937cb07.light'
start = open(f'{here}/{name}', 'rb').read()
d = gzip.decompress(start)
head = json.loads(d[4 : 4 + int.from_bytes(d[:4], 'little')])
old, new = open(sys.argv[1], 'rb').read(), open(f'{here}/blocks.bin', 'rb').read()
parts = {(l, i, j): old[a:b] for l, i, j, a, b in json.load(open(f'{here}/old.json'))}
parts |= {(l, i, j): new[at : at + size] for l, i, j, at, size in json.load(open(f'{here}/blocks.json'))}
store = b''.join(parts[l, i, j] for l, i, j, a, b in head['blocks'])
for data, called in ((start, name), (store, head['file'])):
    assert hashlib.sha256(data).hexdigest()[:20] + '.light' == called, called
    open(f'{sys.argv[2]}/{called}', 'wb').write(data)
    print(called, len(data))
