# Statues and carvings from photographs

Never model a figure or a carving by hand from simple volumes. Take the form from
a photograph, bake it to files in `public/sculpture`, and place it in `src/kit/sculptureSites.ts`.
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
   If it looks flat, give Marigold the photograph at its raw tones and about 704
   pixels: evened tones, a blur or a white border read as a flat print. A group it
   never understands can be traced, lit, multiplied with the photograph and read
   again beside a piece it does (`tools/bernard/nantes.py`).
4. Pack it: `python tools/sculpture/panel.py out/panel.npz public/sculpture/name`.
   One photograph fixes the shape of the relief but not its full projection.
   Set `--depth` from an oblique view or the length of a cast shadow, and write
   down what you used. Too deep shows at once: smoky hollows the plate lacks.
   Then lay `panel-flat.png` over the stone as local tone, with broad unevenness
   divided out, as `acropole.py` does for the bridge cast.
5. Add a row to `sites`. The origin is the middle of the foot, on the wall. The
   panel faces +z at `facing: 0`.

A wall in several planes with figures on it, seen in two photographs, wants `splay.py`:
`python tools/sculpture/splay.py tools/sculpture/sides/west.json out/west.npz`. The JSON names
both pictures, their cameras, the plan of the wall, the outline of each figure and points marked
in both plates. The marks fix the depth. `hidden` outlines what only the near plate sees. The
pictures in the two files of the village church are paths on the machine that made them: fetch
the originals of A47901SX, A47906S, A47903S and A47904 again first. `panel.py --cut` keeps an
outline of its own instead of the full rectangle.

A cast that repeats needs no normal estimator, which reads fine low relief as
flat paper. Average the copies first, then cut the shadows out with a clean
edge. `bridge_casts.py` does this for the two casts of the bridge shops.

A frieze with figures in very high relief (arms free of the wall), seen from the
front only, is best cut as one field of heights that is closed at the back
(`behind` in `panel.py`). Outlines stay on the plate and no limb melts. The
Belgian front was made that way: [tools/belgium](../belgium/README.md).

If it is seen all round, each figure wants the statue route. The first Belgian
frieze, still in the side openings, was made that way:

- Redraw each figure alone from its piece of the plate, in the sculptor's own
  manner. Name that manner from a work of theirs that survives.
- `outline.py` cuts it from the dark ground in two seconds.
- `trellis.py --res 512` is enough at a distance of 10 m or more.
- `frieze.py` skins it, and stands it where its outline lies on the plate. Its
  skin is calmer than the one in `pack.py`, and it turns a figure that
  `trellis.py` made face the front back to the side the plate shows. A face looks out on the side that
  sees more sky, neighbours vote on it, and one Poisson solve goes through all.
  A seated figure that is open underneath closes well.
- `frieze.py ... rock` lays one ground under all of them. It reads the low parts
  of the packed figures (`under` in the plan), fills in between, and comes just
  far enough forward to swallow the slab that each figure brought along.
- Two figures that touch are drawn and shaped apart. The far arm of one simply
  passes behind the other.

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

**Name the hand before you model.** The shaping model pulls every figure towards
an average real body with a modern face. Simon saw it at once: "you kind of
reduced it to like a more generic looking human body". So before anything is
built, write down how this sculptor treats each form: head, hair, face, breasts,
waist, limbs, hands, child. Measure in the photograph: how much of the head is
hair above the hairline (that is the bow of the head), how wide a breast is and
where its lower edge falls, where the body creases. Look at the sculptor's other
works of the same years for the sides no photograph shows. That list is the
target, and a second test beside the pass rule: a fresh critic is asked "is this
the same artist's hand, or a generic body?" Generic fails, however good the
anatomy.

