# Soft light in the air

The walk has one live sun and one small store of soft light: what comes from the sky, and what walls and ground throw back. Simon, 26 December 2026: "how can we get the live view to look as good as the comparisons and also very fast?" The comparisons are bare paint times light that was traced for every dot. The walk is the same paint times the live sun and this.

## Why in the air and not on the surfaces

Two stores came before it. Cubes of 14 cm around every wall (release 48) were coarse where shapes are fine. Light kept by the surfaces themselves (release 54.2) was more exact, and wrong for this fair. It took 80 to 160 MB around one spot, came in patches that changed under the visitor's eyes, left out whatever has no samples (grass, hedges, beds), and every new shape waited for a trace of half a day. Without the sun in it, light changes slowly from place to place. A cell of half a metre that knows from which side its light comes is enough for nearly all of it, and everything that stands in it has its light, whatever it is and however new.

Held against light traced for every dot, on the bridge at (3, -5) looking north-east: 94 of 100 dots are within half a stop and 87 within a quarter, and the colour is right to a tenth of a stop. What is missing is finer than a cell: the narrow gaps between posts and the grooves of the pillars. The shade in corners (`src/renderer/hollows.ts`) draws those: one step for the whole picture, out of its own depth, that asks around each dot up to 45 cm, and takes away soft light only, never sun. Statues and carvings have no hollows of their own in the light any more. `?quality=1,hollows:0` leaves it out.

## What a cell holds

Eight bytes: how bright and which colour the light is, whether the cell is known, where most of the light comes from, and how much bluer it is from above. A face takes `mean × (1 + 2 × way · normal)`, the first two bands of a sphere's harmonics. A dot asks a whole cell before its face, so that only cells in front of it answer. At half a cell, as until 2 January 2027, a dark room made a black smudge over a shop on the bridge, and the day came through the walls of rooms (`npm run test:mirrors` keeps a wall of 10 cm).

Two bands cannot hold a whole sphere of light, so they are made to be right where somebody asks. For each cell the light on faces towards all six sides is traced, and each side counts as much as faces stand there that look that way. The ground has the light of the ground to a tenth of a stop, and undersides of arches are as dark as they should be. In a cell with a wall in it, the side of the street comes from places in the street and the other from the room behind, so rooms no longer make dark spots on walls.

A cell asks several places inside it. One inside a body mostly sees the backs of things or no light at all and counts for nothing, nor does one in a gap where nobody could look. Cells without any place that counts take the light of the nearest one that has. That mended black kerbs.

Cells with little light are asked a second time, with 16 places and 64 rays each as in rooms (`COVERED` in air.py). Under a roof most rays end on dark walls, and with 6 places of 24 rays cells beside each other differed by up to a stop: smoky smudges on the inner wall of Saint-Pons' arcade.

What ground and walls throw back is traced with the warm sun of the photographs. The walk's sun is whiter since 26 December 2026 (`walkSun`), so `softLight` takes half of the warmth back that is above white, and leaves the brightness.

## Levels

| cells | kept                                                                    | on the card |
| ----- | ----------------------------------------------------------------------- | ----------- |
| 0.5 m | up to 12 m from where anybody stands, 1 m below their feet to 3.5 above | 80 m across |
| 1 m   | up to 40 m from there, to 24 m high                                     | 160 m       |
| 2 m   | everywhere, to 56 m high                                                | 320 m       |
| 8 m   | everywhere                                                              | all of it   |

A block is 32 cells along each side, and five by five blocks of each level lie around the visitor in one texture of 26 MB. Coarse ones come first and answer until the finer ones are there. Light may never change in one step, and a ring of better light around the visitor is seen at once. So a level reaches only as far as all of its blocks stand, and is mixed in everywhere alike: over four seconds for whoever walks, over a quarter of a second for whoever has just landed, as a room has only the far too bright light of the coarse ones until then (`paceOf`). Until even those have come, the coarse cells around the visitor are darkened by as much as `src/baked/covered.json` says they are too bright there. **After every new trace, make that file anew**, or it does nothing: `node tools/light/air/covered.mjs <folder with both files of the light>`, once `src/baked/softLight.json` names the trace. `src/light/air.ts` does it.

That is only for a slow line. The light of a place is 1 to 2 MB in some ten requests, so it is fetched as soon as somebody sets out for it (`expectAir`), and that of the first place before the door opens. Then the first picture has it.

## Making it

`[trace air]` in the message of a commit writes down the fair as it stands and traces it on eight machines, and `[trace air of RUN]` takes the fair that run RUN wrote down. `[air squares 0,-64,64 …]` beside it takes only some squares of 64 m. The log of `join` says how large it came out. The cells are smoothed along the free ones around them (`smooth`), as the few rays of each leave clouds on the ground. By hand:

    python3 tools/light/air/air.py .test/layout/eyes.npy <file.npz> --square=0,-64,64
    python3 tools/light/air/air.py join public/light/air/<name> <file.npz> ...

The page draws with it at `?air=<name>`.

