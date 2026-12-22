# Materials that hold up close

How wood, wool and plaster are drawn, and how to use them on another building.

## Solid wood

`src/joinery.ts` builds things as a joiner would, from separate boards. The `oak` finish in `src/cours/materials.ts` draws them. It is one branch of the shared Cours program, so a new piece costs no shader program.

- `plank` is a sawn board with worn edges. `sawn` is a board with a cut outline. `whittled` is a post trimmed with a drawknife. `hollow` is one sunk pyramid. `parquet` lays blocks inside any convex shape.
- `f.board(axis, …)` cuts everything inside it from one piece of tree. Figure runs along the axis, end grain shows where the piece is sawn across, and no two boards repeat.
- `f.worn(0…1, …)` polishes what hands touch and dulls what they do not. 0.5 is neutral.
- `parquet` also gets a film of grit across its joints, scratches and blocks that lie a little uneven. Nothing on the floor of a public hall was clean.
- The paint colour is the colour of the wood. The scan only adds figure and pores. `tools/timber.py` packs it from a CC0 scan of oak.

## Veined marble

When a plate shows a wall square on, take its real veins. `tools/sevres_marble.py` turns the wall upright with the camera of the view and stores the distance to the edge of every vein, 2 mm to a pixel, beside a plain picture of the veins for afar. The shader in `src/south/sevresMarble.ts` keeps the edge sharp from any distance and adds grit, rust and hair veins that no plate can show. The same tool sews a sheet that repeats, for walls no plate shows.

## What made it look real, largest effect first

1. **The right object.** The pillars were too thick with the wrong cut, and the benches had their arches in the wrong place. No texture could have saved them. Measure on two photographs first.
2. **Separate parts.** One board to a part, each with its own grain, colour and a hair of gap.
3. **Light from one place.** Under a glass lantern every facet of a polished pillar must mirror either the opening or the dark room. Give the room a `lantern` in `src/bounceGrid.json`.
4. **Wear and dirt where they belong.** Bright seats and arm rests, dull corners, dark floor under a bench.

## Traps

- A thin wall lets slivers of sun through at joints and edges, because the shadow map is coarser than a board. Put one wall 16 cm thick behind it that turns the corners in one piece, and run `npm run check:leaks`.
- Boards of a wall must touch. Leave `bow` at 0 there.
- Tiny bevels far away sparkle. Keep them under 3 mm on dark wood.
- Never use `polygonOffset` with a factor for a thin layer on the ground. Seen edge-on it jumps in front of everything, as white dashes on dark walls along the horizon. Call `settle` in `src/renderer/settle.ts`.
- The software renderer in cloud containers places corners sixteen times coarser than a graphics card is expected to. A few such dashes remain in its pictures of the dark hall, probably for that reason. Nobody has checked this on a real card.