1. **Cut out, keeping the light and shade.** `cut.py`, or a mask drawn by hand.
   Lift dark bronze evenly (a gamma of about 0.55). Do not flatten the tone: the
   shading is where the sculptor's forms are, and a flattened picture comes back
   as a generic body. Keep the outline smooth and clean: ragged edges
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
7. **Bring back the sculptor's forms.** `lambert/lit.py` draws the mesh in the
   photograph's own frame under a like light, beside the photograph. Whatever
   differs there is wrong. Correct it in the distance grid, at positions picked
   in the photograph (`lambert/body.py`, `lambert/child.py`): broad blurs for
   plain limbs and planes, spheres joined softly above and crisply below for
   breasts, a sharp groove for a crease. Redraw the head with `paint.py` from the
   untouched photograph, without a mask, with the style spelled out in words.
   Check which way it faces: the model once turned it the wrong way, and the
   mirror image was right. A whole body redrawn this way came back as a shop
   mannequin: redraw only a head, and measure the rest. A redrawn child's head
   looked like a doll in the picture but held once it was shaped as plain stone
   and set on a round skull. Never redraw a child's body.
   Then `lambert/headpose.py` turns the shaped head until its own eyes, nose,
   mouth and chin fall on the photograph's.
   **Lay the outlines over each other before you judge style.** Draw the mesh's
   edge, inside and out, on the photograph (`amap.py` gives the mask). We tuned
   hair and face for hours while her head sat 26 mm too high (at a height of
   one metre), her shoulders 12 mm, and the child looked straight in where the
   bronze turns his head 40 degrees. Those three moves did more for the likeness
   than any surface work. An ear is a good compass for a head seen from behind.
   Then press folds and planes in as strokes drawn on the photograph
   (`lambert/planes.py`): points, width, depth. Keep them wide and shallow, let
   both ends die out, and blur each stroke a little, or they look drawn on.
   To turn a finished head, keep it as its own field (`lambert/headturn.py`).
8. **Hands and feet, finger by finger.** Shaped from a picture they come back as
   lumps, and a critic goes there first. Build them from capsules in the
   distance grid: `lambert/hand.py` takes a wrist, four knuckles and the three
   joints of each finger, `lambert/feet.py` a foot flat or standing on its ball,
   `lambert/fist.py` a child's fist. Read the places off the photograph. Keep
   fingers nearly as thick between the joints as at them, or they look bony, and
   bend every joint the same way. This took an hour and beat every shaped hand.
   First decide which side of the hand you see. We built her left hand with its
   back to the camera, and seven critics called it a knob. The lit strip in the
   1937 photograph was her thumb and the dark part the hollow of her palm: turned
   round, it fell on the photograph's outline at once (`lambert/hold.py`). Draw
   the outline over the photograph for one hand alone, enlarged, before you
   judge its fingers. Two hands that touch are built together, in one frame.
9. **Close the skin.** TRELLIS skins are double and full of fine cracks, more so
   the sharper the picture. Counting crossings then fails and leaves rough
   patches. `wrap.py` swells the points, keeps what outside air can reach and
   shrinks back, and it names and stops any leak you did not know of. An open
   bust needs a hull over its cut edges first. Sample the triangles, not only
   their corners: large flat ones leave gaps.
   **For a figure that comes out whole**, `solid.py raw-512.npz solid.npz .0024
   .0018` does this by itself: cells that hardly see the sky are
   inside. The last number closes pits in cloth and eyes. Then `pack.py x name
   --clean solid.npz`. Two minutes, and half the charts of packing the raw skin.
10. **Join as distances, not as triangles.** `field.py` turns each closed skin
   into distances on one grid (step 0.0011 of the height). Blend a head or hand
   in over a short stretch of neck or wrist, take the smaller distance between
   bodies, round the base block, and draw one skin through zero.
   `lambert/asm.py` does the whole statue in about three minutes, and `lambert/finish.py` repeats
   only the last touches in one. `lambert/fuller.py` then fills hollows and calms
   lumps in 25 seconds: keep every change wide and gentle (blur 4 to 7 thousandths
   of the height, fading over 60 to 80), or it leaves a seam at its own edge. A
   small local blur of the distances mends rough finger edges. When a new head
   bows differently from the body's first one, do not blend the two necks: cut
   both away and set a plain bent column between them, joined softly at each end
   (`lambert/asm.py`). Keep the distances exact for at least 20 cells there, or
   a soft join ends in a ledge.
11. **Pack** with `pack.py x name --clean joined.npz --map 2048 --faces 39000`.
   `--clean` uses that file as it is, so delete an old one of the same name.
12. **Place.** `fit.py` against a registered plate, trying every facing. A cast
   and the garden copy, photographed from different spots, agree to about 85%.
