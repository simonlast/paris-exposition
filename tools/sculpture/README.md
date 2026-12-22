# Statues and carvings from photographs

Never model a figure or a carving by hand from simple volumes. Take the form from
a photograph, bake it to files in `public/sculpture`, and place it in `src/sculptureSites.ts`.
For a piece that exists as an open 3D scan, see [scan](scan/README.md). Otherwise there are two routes. Use the relief route for anything carved on a wall, and
the statue route for anything seen from more than one side.

### Setting up

Python on the CPU, 16 GB of memory. Versions that work together: torch 2.16.0+cpu,
torchvision 0.29.2+cpu, transformers 5.27.1, diffusers 0.43.0, accelerate 1.16.0,
timm 1.0.32, safetensors 0.8.0, huggingface_hub 2.8.0, numpy 2.5.5, scipy 1.18.1,
scikit-image 0.26.0, opencv-python-headless 5.1.0.95, trimesh 5.2.6, embreex
4.4.0.post1, xatlas 0.0.11, fast-simplification 0.2.0, pillow 13.0.0.

Weights, all on Hugging Face, safetensors only, no remote code:

| For | Repository and file | Saved as |
|---|---|---|
| `trellis.py`, in `TRELLIS_CKPT` | `microsoft/TRELLIS.2-4B`, `ckpts/`: `ss_flow_img_dit_1_3B_64_bf16`, `slat_flow_img2shape_dit_1_3B_512_bf16`, `slat_flow_img2shape_dit_1_3B_1024_bf16`, `shape_dec_next_dc_f16c32_fp16` | same names |
| | `microsoft/TRELLIS-image-large`, `ckpts/ss_dec_conv3d_16l8_fp16` | `ssdec` |
| | `timm/vit_large_patch16_dinov3.lvd1689m`, `model` | `dino` |
| `paint.py`, in `KLEIN` | `black-forest-labs/FLUX.2-klein-4B`, the whole folder (15 GB) | |
| `sharpen.py`, `cut.py`, `relief.py` | `caidas/swin2SR-realworld-sr-x4-64-bsrgan-psnr`, `facebook/sam-vit-large`, `prs-eth/marigold-normals-v1-1` | the usual cache |

`paint.py` and `trellis.py` each want most of the memory and all four cores.
Run one at a time.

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

A cast that repeats needs no normal estimator, which reads fine low relief as
flat paper. Average the copies first, then cut the shadows out with a clean
edge. `bridge_casts.py` does this for the two casts of the bridge shops.

A frieze with figures in very high relief (arms free of the wall) wants the
statue route for each figure, or a relief with the free parts masked.

## Statues: about two hours each, mostly unattended

This is the route behind the Lambert mother and child, the first statue to hold
from every side. Simon on it: "I think this is the sort of quality we should be
aiming for all the statues in the entire simulation."

**The pass rule.** Look at plain clay from 12 sides, then the face, hands and
feet close up in raking light, then the same in the scene. One bad view fails
it. A 99% match with the photograph proves only the photograph's own side.

**What decides the result is a sharp picture.** From a blurred plate TRELLIS
gives a blurred body, and bending that mesh to the plate afterwards spoils the
face, hip and hands from the side. From a sharp photograph of a surviving cast
the first run is sound all round. So spend the time on finding the photograph.
If none exists, sharpen the plate and let `paint.py` restore the detail first.

1. **Cut out and even the tone.** `cut.py`, or a mask drawn by hand. Lift dark
   bronze, take out glare, and keep the outline smooth and clean: ragged edges
   come back as a rough hip and notched arms. Put the figure on a square canvas
   of about 1536, filling 92% of the height.
2. **One body at a time.** Two that touch melt together. Give each its own
   cut-out. Paint what the other body hid: rough it in by hand from nearby
   pixels, let `paint.py --mask` (STR 0.7 to 0.8) make it real, and put the
   photograph's own pixels back everywhere else.
3. **Build.** `trellis.py cut.png body.npz --res 512`, 5 to 10 minutes. 512 is
   enough here; 1024 mostly adds noise. Try two or three seeds and choose with
   `look.py` from 12 sides, not from the front.
4. **Mend.** `membrane.py` lays a smooth patch over a dent or a bump. Patch, do
   not blur: blurring the whole body gives the sanded look.
5. **Pose in the photograph.** `pose.py out.npz mother.npz mother.png child.npz
   child.png --yaw 0,0`. Each mesh is turned and scaled, never bent. 93% or more
   is right. Depth between bodies comes from contact: slide the smaller one
   until its feet stand on the base (`--slide`).
6. **Head and hands apart, at full resolution.** This is what makes a close-up
   hold. A face that is 80 pixels in the photograph gets a few hundred triangles
   from the body run, and no features.
   - Crop the photograph round the part, or render the coarse part with
     `soft.py` from the side that matters.
   - `paint.py` over all of it with STR 0.75: "close-up photograph of a pale
     stone sculpture...", with the pose, gaze, hair and fingers in words. 0.55
     changes nothing; at 0.8 it starts to invent, so check the result against
     every photograph. It has given us a cap instead of hair and a second thumb.
     Paint those out and run again.
   - `trellis.py` on that picture. A part often comes out lying down: `spin.py`
     finds which way round it is from the outline and the shading.
   - Fit it on the body: a head by outline and then closest points on neck and
     skull (`lambert/headfit.py`); a hand by four landmarks (`landmarks.py`),
     because closest points let a round arm spin. Stop an open arm with
     `plug.py`, or packing makes a glove of it.
7. **Join as distances, not as triangles.** `field.py` turns each closed skin
   into distances on one grid (step 0.0011 of the height). Blend a head or hand
   in over a short stretch of neck or wrist, take the smaller distance between
   bodies, round the base block, and draw one skin through zero.
   `lambert/asm.py` does the whole statue in about a minute and a half. A
   small local blur of the distances mends rough finger edges.
8. **Pack** with `pack.py x name --clean joined.npz --map 2048 --faces 39000`.
   `--clean` uses that file as it is, so delete an old one of the same name.
9. **Place.** `fit.py` against a registered plate, trying every facing. A cast
   and the garden copy, photographed from different spots, agree to about 85%.
10. **Judge.** 12 sides in the scene, then a fresh critic who sees only pictures.

`lambert/` holds the scripts as they were run for this statue. They carry its
own file names and numbers: read them as a worked example and copy what you need.

### What failed, so nobody tries it again

| Tried | What went wrong |
|---|---|
| Bending the mesh to the plate's outline (`plate.py`, `heal.py`) | Right from the front, ruined from the side |
| Several views at once in the coarse stage | Tangled limbs, a third arm |
| Both bodies from one cut-out | The child melts into her leg |
| Letting the image model redraw a face it can see | Another person's face |
| Hair with strong highlights in the input | A knob on the forehead |
| Closest-point fitting for a hand | It spins round the wrist |
| The photograph's light laid on as tone (`plate.py tone`) | Two suns, and a seam round the side |

## What to record

For every piece, in `research/sculpture.md`: photograph, artist if known,
licence, size and how it was found, and which parts are inferred. The side away
from the camera is always inferred on the statue route. The projection is
always inferred on the relief route unless a second view fixes it.
