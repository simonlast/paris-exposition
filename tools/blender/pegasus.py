"""Editable sculpture at survey scale with the registered Invalides camera."""

import json
import subprocess
from pathlib import Path

import bpy
from plates import BASIS, ROOT, camera, matrix

output = ROOT / ".test/blender"
output.mkdir(exist_ok=True, parents=True)
source = ROOT / "research/bridge-survey/southwest/pegasus36000.glb"
fit = json.loads(
    subprocess.check_output(["node", str(Path(__file__).with_suffix(".mjs"))])
)
bpy.ops.wm.read_factory_settings(use_empty=True)
camera("A73764X")
bpy.ops.import_scene.gltf(filepath=str(source), merge_vertices=False)
(obj,) = [o for o in bpy.context.scene.objects if o.type == "MESH"]
obj.name = "Pégase"
obj.matrix_world = BASIS @ matrix(fit["model"]) @ BASIS.inverted()
gold = bpy.data.materials.new("Gilding study")
bsdf = gold.node_tree.nodes.get("Principled BSDF")
bsdf.inputs["Base Color"].default_value = (*fit["color"], 1)
bsdf.inputs["Metallic"].default_value = fit["metalness"]
bsdf.inputs["Roughness"].default_value = fit["roughness"]
obj.data.materials.clear()
obj.data.materials.append(gold)
bpy.ops.object.select_all(action="DESELECT")
obj.select_set(True)
bpy.context.view_layer.objects.active = obj
bpy.context.view_layer.update()
for area in bpy.context.screen.areas:
    if area.type == "VIEW_3D":
        view = area.spaces.active.region_3d
        view.view_location = obj.matrix_world.translation
        view.view_location.z += 2
        view.view_distance = 9
bpy.ops.wm.save_as_mainfile(filepath=str(output / "pegasus.blend"), relative_remap=True)
bpy.ops.export_scene.gltf(
    filepath=str(output / "pegasus.glb"),
    use_selection=True,
    export_format="GLB",
    export_yup=True,
    export_normals=True,
)
