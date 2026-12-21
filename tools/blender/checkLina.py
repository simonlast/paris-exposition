"""Check the actual Lina GLB payload, including split normals after export."""

from pathlib import Path
import sys
from collections import Counter
import json
import struct
import bpy  # enables mathutils in Blender’s Python
from mathutils import Vector

raw = Path(sys.argv[1]).read_bytes()
assert raw[:4] == b"glTF" and int.from_bytes(raw[8:12], "little") == len(raw)
length = int.from_bytes(raw[12:16], "little")
data = json.loads(raw[20 : 20 + length])
at = 28 + length


def read(i):
    a = data["accessors"][i]
    b = data["bufferViews"][a["bufferView"]]
    st = at + b.get("byteOffset", 0) + a.get("byteOffset", 0)
    assert "byteStride" not in b
    if a["type"] == "SCALAR":
        assert a["componentType"] == 5123
        return struct.unpack_from("<" + str(a["count"]) + "H", raw, st)
    assert a["componentType"] == 5126 and a["type"] == "VEC3"
    return [Vector(struct.unpack_from("<fff", raw, st + j * 12)) for j in range(a["count"])]


count = tris = bad = opp = 0
assert len(data["materials"]) == 9
assert all(
    "matrix" not in o and "translation" not in o and "rotation" not in o and "scale" not in o
    for o in data["nodes"]
)
for m in data["meshes"]:
    s = m["primitives"][0]
    p, n = [read(s["attributes"][k]) for k in ["POSITION", "NORMAL"]]
    i = read(s["indices"])
    count += len(p)
    tris += len(i) // 3
    assert all(abs(v.length - 1) < 1e-4 for v in n)
    vol = 0
    adj = Counter()
    dots = []
    for k in range(0, len(i), 3):
        a, b, c = i[k : k + 3]
        A, B, C = p[a], p[b], p[c]
        N = (B - A).cross(C - A)
        assert N.length > 1e-9, m["name"]
        vol += A.dot(B.cross(C)) / 6
        for start, end in [(A, B), (B, C), (C, A)]:
            adj[tuple(start), tuple(end)] += 1
        N.normalize()
        dots.append([N.dot(n[x]) for x in [a, b, c]])
    assert all(v == adj[(b, a)] for (a, b), v in adj.items())
    assert vol > 0, m["name"]
    inv = sum(sum(d) <= 0 for d in dots)
    op = sum(min(d) < 0 for d in dots)
    if inv or op:
        print(m["name"], inv, op, min(map(min, dots)))
    bad += inv
    opp += op
assert not bad and not opp
print(
    f"{count:,} serialized vertices, {tris:,} triangles, {len(data['meshes'])} closed parts, no reversed faces or corner normals"
)
