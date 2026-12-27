# Chestnuts in shelves and hanging boughs

Simon, on A48013: "the real photo foliage looks way more lively and lush".

## Worked

- Naming what the plate does first. A bough hangs over the visitor on bare dark twigs that sink and turn up again. Leaves sit in tufts at their ends. Within one branch they run from nearly black to nearly white. Across the street (A48012) crowns are stacked shelves, bright on top and dark below.
- Growing the last two metres of every bough again, in `hang` of `tools/plants/grow.mjs`. Above 4.6 m shoots keep to level sheets that sink towards the rim, below it they hang. Three ways were judged blind against release 26 in five views. A new way came first in all five, and the mix of both won most often. A second judge preferred the finished trees in all four pictures.
- Lighting each leaf once. A leaf knows from `grow.mjs` how much of its crown stands in the sun's way, and the shadow map held the same crown again, so hardly any leaf was in the sun. `SUN_CLEAR` in `src/renderer/shadow.ts` starts the look-up outside the crown.
- A pale, waxy part in the sunlight that a leaf returns, in `src/treeCrown.ts` and `src/bedding.ts`. Lit leaves turn pale beside deep shade, as on every plate.
- Every leaf at its own size up to 70 m. Fewer and larger ones melt into plates. The street under the chestnuts draws 9% more triangles.
- One soft west wind with the flags, at about a third of the old movement, as Simon asked.

## Did not work

- Only level sheets: near the visitor they close to a black slab.
- Sheets with waves of 40 cm. From the side the shelves ran into each other.
- Yellow light through the leaves. It read as paper.

## Open

- Leaves nearest the eye still jump from dark to lime. The judge named that first.
- The shelves of A48012 are deeper than ours, and its young tree has a slim, pale trunk.
- Drawn without a graphics card, the view right under the row takes half as long again. A real Mac has to time it.
- Elms and the clipped avenue trees still grow the old way.
