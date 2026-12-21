"""Cycles material study. Neutral reflection environment, no painted highlights."""

import json
import subprocess
from pathlib import Path
import bpy
from plates import camera, matrix, BASIS, ROOT

bpy.ops.wm.read_factory_settings(use_empty=True)
camera("A47152S")
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 16
scene.cycles.use_denoising = True
scene.render.threads_mode = "FIXED"
scene.render.threads = 5
scene.view_settings.view_transform = "AgX"
scene.render.resolution_percentage = 200
r = scene.render
r.use_border = r.use_crop_to_border = True
r.border_min_x, r.border_max_x = 900 / 2560, 1540 / 2560
r.border_min_y, r.border_max_y = 1 - 1165 / 1900, 1 - 690 / 1900
scene.world = bpy.data.worlds.new("Diffuse sky and dark surroundings")
tree = scene.world.node_tree
nodes = tree.nodes
sky = nodes.get("Background")
coord = nodes.new("ShaderNodeTexCoord")
xyz = nodes.new("ShaderNodeSeparateXYZ")
ramp = nodes.new("ShaderNodeMapRange")
ramp.inputs["From Min"].default_value = 0.12
ramp.inputs["From Max"].default_value = 0.32
ramp.inputs["To Min"].default_value = 0.08
ramp.inputs["To Max"].default_value = 3.0
tree.links.new(coord.outputs["Generated"], xyz.inputs[0])
tree.links.new(xyz.outputs["Z"], ramp.inputs["Value"])
tree.links.new(ramp.outputs["Result"], sky.inputs["Strength"])
sky.inputs["Color"].default_value = (1, 1, 1, 1)
pieces = json.loads(
    subprocess.check_output(["node", str(Path(__file__).with_suffix(".mjs"))])
)
for part in pieces:
    g = bpy.data.meshes.new(part["name"])
    a = part["index"]
    g.from_pydata(part["p"], [], [a[i : i + 3] for i in range(0, len(a), 3)])
    g.update()
    obj = bpy.data.objects.new(part["name"], g)
    scene.collection.objects.link(obj)
    obj.matrix_world = BASIS @ matrix(part["world"])
    mat = bpy.data.materials.new(obj.name)
    g.materials.append(mat)
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if obj.name == "Glass":
        glass = obj
        surface = bsdf
        normals = part["n"]
        bsdf.inputs["Base Color"].default_value = (0.085, 0.085, 0.085, 1)
        bsdf.inputs["Roughness"].default_value = 0.073
        bsdf.inputs["IOR"].default_value = 1.5
    else:
        bsdf.inputs["Metallic"].default_value = 0.47
        bsdf.inputs["Roughness"].default_value = 0.52
        bsdf.inputs["Base Color"].default_value = (0.39, 0.36, 0.32, 1)

out = ROOT / ".test/blender"
out.mkdir(parents=True, exist_ok=True)
scene.render.image_settings.file_format = "PNG"
for variant in ["faces", "authored"]:
    if variant == "authored":
        glass.data.shade_smooth()
        glass.data.normals_split_custom_set_from_vertices(normals)
    scene.render.filepath = str(out / f"pomone-{variant}.png")
    bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out / "pomone.blend"), relative_remap=True)