`[send air of RUN]` joins what a run traced and sends it to the bucket. The end of its log tells two names: the first draws from anywhere with `?air=<name>.light`, and both belong in `src/baked/softLight.json` once everybody shall have them.

`[send air of RUN with 176_-128_32,-576_-48_32 of OTHER]` lays the finest cells of those squares of run OTHER over the older trace, so a better corner needs no new trace of the fair.

`[lay air of RUN]` lays the small cells of a second trace of some squares over the light that `src/baked/softLight.json` names. A cell on a wall that stands aslant to the grid can by chance be asked only behind the wall. On Pomone's garden side (A45587S) four such cells held a thirtieth of the light of those over and under them, and each was a round dark spot of 60 cm on smooth plaster. A second trace alone cleared those and made a new one. But chance strikes one trace, and true shade shows in both: so the second counts, except where the first is over a stop brighter (`both`).

**Do not mend such cells from their neighbours.** That was tried on 28 December 2026: a dark cell between two bright ones of the same wall took their light. It cleared Pomone, but held against seven squares traced afresh, half of the 2,400 cells it changed became more than a stop and a half too bright. They were rightly dark, under sills, cornices and shelves.

## In rooms

Rooms have the light of the same cells as everything else. Until 2 January 2027 they had some volumes of their own (`tools/bounce.py`), which were traced with many more rays. When the page went over to the cells alone, the salon of the Collectionneur got a black cloud on one wall and a white-hot one beside it: few rays find the windows of a room, so neighbours differed by up to three times.

So the light of the 48 rooms was carried over from those volumes into the cells of half a metre, one metre and two, with nothing traced anew. A cell with its middle in a room has the light of that room on all six sides, every other keeps what the street gives it. The sides with a wall close behind them count nine times, as they are the ones that faces ask for. Where a wall stands aslant to the cells, those in its notches belong to the room too, but only if their middle is no farther out than a thin wall is thick, 30 cm. Without that, cells of 1 and 2 m reached through the front of Lalique's pavilion and left six sooty smudges outside. Farther out is measured from the room's true outline where that is known (`inside` in `src/baked/bounceGrid.json`), not from the box around it: the church steps in and out within its own. And in a notch only the sides that look into the room have its light, as what looks the other way stands in the street.

**Before a new trace of the fair** carry the rooms over again: their cells in the older store are better than what 16 places with 64 rays give. The volumes are still in `src/baked/bounce.bin`, and what read them in `git show 5616b3510:src/renderer/bounce.ts`.

What something smooth mirrors comes from these cells as well: the light that comes from that side. It is stored as what falls on a face, so a direction has a part in π of it. Water and glass without a mirror of their own forgot that until 2 January 2027 and were three times too bright, milky. Held against the fair drawn in all directions from 25 pools and panes, the sum is now within a fifth of the truth, and a single direction mostly within a factor of two. A second store with the light of the street did that before, which knew nothing of rooms and laid a pale film on the polished wood of the dining room.

## Leaves

A leaf turns in the wind and is thinner than any cell, so each tree has a small block of its own, 8 by 6 by 8 cells in the space of the tree itself (`tools/light/air/crowns.py`, `src/light/crowns.ts`): what a leaf there takes on both its sides, and how much of the sun gets past everything but its own crown.

Plants of beds and hedges read the cells of the air. Each also has a shade of its own, worked out when it grew (`hollow` in `src/plants/weave.ts`), and the cells hold most of that already. On 28 December 2026 the light on some 16,000 leaves and petals in sight was traced for thirteen plants in Moser's garden (A45406S), on both sides of each, and set against the cell it reads: leaves take .7 of it deep in a plant and 1.2 at the rim, petals about twice as much throughout. Leaves now follow that. Petals keep more shade of their own: as traced, four judges found the heads flat and milky.

## Holding it against the truth

`hold.py <folder> <NAME-light.npz>` mixes the finished files over their levels as the page does and tells how far each dot of a view is from light traced for that dot alone. Mind that the truth keeps the sky and what is thrown back apart, before the colours of the day are on them: a sum without `coloured` looks as if every wall were half a stop too bright.

## What else must agree

The stored light was right long before the picture was. Beside pictures with light traced for every dot, these were off:

- The eye. It took three seconds to open after a turn, so a place looked darker to somebody who came back to it. With the soft light it follows in a fraction of a second.
- Haze has a brightness of its own (`walkAir`), apart from that of the drawn sky (`walkSky`). When both shared one number, dark roofs 500 m off turned pale.
- Scans of plaster and the shade that the page finds on the screen both darken what the trace has already darkened. Only what is finer than a cell may be added.
- Light that isn't traced yet is nearly black under trees in this look. Never switch it on for a part of the fair.
- A single cell can lie badly by chance and be a stop darker than all those around it. `join` gives it their light (`alone` in air.py), or it is a smudge on a smooth wall.
- Shade came out 6 % too dark and too blue in 20 of 22 places against light traced for every dot. `softLight` in src/light/air.ts sets that right with one number per colour. Measure again after a new trace.
