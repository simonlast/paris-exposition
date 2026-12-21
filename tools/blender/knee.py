"""Rebuild the editable knee or transfer an edited shape key from a named .blend file.

Run pegasus.py first. Outputs are confined to .test/blender. To revise the
sculpt, edit the second shape key in Blender and pass the saved .blend path.
"""

from pathlib import Path
import hashlib
import struct
import sys

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def positions(mesh):
    a = np.empty((len(mesh.vertices), 3), "<f4")
    mesh.vertices.foreach_get("co", a.ravel())
    a[:, 1] *= -1
    return a[:, [0, 2, 1]].copy()  # Blender Z up to GLB Y up


def normals_at(v, faces):
    a, b, c = v[faces].transpose(1, 0, 2)
    cross = np.cross(b - a, c - a)
    normals = np.zeros_like(v)
    for i in range(3):
        np.add.at(normals, faces[:, i], cross)
    return normals, cross


def intersections(v, faces, affected):
    local = faces[affected]
    part = BVHTree.FromPolygons(v.tolist(), local.tolist(), all_triangles=True)
    body = BVHTree.FromPolygons(v.tolist(), faces.tolist(), all_triangles=True)
    return {
        (int(affected[j]), k)
        for j, k in part.overlap(body)
        if not set(local[j]).intersection(faces[k])
    }


root = Path(__file__).resolve().parents[2]
out = root / ".test/blender"
base = root / "research/bridge-survey/southwest/pegasus36000.glb"
data = bytearray(base.read_bytes())
if (
    hashlib.sha256(data).hexdigest()
    != "70d3b54e2ae46675439e1143f26bc90cb1496506420f71677cf6eb6bdeb1099c"
):
    raise ValueError("Survey casting changed, check the controls before transfer")
start = 28 + struct.unpack_from("<I", data, 12)[0]
points = np.ndarray((19212, 3), "<f4", data, start)
normals = np.ndarray(points.shape, "<f4", data, start + points.nbytes)
faces = np.ndarray((36000, 3), "<u2", data, start + 2 * points.nbytes)
controls = np.loadtxt(Path(__file__).with_suffix(".csv"), delimiter=",", skiprows=1)
ids = controls[:, 0].astype(int)
custom = len(sys.argv) > 1
bpy.ops.wm.open_mainfile(
    filepath=str(Path(sys.argv[1]).resolve() if custom else out / "pegasus.blend")
)
(obj,) = [o for o in bpy.context.scene.objects if o.type == "MESH"]
if not np.array_equal(positions(obj.data), points):
    raise ValueError(
        "Keep the base mesh in survey vertex order and edit only the shape key"
    )
if not custom:
    group = obj.vertex_groups.new(name="Front carpus, plate left")
    group.add(ids.tolist(), 1, "REPLACE")
    obj.shape_key_add(name="Survey study")
    key = obj.shape_key_add(name="Carpus, views 36 41 08 03")
    key.vertex_group = group.name
    for j, (x, y, z) in zip(ids, controls[:, 1:4]):
        key.data[j].co = Vector((x, -z, y))
    obj.active_shape_key_index = 1
    key.value = 1

bpy.context.view_layer.update()
result = positions(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data)
if not np.array_equal(np.flatnonzero((result != points).any(axis=1)), ids):
    raise ValueError("The moved vertices do not match the selected carpus")
affected = np.flatnonzero(np.isin(faces, ids).any(axis=1))
before, first = normals_at(points, faces)
after, second = normals_at(result, faces)
cosine = np.sum(first * second, axis=1)[affected] / np.linalg.norm(
    first[affected], axis=1
)
cosine /= np.linalg.norm(second[affected], axis=1)
if not np.all(cosine > 0.8) or np.max(np.linalg.norm(result - points, axis=1)) > 0.16:
    raise ValueError("Excessive local displacement or face turn")
if intersections(result, faces, affected) - intersections(points, faces, affected):
    raise ValueError("New intersections at the knee")

# Carry the original smooth normals with the local surface. Do not transfer
# Blender's reindexed faces or recalculate any of the unedited normals.
for j in ids:
    delta = Vector(before[j]).rotation_difference(Vector(after[j]))
    normals[j] = (delta @ Vector(normals[j])).normalized()
points[ids] = result[ids]
np.savetxt(
    out / "knee.csv",
    np.c_[ids, points[ids], normals[ids]],
    delimiter=",",
    fmt=["%d"] + ["%.9g"] * 6,
    header="index,x,y,z,nx,ny,nz",
    comments="",
)
(out / "knee.glb").write_bytes(data)
if not custom:
    bpy.ops.wm.save_as_mainfile(filepath=str(out / "knee.blend"), relative_remap=True)
print(
    f"{len(ids)} controls, {len(affected)} faces, smallest normal cosine {cosine.min():.4f}"
)
