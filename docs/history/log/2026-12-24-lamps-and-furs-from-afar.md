# Lamps, furs and lit glass get simpler with distance too

24 December 2026 · Marquetry, Pont Alexandre III

Counted in software at 24 places along the walk through the fair (`tools/proof/census.js`). Heaviest for the eye: (212, -168) 17.6 million triangles, (-774, 158) 17.0, (254, -130) 16.5, (-64, 372) 16.3, all looking along the fair, more than half of it trees.

## Worked

- At those places some 0.9 million triangles were things that three.js draws whole however far away: the bronze of four large lamps 278,000, one fur 163,000, a lit ceiling 104,000, 28 small lamps 50,000, tulle, crystal, glass.
- **Lamps.** Their metal shared the finish of the small lamps, which fade between levels of detail, and what fades is never cut into pieces. In pieces nothing has to fade, so all metal keeps its plain finish (`src/renderer/alike.ts`), and the small lamps have their finest metal once, at all 28 places (`src/bridgeLights.ts`). The glass is still drawn whole, with its levels.
- **Finishes that cover part of a dot** (`alphaToCoverage`: furs, tulle) go into pieces if they cast no shadow. They hide nothing behind them, so they are not drawn first (`solid` in joined.ts).
- **Finishes without light** (`MeshBasicMaterial`) go into pieces like the others.
- `npm run check:walkup -- furs` and `-- ceiling` hold both against the whole shapes.

## Open

- Clear glass (some 200,000 triangles at the heaviest places: the lamps' lenses, cathedral glass) must be drawn from back to front, so it stays whole. So does crystal, which casts a shadow.
