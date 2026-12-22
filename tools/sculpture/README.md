# Statues and carvings from photographs

Never model a figure or a carving by hand. Take the form from the photograph,
bake it to files in `public/sculpture`, and place it in `src/sculptureSites.ts`.
There are two routes. Use the relief route for anything carved on a wall, and
the statue route for anything seen from more than one side.

Both need a Python with torch (CPU), numpy, scipy, scikit-image,
opencv-python-headless, trimesh, embreex, xatlas, fast-simplification, pillow
and safetensors. The relief route also needs diffusers and transformers.

## First: name the piece

Find out who made it and what it is called. Bronzes were cast in editions and
plasters sit in museums, so a modern photograph of a surviving cast often shows
what a 1925 plate cannot: the face, the far side, where one body ends and the
next begins. An open scan is better still.

Then prove it is the same piece before using it. Mark 20 or more points (joints,
chin, toes, corners of the base) on the modern photographs, solve their cameras
and the 3D points together, and only then fit the plate's camera to those fixed
points. The same piece agrees to about 1 percent of its height. The Lambert
mother and child looked just like Joseph Bernard's "Femme à l'enfant" and failed
this test by 10 percent at the hands and feet. Solving all the photographs at
once hides the difference, because the points move to suit everyone.

Such photographs usually may not be published. Use them only to get the shape
right, list them in `research/sources` as links, never copy them into the repo,
and still fit and compare the result against the 1925 plate. Leave alone any
photograph whose terms forbid this use.

## Reliefs: about five minutes each

Two things together keep the edges sharp: the shape comes from a sharpened
plate, and the sharpened plate's own tone is laid over the stone.

1. Choose the largest photograph taken nearly square on. The working rule is at
   least 500 photo pixels across a panel. Use the plate itself, not a thumbnail.
2. Solve the height field:

       python tools/sculpture/relief.py photo.jpg out/panel.npz \
         --quad x,y,x,y,x,y,x,y --size 1848,1152 --metres 3 --mask out/mask.png

   `--quad` is the panel's corners in photo pixels, clockwise from top left.
   `--size` is the working grid, with the panel's true proportions, about 2.4
   times the photo's own resolution. `--metres` is the panel's true width.
   `--mask` is black where something stands in front. `--again` skips the slow
   steps when only the later options change.

   It runs in three stages. `sharpen.py` removes the grain and keeps the edges.
   Marigold reads which way each point faces. Then the heights are fitted to
   those slopes, and may break where the slopes disagree. `--ledge` adds the
   drop under an undercut edge, which the normals mistake for a groove. It
   follows the plate's narrow shadow lines, so `--light` must point towards the
   light in the photograph (right, up).
3. Look at `out/panel-flat.png`: the quad must be right, and no invented marks
   may have crept in. Compare it with the plate, because the sharpener guesses.
   `out/panel-check.png` shows the heights alone under a raking lamp.
4. Pack it: `python tools/sculpture/panel.py out/panel.npz public/sculpture/name`.
   One photograph fixes the shape of the relief but not its full projection.
   Set `--depth` from an oblique view or the length of a cast shadow, and write
   down what you used. Too deep shows at once: smoky hollows the plate lacks.
   Then lay `panel-flat.png` over the stone as local tone, with broad unevenness
   divided out, as `acropole.py` does for the bridge cast.
5. Add a row to `sites`. The origin is the middle of the foot, on the wall. The
   panel faces +z at `facing: 0`.

A frieze with figures in very high relief (arms free of the wall) wants the
statue route for each figure, or a relief with the free parts masked.

## Statues: about 30 minutes each, mostly unattended

1. Take the best picture there is: a surviving cast if one was found, or the
   plate after `sharpen.py`. Average two exposures first with `average.py` if
   they exist. Lift a near-black bronze so its forms read. Cut the figure out
   with a few points on it and around it, and look at `cut-check.png`:

       python tools/sculpture/cut.py crop.png out/cut.png --on "x,y;x,y" --off "x,y"
2. `python tools/sculpture/trellis.py out/cut.png out/raw.npz` runs Microsoft's
   TRELLIS.2 (MIT) on the CPU. It writes the 512 mesh on the way. Judge that
   with `look.py` before waiting for the rest, and change `--seed` if the pose
   is wrong. From one view the far side is invented, and can be badly wrong: the
   child grew a third arm. Giving the coarse stage several views in turn tangles
   the limbs, because each view brings its own idea of the front. Build each view
   alone and compare. Weights: `microsoft/TRELLIS.2-4B`, safetensors only, plus a DINOv3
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
   Facing can be anything, so try starts all round (`--start`, `--hold facing`)
   and keep the best overlap. Use `--behind` where another body hides an edge.
5. `plate.py outline` moves the skin until its outline falls on the photograph's
   and, with `--facing`, bends the near side to the slopes read from it. Expect
   99% overlap. It prints the new `--at`. Where the mesh has a gap between two
   limbs that touch in the photograph, fill the gap first or the skin crumples.
   `heal.py` mends what is left.
6. `pack.py --clean` that skin, then `plate.py tone` lays the photograph's own
   light, shade and surface directions over the side it shows. Add the name to
   `toned` in `src/sculptureSites.ts`.
7. Look at it from six sides with `look.py`, then in the scene beside the plate.

### Two bodies that touch

Build them apart. From one cut-out TRELLIS melts a leg into the child standing
before it, and the photograph's angle hides that.

- Paint what each body hides on the other: legs carried on behind the child,
  hands closed off. Blend the paint into the photograph (Poisson, a little
  mottling). Flat paint comes out faceted. If it does, keep that run's coarse
  form (`-ss.npz`) and rerun with `--ss` and the original cut-out for the detail.
- Fit and bend each body alone, with its own mask.
- `join.py` seats them along the line of sight, measures how much of one lies
  inside the other, and pushes the rest out. A good result leaves under 2 mm.

## What to record

For every piece, in `research/sculpture.md`: photograph, artist if known,
licence, size and how it was found, and which parts are inferred. The side away
from the camera is always inferred on the statue route. The projection is
always inferred on the relief route unless a second view fixes it.
