# Soft light in the air

The walk has one live sun and one small store of soft light: what comes from the sky, and what walls and ground throw back. Simon, 26 December 2026: "how can we get the live view to look as good as the comparisons and also very fast?" The comparisons are bare paint times light that was traced for every dot. The walk is the same paint times the live sun and this.

## Why in the air and not on the surfaces

[Light kept by the surfaces](light-on-surfaces.md) was more exact, and wrong for this fair. It took 80 to 160 MB around one spot, came in patches that changed under the visitor's eyes, left out whatever has no samples (grass, hedges, beds), and every new shape waited for a trace of half a day. Without the sun in it, light changes slowly from place to place. A cell of half a metre that knows from which side its light comes is enough for nearly all of it, and everything that stands in it has its light, whatever it is and however new.

Held against light traced for every dot, on the bridge at (3, -5) looking north-east: 94 of 100 dots are within half a stop and 87 within a quarter, and the colour is right to a tenth of a stop. What is missing is finer than a cell: the narrow gaps between posts and the grooves of the pillars. The shade on the screen (`src/renderer/contact.ts`) draws those.

## What a cell holds

Eight bytes: how bright and which colour the light is, whether the cell is known, where most of the light comes from, and how much bluer it is from above. A face takes `mean × (1 + 2 × way · normal)`, the first two bands of a sphere's harmonics. A dot asks half a cell before its face, or what lies behind the wall shines through.

Two bands cannot hold a whole sphere of light, so they are made to be right where somebody asks. For each cell the light on faces towards all six sides is traced, and each side counts as much as faces stand there that look that way. The ground has the light of the ground to a tenth of a stop, and undersides of arches are as dark as they should be. In a cell with a wall in it, the side of the street comes from places in the street and the other from the room behind, so rooms no longer make dark spots on walls.

A cell asks several places inside it. One inside a body mostly sees the backs of things or no light at all and counts for nothing, nor does one in a gap where nobody could look. Cells without any place that counts take the light of the nearest one that has. That mended black kerbs.

## Levels

| cells | kept                                                                    | on the card |
| ----- | ----------------------------------------------------------------------- | ----------- |
| 0.5 m | up to 12 m from where anybody stands, 1 m below their feet to 3.5 above | 80 m across |
| 1 m   | up to 40 m from there, to 24 m high                                     | 160 m       |
| 2 m   | everywhere, to 56 m high                                                | 320 m       |
| 8 m   | everywhere                                                              | all of it   |

A block is 32 cells along each side, and five by five blocks of each level lie around the visitor in one texture of 26 MB. Coarse ones come first and answer until the finer ones are there. Light may never change in one step, and a ring of better light around the visitor is seen at once. So a level reaches only as far as all of its blocks stand, and after a leap it is mixed in over four seconds, everywhere alike. `src/light/air.ts` does it.

## Making it

`[trace air of RUN]` in the message of a commit traces the shapes that the job `scene` of run RUN of `surfaces.yml` laid out, on eight machines. `[air squares 0,-64,64 …]` beside it takes only some squares of 64 m. The log of `join` says how large it came out. The cells are smoothed along the free ones around them (`smooth`), as the few rays of each leave clouds on the ground. By hand:

    python3 tools/light/air/air.py .test/layout/eyes.npy <file.npz> --square=0,-64,64
    python3 tools/light/air/air.py join public/light/air/<name> <file.npz> ...

The page draws with it at `?air=<name>`.

`[send air of RUN]` joins what a run traced and sends it to the bucket, beside the other light. The end of its log says the name, and `?air=<that>.light` draws with it from anywhere.
