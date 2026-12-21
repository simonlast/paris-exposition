# Blender authoring

Use [Blender 5.2 LTS](https://www.blender.org/releases/5-2/) offline. The renderer, historical registration and performance tests stay in the web project. Keep the working files inside the ignored `.test` directory. The frozen survey GLB, fitted controls, bake scripts and runtime buffers are tracked.

From the project root with Node 24, npm dependencies, CPython 3.13 and the [Blender Python module](https://pypi.org/project/bpy/5.2.5/), run

```sh
python3.13 -m venv .test/blender/env
py=.test/blender/env/bin/python
"$py" -m pip install -r tools/blender/requirements.txt
"$py" tools/blender/plates.py
"$py" tools/blender/plates.py A47154
```

The second command with a plate name creates `.test/blender/A47154.blend`. Enter camera view for the reference overlay. In a script call `camera(plate_id)` from [plates.py](plates.py) on an empty scene. Each call sets the active camera and output dimensions. Coordinates (x,y,z) in the engine map to (x,−z,y) in Blender, in metres. The image is a viewport reference only. A full run checks 18 projected points at two depths in each of ten cameras. It verifies agreement with the [Three.js lens](../lens.mjs) to 0.05 native pixel. The historical camera fits have their own residuals.

## Sculpture

Use the [Pégase workflow](../../research/bridge-survey/southwest/knee.md) to regenerate the editable shape key and verify its effect against the images. The optional diagnostic below compares the direct Blender export with the original directed faces.

```sh
"$py" tools/blender/pegasus.py
node tools/blender/pegasus.mjs .test/blender/pegasus.glb
```

On 5.2.5 this changes 19,212 vertices to 19,241 at export, drops one face in each of 20 opposite-wound pairs and changes some normals by up to 90°. The two meshes each contain 96 triangles with coincident positions. Even a very small projection error on the surviving vertices would miss those problems. The diagnostic file stays out of the game. Transfer the edited shape with `knee.py` and compile the frozen mesh plus the reviewed controls using `node tools/gilding.mjs`.

## Lighting

See [the glass experiments](../../research/reviews/M47-optics.md). Run `"$py" tools/blender/pomone.py` for two Cycles images and an editable study in `.test/blender`. Use `node tests/lightStudy.mjs` separately for the browser controls. Keep the authored shapes, camera, pose and light fixed when isolating one change.

The packer also rebuilds the [northwest survey](../../research/bridge-survey/northwest/README.md), the [two eastern groups](../../research/bridge-survey/east/README.md) and the local light transfer for all four. Set `PYTHON=.venv/bin/python` using the scientific packages listed there. Run `PYTHON=.venv/bin/python node tools/gilding.mjs --check` to verify the combined file without overwriting it.