13. **Look at it alone, in its real stone.** `alone.mjs name picture.jpg` draws one
   statue with a sun and a sky in four seconds, against two to three minutes for
   the garden. Tune grain and weathering here. The stone in `src/kit/sculpture.ts`
   is shared by every statue, so check another one too.
14. **Judge.** 12 sides in the scene, then a fresh critic who sees only pictures.

`lambert/` holds the scripts as they were run for this statue. They carry its
own file names and numbers: read them as a worked example and copy what you need.

### The short way, for a figure seen from one side

Italy's two niche statues took one hour together, most of it waiting:
`paint.py` on the blurred crop with every limb and fold named in words, a look
beside the photograph, a masked second pass for any limb that moved, `cut.py`,
`trellis.py --res 512`, `solid.py`, `pack.py`. Use it for anything seen from
more than about ten metres. For a face or hand the visitor can walk up to, go on
with the steps above.

### A restored head on a whole figure

A whole figure gives a face only some 130 pixels, so the shape comes back bald
and blank. The garland figure of the decorators' court (`court/`) shows the way
round it, about two hours with the waiting:

1. Take the haze out of the cut-out first (local contrast, soft shoulders). A
   flat grey cut-out gives a blocky, faceted shape.
2. Shape the whole figure from the sharpened photograph. `solid.py`, then
   `camera.py` finds the photographer's place from the outline and `beside.py`
   shows both from there. Four per cent of outline error is a good shape.
3. Crop head and hand, restore only that crop with `paint.py`, shape it alone.
4. Find its camera too. Both looked at the same photograph, so one can be laid
   over the other (`court/lay.py`, `slide.py`), then joined on distances
   (`court/graft.py`).
5. Patterned carving, such as roses, comes out as cracked rock. Read each
   rose's place off the enlarged photograph and carve it (`court/roses.py`).

### What failed, so nobody tries it again

| Tried | What went wrong |
|---|---|
| Bending the mesh to the plate's outline (`plate.py`, `heal.py`) | Right from the front, ruined from the side |
| Several views at once in the coarse stage | Tangled limbs, a third arm |
| Both bodies from one cut-out | The child melts into her leg |
| Letting the image model redraw a face it can see | Another person's face |
| Calming a region strongly within a narrow edge | A belt at the waist, a crescent on the back |
| Pores 5 mm wide in the stone | Concrete. Under 3 mm and rare, it is stone |
| Hair with strong highlights in the input | A knob on the forehead |
| Closest-point fitting for a hand | It spins round the wrist |
| Flattening the photograph's light before shaping | A correct, generic body: the sculptor's forms were in that light |
| Redrawing her whole body as plaster | A shop mannequin |
| Smoothing the child's back to look "stylized" | A sack: the folds were in the photograph |
| The bronze's thin support under a raised heel | A stiletto in the garden light, so it is left out |
| Soft joins or rotations on clamped distances | Torn skirts round a skull; rebuild true distances first (`far` in `lambert/headturn.py`) |
| Narrow, deep strokes for folds | A belt and scars |
| Strong blurs on distances kept for only five cells | A wrist shrank to a stem |
| The photograph's light laid on as tone (`plate.py tone`) | Two suns, and a seam round the side |

## What to record

For every piece, in `research/sculpture.md`: photograph, artist if known,
licence, size and how it was found, and which parts are inferred. The side away
from the camera is always inferred on the statue route. The projection is
always inferred on the relief route unless a second view fixes it.

## The coarse shape

Every cast file holds two shapes. Beyond the `reach` of its site the coarse one is drawn, so it needs looking at as well. `python far.py --check` compares the outlines of the two for every cast; good ones score 0.95 or more. `python far.py <cast> --faces 6000` makes it again from the full one. Rock or hems folded flat can use up all the triangles and leave shards for the body.

## One photograph hides depth

A part restored on its own (a head, a hand) fits the photograph at any distance from the camera. **Choose that distance from the front view of the clay, not from the photograph:** head over the breastbone, neck between the shoulders, shoulders level. `court/graft.py` slides it along the line of sight. Draw 0°, 30°, 60°, -30°, -60° and 180° in clay after every step, and only then the photograph's side.
