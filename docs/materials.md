# Materials that hold up close

How wood, wool and plaster are drawn, and how to use them on another building.

## Stone, cement and plaster: the shared method

Found at the Sèvres arch on 22 December 2026 after Simon said that everything "feels a bit 3d and fake". Two blind judges preferred it to the live version: 10 and 12 of 15 views, with one lost each time. Most of it reaches every building without any work.

**Why it looked 3D.** The patterns were computed, so no surface had grit. Steps and walls were one piece without joints. Stains were painted on a coarse mesh and came out as smudges. One soft plaster picture lay slantwise over every curved, reeded or carved form at the fair.

**What every building now gets** from one packed scan, `public/south/stone-scans.webp` (`tools/stone_scans.py`, all CC0):

- Boxes in plaster and the finishes `coat` and `cast` (`src/renderer/facade.ts`), and all forms with their own paint (`src/renderer/paintedStone.ts`): pores and grit with their height, slow stains, waves of the float, mended patches, rain, mud and a dark line at the foot. Nicked corners on boxes. Bright paint takes little of it.

**What a builder adds:**

1. **Joints.** Cut the form into the pieces the photograph shows. `jointed(sheet, at)` in `southKit.ts` counts the pieces across and up. Name the template `jointed …`. The shader draws a crisp joint of uneven width and gives each piece its own tone and its own part of the scan. Never paint a joint on the mesh, and never cut it as a thin groove: both blur or sparkle.
2. **Flutes and small studs** closer than about 5 cm: the same call with a negative last number. Shapes that fine glitter and form rings.
3. **White cast cement:** wrap boxes in `finish('cast', …)`.
4. **Clean paint.** Keep only the colour, and slow changes over metres. Leave out painted noise, streaks and joints.
5. **A stone with a pattern of its own:** trace the pattern from a plate and lay it over a scan of a similar stone, as `sevresMarble.ts` does. Give a vein a dark outline, a bright skin and a darker heart.

`stoneSkin` in `src/renderer/scans.ts` does steps 2 to 4 for any shader: grain and its relief, stains, waves of the float, rain threads, the muddy foot, and shine that changes from spot to spot. The painted forms and the `Form` pavilions (`plaster`, `stone`, `stucco`, `roughcast` in `src/places/cours/materials.ts`) both call it. `wornEdge` finds the arrises of a `Form` box from how fast the normal turns there, lightens them and breaks small chips out. `scanStone` hides the repeat of the scan.

**Tried and dropped:** rain threads all over a wall, which read as planks. Tones that differ much from slab to slab, which read as a chequerboard. Vertical joints in the arch: A45501S shows level ones at each step. Clouds a hand wide in strong rust, which read as corroded iron.

**Still open:** corners and vase carving look too regular at arm's length, and large white walls a little too even from afar.

## Solid wood

`src/kit/joinery.ts` builds things as a joiner would, from separate boards. The `oak` finish in `src/places/cours/materials.ts` draws them. It is one branch of the shared Cours program, so a new piece costs no shader program.

- `plank` is a sawn board with worn edges. `sawn` is a board with a cut outline. `whittled` is a post trimmed with a drawknife. `hollow` is one sunk pyramid. `parquet` lays blocks inside any convex shape.
- `f.board(axis, …)` cuts everything inside it from one piece of tree. Figure runs along the axis, end grain shows where the piece is sawn across, and no two boards repeat.
- `f.worn(0…1, …)` polishes what hands touch and dulls what they do not. 0.5 is neutral.
- `parquet` also gets a film of grit across its joints, scratches and blocks that lie a little uneven. Nothing on the floor of a public hall was clean.
- The paint colour is the colour of the wood. The scan only adds figure and pores. `tools/timber.py` packs it from a CC0 scan of oak.

## Veined marble

When a plate shows a wall square on, take its real veins. `tools/sevres_marble.py` turns the wall upright with the camera of the view and stores the distance to the edge of every vein, 2 mm to a pixel, beside a plain picture of the veins for afar. The shader in `src/places/south/sevresMarble.ts` keeps the edge sharp from any distance and adds grit, rust and hair veins that no plate can show. The same tool sews a sheet that repeats, for walls no plate shows.

A pattern that melts with distance ends in its own average, and melts by how many of its own repeats a dot spans. Otherwise the edge between pattern and plain tone lies across the surface and wanders with every step, as on [the bowls of Sèvres](history/log/2026-12-29-flutes-that-keep-their-shade.md).

**Threads too fine for the plate.** `tools/marble_threads.py` lays them between the drifts a plate does show. Use it only where the plate has drifts and no pattern: where the plate shows the pattern, as on the post of A46160, two judges preferred the tracing.

**More of the same stone than the plate shows.** Don't sew a sheet from pieces of a traced face and shrink it: every piece returns, and the veins turn into worms. Read the sizes and the lie of the veins from the plates and lay new ones by those rules, as `shells` in `tools/sevres_marble.py` does. Compare the drawn sheet with the tracing at the same scale before looking at the scene. Then measure red over blue, brightness and spread of the stone beside the plate: ours was a third too red and half as bright, and no judge had said so. About half of the veins are solid; an even rim round a hollow middle reads as a sticker.

