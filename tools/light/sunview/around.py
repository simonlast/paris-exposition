"""The sun's own view around a few places only, as one file, to try it on a machine that gets nothing else.

    python3 tools/light/sunview/around.py <folder with sun.json> <out.tar> x,z [x,z …]

Unpacked into public/light/sun/NAME it serves ?sun=NAME at those places and some 40 m around them.
"""
import io
import json
import math
import sys
import tarfile

folder, out, *places = sys.argv[1:]
head = json.load(open(folder + '/sun.json'))
eyes = []
for place in places:
    x, z = map(float, place.split(','))
    at = (x, 1.7, z)
    eyes.append([sum(a * b for a, b in zip(at, axis)) for axis in (head['u'], head['v'])])
for level, files in enumerate(head['files']):
    side = head['fine'] * 2**level * 128 * 8
    reach = 16 * 2**level + 40
    near = lambda at, one: max(one * side - at, at - (one + 1) * side, 0)  # noqa: E731
    files[:] = [f for f in files if any(math.hypot(near(a, f[0]), near(b, f[1])) < reach for a, b in eyes)]


def put(tar, name, body):
    told = tarfile.TarInfo(name)
    told.size = len(body)
    tar.addfile(told, io.BytesIO(body))


with tarfile.open(out, 'w') as tar:
    put(tar, 'sun.json', json.dumps(head, separators=(',', ':')).encode())
    for name in sorted({f[2] for files in head['files'] for f in files}):
        put(tar, name + '.bin', open(f'{folder}/{name}.bin', 'rb').read())
print(sum(map(len, head['files'])), 'files')
