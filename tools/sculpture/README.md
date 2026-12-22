# Statues and carvings from photographs

Never model a figure or a carving by hand. Take the form from the photograph,
bake it to files in `public/sculpture`, and place it in `src/sculptureSites.ts`.
There are two routes. Use the relief route for anything carved on a wall, and
the statue route for anything seen from more than one side.

Both need a Python with torch (CPU), numpy, scipy, scikit-image,
opencv-python-headless, trimesh, embreex, xatlas, fast-simplification, pillow
and safetensors. The relief route also needs diffusers and transformers.

## Reliefs: about one minute each

1. Choose the largest photograph taken nearly square on. The working rule is at
   least 500 photo pixels across a panel. If several plates show it, line them
   up and average them first (`research/paintings.md`): grain falls, tool marks
   stay. Use the plate itself, not a thumbnail.
2. Solve the height field:

       python tools/sculpture/relief.py photo.jpg out/panel.npz \
         --quad x,y,x,y,x,y,x,y --size 1232,768 --metres 3 \
         --mask out/mask.png --prior out/normals.npy

   `--quad` is the panel's corners in photo pixels, clockwise from top left.
   `--size` is the working grid, with the panel's true proportions, about 1.6
   times the photo's own resolution. `--metres` is the panel's true width.
   `--mask` is black where something stands in front, on the same grid.
   `--prior` caches the normal estimate, the slow part of the first run.
3. Look at `out/panel-flat.png` first and make sure the quad is right. Then
   read `out/panel-check.png`: the photograph, the solved carving under the
   light that was found, and the same carving under a lamp from the right. The
   second must repeat the first. The third shows errors the photograph hides.
   Streaks along the light mean too little smoothing: raise `--smooth` (0.12;
   0.2 for grainy plates, 0.08 for very clean ones).
4. Pack it: `python tools/sculpture/panel.py out/panel.npz public/sculpture/name`.
   One photograph fixes the shape of the relief but not its full projection.
   The solver tends to come out shallow, so set `--depth` from an oblique view
   or the length of a cast shadow, and write down what you used.
5. Add a row to `sites`. The origin is the middle of the foot, on the wall. The
   panel faces +z at `facing: 0`.

A frieze with figures in very high relief (arms free of the wall) wants the
statue route for each figure, or a relief with the free parts masked.

## Statues: about 30 minutes each, mostly unattended

1. Average several exposures of the plate if they exist. Then cut the figure out
   with a few points on it and around it, and look at `cut-check.png`:

       python tools/sculpture/cut.py crop.png out/cut.png --on "x,y;x,y" --off "x,y"
2. `python tools/sculpture/trellis.py out/cut.png out/raw.npz` runs Microsoft's
   TRELLIS.2 (MIT) on the CPU. It writes the 512 mesh on the way. Judge that
   with `look.py` before waiting for the rest, and change `--seed` if the pose
   is wrong. Weights: `microsoft/TRELLIS.2-4B`, safetensors only, plus a DINOv3
   ViT-L/16, in the folder named by `TRELLIS_CKPT`.
3. Pack the 512 mesh once for a closed skin, then the fine one over it. The
   guide covers holes, which otherwise double the surface:

       python tools/sculpture/pack.py out/raw-512.npz out/coarse --height 1.7 --clean out/c512.npz
       python tools/sculpture/pack.py out/raw.npz public/sculpture/name --height 1.7 \
         --cells 1000 --clean out/c1024.npz --guide out/c512.npz

   A good result says `closed True`, about 24000 faces and about 1000 charts.
4. `fit.py` finds height and position from the outline in a registered plate.
   One plate cannot separate distance from size. Hold what the plan or plinth
   already gives: `--hold z` or `--hold z,facing`.
5. Compare by eye with the plate: face, gesture, drapery, hands.

An open scan of the real piece beats both routes. Check for one first, and
check its licence.

## What to record

For every piece, in `research/sculpture.md`: photograph, artist if known,
licence, size and how it was found, and which parts are inferred. The side away
from the camera is always inferred on the statue route. The projection is
always inferred on the relief route unless a second view fixes it.