**Marble that comes from a photograph.** Up close its pixels show. Don't sharpen the picture: move the threshold between its dark and pale parts by the flecks of the scan, as `mirrorStreet` in `src/places/south/galleryPolish.ts` does for the French gallery. Turn slabs over, never mirror them.

## Worn edges

No arris of 1925 was a razor. `softSlab` in `src/kit/southKit.ts` is a slab with edges rounded by 8 mm: the normal turns over the rounding, so the edge catches a line of light. It has 44 triangles, so use it for what is seen from close by.

## Brick

`brickMaterial` in `src/renderer/brick.ts` draws brickwork brick by brick from its place in the world, with sunk joints and no repeating picture. Measure the course height and the tones on a plate first. Roubaix: 64.5 mm a course.

## What made it look real, largest effect first

1. **The right object.** The pillars were too thick with the wrong cut, and the benches had their arches in the wrong place. No texture could have saved them. Measure on two photographs first.
2. **Separate parts.** One board to a part, each with its own grain, colour and a hair of gap.
3. **Light from one place.** Under a glass lantern every facet of a polished pillar must mirror either the opening or the dark room. Give the room a `lantern` in `src/baked/bounceGrid.json`.
4. **Wear and dirt where they belong.** Bright seats and arm rests, dull corners, dark floor under a bench.

## Traps

- A thin wall lets slivers of sun through at joints and edges, because the shadow map is coarser than a board. Put one wall 16 cm thick behind it that turns the corners in one piece, and run `python3 tools/light/leaks.py --check`.
- Boards of a wall must touch. Leave `bow` at 0 there.
- Tiny bevels far away sparkle. Keep them under 3 mm on dark wood.
- Never use `polygonOffset` with a factor for a thin layer on the ground. Seen edge-on it jumps in front of everything, as white dashes on dark walls along the horizon. Call `settle` in `src/renderer/settle.ts`.
- The software renderer in cloud containers places corners sixteen times coarser than a graphics card is expected to. A few such dashes remain in its pictures of the dark hall, probably for that reason. Nobody has checked this on a real card.

## At most 15 pictures in one material

Graphics cards of a Mac let a fragment shader read 16 pictures and refuse the whole material beyond that, so it vanishes. Ours stop at 15. Every lit surface starts with eight: the site map, sky and bounce (5), the sky reflection and its table (2), and the sun's shadow (1 or 2 with `sunDepth`). That leaves six or seven for the surface.

- `node tools/pictures.mjs` draws the scene from many places, counts, and fails above 15. Run it after adding a sampler. `-- --all` lists every material.
- Full today, at 15: the ground, the park ground, the lettered floor, and stone with `sunDepth` or with carving. The `Form` finishes have 13. Add nothing to a full one without taking a picture out.
- To share: put single-channel data into the free channels of a picture that is already bound. The stone scan holds four things. Of `wear` only the green channel is read, so it has room. Shade (`aoMap`) and roughness of one stone could be one picture, which would free one in most of the full materials.

## Old gilding and bronze

`agedGilt` in `src/renderer/agedMetal.ts` is leaf after twenty-five winters: bare leaf where rain washes it, a dull film elsewhere, grey dust on what faces the sky, soot in hollows and underneath. The four groups on the bridge and their plinths use it. The garlands and the shield take its two colours in `src/places/bridge/bridgeIron.ts` and `src/places/bridge/bridgeKey.ts`.

- Measure gilding against the sky or the stone beside it, not by eye. In the sun of A73764X the figures are .53 to .72 as bright as the sky, .44 in the hollows; red over blue is 1.2 to 1.4 against the sky, where today's gold is above 2. In the shade of A73765X they are .3 to .45, and still brown underneath and grey on top.
- One even colour with much metal goes black against a bright sky, because it only mirrors what is behind you. Dust and film scatter light, and that keeps the form readable.
- A gilt relief in stone (`courtGilt`) is stone washed with gold: .7 as bright as its stone in A47122S.

## Slates and other fine courses

A roof of slates laid one by one breaks into rings from afar. Give the shape a name that begins `coursed` and it melts into the mean of its paint where a course is finer than a pixel (`paintedCourses` in `src/kit/kit.ts`). Give the narrow side of each piece the normal of its face.

## A reflection worked out in a shader

Add it after `#include <aomap_fragment>`. The traced light of a room or porch multiplies everything specular there, which dims and tints a mirror picture that is already complete (`streetSeen` in `src/places/south/galleryPolish.ts`).

**Limewashed brick.** `brickwork` in `src/places/albert/tisserand.ts` with `washed` lays rough bricks under many coats: one white for all, slow clouds of 3 %, joints closed with wash for about three quarters of their length and dark elsewhere, courses that waver by a few millimetres. Bricks of different greys were what gave the old wall away.
