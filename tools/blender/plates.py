"""Open a registered exposure as a Blender camera. World metres, Z up."""

import json
import subprocess
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
PLATES = json.loads(
    subprocess.check_output(["node", str(Path(__file__).with_suffix(".mjs"))])
)
# Three.js (x,y,z) maps to Blender (x,-z,y). Both look down local -Z.
BASIS = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))


def matrix(values):
    return Matrix([values[i::4] for i in range(4)])


def camera(plate_id):
    frame = PLATES[plate_id]
    scene = bpy.context.scene
    image = bpy.data.images.load(
        str(ROOT / "public/photos/full" / (plate_id + ".jpg")), check_existing=True
    )
    w, h = image.size
    if abs(w / h - frame["aspect"]) * h > 0.01:
        raise ValueError(f"Plate aspect mismatch for {plate_id}")
    scene.render.resolution_x, scene.render.resolution_y = w, h
    scene.render.pixel_aspect_x = scene.render.pixel_aspect_y = 1
    scene.render.resolution_percentage = 100
    data = bpy.data.cameras.new(plate_id)
    data.sensor_fit = "VERTICAL"
    data.sensor_height = 24
    data.lens = data.sensor_height * frame["focal"]
    data.shift_y = frame["shift"]
    data.clip_start, data.clip_end = frame["near"], frame["far"]
    data.show_background_images = True
    ref = data.background_images.new()
    ref.image, ref.alpha, ref.display_depth = image, 0.5, "FRONT"
    obj = bpy.data.objects.new(plate_id, data)
    scene.collection.objects.link(obj)
    obj.matrix_world = BASIS @ matrix(frame["matrix"])
    scene.camera = obj
    bpy.context.view_layer.update()
    error = 0
    for p, u, v in frame["rays"]:
        x, y, depth = world_to_camera_view(scene, obj, BASIS @ Vector(p))
        if not data.clip_start < depth < data.clip_end:
            raise ValueError(f"{plate_id} clipped a control")
        error = max(error, abs(x - u) * w, abs(y - v) * h)
    print(f"{plate_id} {w} x {h}, maximum projection error {error:.4f} px")
    if error > 0.05:
        raise ValueError(f"Camera registration failed for {plate_id}")
    return obj


if __name__ == "__main__":
    for plate in sys.argv[1:] or PLATES:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        camera(plate)
        if sys.argv[1:]:
            path = ROOT / ".test/blender" / (plate + ".blend")
            path.parent.mkdir(parents=True, exist_ok=True)
            bpy.ops.wm.save_as_mainfile(filepath=str(path), relative_remap=True)
