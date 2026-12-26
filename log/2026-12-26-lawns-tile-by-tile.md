# Lawns draw only the blades that stand

A blade of grass has a rank, and lies down once the visitor is so far away that its rank is no longer needed. Beyond 4 m
only 13 in 100 stand. The lawns that are laid by hand were still drawn a plot at a time: as soon as the visitor came
within 4 m of one, all 3,400 blades of every tile of it were worked out, also of tiles 15 m away. The gardens of the
palaces have long chosen blades tile by tile (`src/plants/meadow.ts`).

- `src/plants/lawns.ts` does the same for every lawn: within 9 m of a plot each tile is drawn with the blades that can
  stand at its own distance, by quarter of the compass. Farther off nothing changed.
- The rank is read from each blade, so uncut grass with its seed heads, which come last in the list, works too.
- What is laid out holds until the visitor has gone 30 cm. `rounds` in `meadow.ts` does that for both.

The picture is the same by the shader's own sums. `tests/lawnBlades.test.mjs` checks on the real blades of both grasses,
from seven places, that each blade that stands is drawn, and once.
