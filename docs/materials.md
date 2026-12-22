# Materials that hold up close

How wood, wool and plaster are drawn, and how to use them on another building. Pale plaster walls have [their own page](pale-walls.md) once the Belgian branch is in.

## Solid wood

`src/joinery.ts` builds things as a joiner would, from separate boards. The `oak` finish in `src/cours/materials.ts` draws them. It is one branch of the shared Cours program, so a new piece costs no shader program.

- `plank` is a sawn board with worn edges. `sawn` is a board with a cut outline. `whittled` is a post trimmed with a drawknife. `hollow` is one sunk pyramid. `parquet` lays blocks inside any convex shape.
- `f.board(axis, …)` cuts everything inside it from one piece of tree. Figure runs along the axis, end grain shows where the piece is sawn across, and no two boards repeat.
- `f.worn(0…1, …)` polishes what hands touch and dulls what they do not. 0.5 is neutral.
- The paint colour is the colour of the wood. The scan only adds figure and pores. `tools/timber.py` packs it from a CC0 scan of oak.

## What made it look real, largest effect first

1. **The right object.** The pillars were too thick with the wrong cut, and the benches had their arches in the wrong place. No texture could have saved them. Measure on two photographs first.
2. **Separate parts.** One board to a part, each with its own grain, colour and a hair of gap.
3. **Light from one place.** Under a glass lantern every facet of a polished pillar must mirror either the opening or the dark room. Give the room a `lantern` in `src/bounceGrid.json`.
4. **Wear and dirt where they belong.** Bright seats and arm rests, dull corners, dark floor under a bench.

## Traps

- A thin wall lets slivers of sun through at joints and edges, because the shadow map is coarser than a board. Put a second wall 10 cm behind it.
- Boards of a wall must touch. Leave `bow` at 0 there.
- Tiny bevels far away sparkle. Keep them under 3 mm on dark wood.
