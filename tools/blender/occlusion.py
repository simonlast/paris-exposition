"""Bake finite-radius ambient visibility into PAL1's second UV coordinate."""
from math import cos, sin, pi, sqrt
from pathlib import Path
from struct import unpack_from
import sys

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

path = Path(sys.argv[1])
radius = float(sys.argv[2])
data = bytearray(path.read_bytes())
magic, count, length, materials = unpack_from("<4I", data)
assert magic == 0x314C4150 and radius > 0
assert len(data) == 16 + 20 * count + 2 * length + 8 * materials
positions = [Vector(unpack_from("<3f", data, 16 + i * 12)) for i in range(count)]
faces = [unpack_from("<3H", data, 16 + 20 * count + i * 6) for i in range(length // 3)]
tree = BVHTree.FromPolygons(positions, faces, all_triangles=True)

# Cosine-weighted equal-area samples. A short range separates contacts
# and seams from the district's lower-frequency sky visibility.
rays = []
for k in range(128):
    t = (k + 0.5) / 128
    a = k * pi * (3 - sqrt(5))
    rays.append(Vector((sqrt(t) * cos(a), sqrt(t) * sin(a), sqrt(1 - t))))

pole = Vector((0, 0, 1))
for i, p in enumerate(positions):
    n = Vector(unpack_from("<3h", data, 16 + 12 * count + i * 6)).normalized()
    frame = pole.rotation_difference(n).to_matrix()
    source = p + n * 0.0004
    blocked = 0.0
    for ray in rays:
        distance = tree.ray_cast(source, frame @ ray, radius)[3]
        if distance is not None:
            blocked += (1 - distance / radius) ** 2
    data[16 + 18 * count + 2 * i + 1] = round(255 * (1 - blocked / len(rays)))

path.write_bytes(data)
