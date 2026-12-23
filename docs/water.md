# Pools and still water

The 1925 plates show small pools as almost black water that mirrors trees and walls, still as glass, under a thin dark rim. Near your feet you see through it to a silty bottom. A45677, A45691 and A47088S show it best.

## Use it

- A rectangular basin: `stillWater(width, depth, { corner, sunk })` from `src/cours/pool.ts`. `sunk` is how far the water stands below the rim. `tiles` lays a tiled floor under clear water.
- Any other shape: name the group or mesh `glazed-water of …`, spelled that way, in a dark colour near 0x1a211b. The kit gives it the water and registers it for a mirror. Named `glazed water`, with a space, it is painted glass, flat and blue.
- Everything outside the pools, the fountains and the river is dry. Only the wall under the rim is wet.
- Don't paint the mirror, and don't draw the scene a second time for it.

## How it works

Within 38 m of a pool, `src/renderer/around.ts` looks around once from 30 cm above the water and keeps what it saw with its distances. Every pixel of the water follows its mirrored ray through that picture, with long strides where a small map says the air is empty and short steps near things. So the mirror is right from every side, and standing at a pool costs no drawing. The pictures are made one side every third frame while you walk, and all at once for a photograph. Two pools can have a mirror at a time.

A second picture leaves out what stands within 2.9 m of the rim. The ray changes over to it when it passes behind an urn or a flower pot.

`src/renderer/water.ts` holds the look: how much comes back at each angle, the bottom, the murk, and a breath of wind now and then.

## Traps

- Judge the mirror close up along pillars and urns. Teeth there mean steps that are too long.
- The picture knows only the first thing in each direction. What hides behind an urn comes from the second picture, and what hides behind that is stretched.
- Rays ignore whatever is lower than 10 cm above the water, because that is the paving. In the middle of a round or square basin the limit is 3 cm, so a pillar in the water touches its mirror image. A basin of an odd shape keeps 10 cm.
- One place cannot see a pillar all round, and half its mirror image is lost. Put `pillar` in the name, `glazed-water round a pillar`. Then the second picture is taken from across it, instead of without the rim.
- Plants that sway stand still in the mirror.
- The bottom gets bright quickly in the sun. In the plates it is hardly there.
- The mirror has to follow the sun: the pictures are made again when the light changes.
