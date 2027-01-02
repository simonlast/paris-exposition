# Lawns draw only the blades that stand

A blade of grass has a rank, and lies down once the visitor is so far away that its rank is no longer needed. Beyond 4 m
only 13 in 100 stand. The lawns that are laid by hand were still drawn a plot at a time: as soon as the visitor came
within 4 m of one, all 3,400 blades of every tile of it were worked out, also of tiles 15 m away. The gardens of the
palaces have long chosen blades tile by tile (`src/plants/meadow.ts`).

- `src/plants/lawns.ts` does the same for every lawn: within 9 m of a plot each tile is drawn with the blades that can
  stand at its own distance. Farther off nothing changed, and pools still get whole plots.
- The rank is read from each blade, so uncut grass with its seed heads, which come last in the list, works too.
- What is laid out holds until the visitor has gone 30 cm.

The picture is the same by the shader's own sums. `tests/lawnBlades.test.mjs` checks on the real blades of both grasses,
from seven places, that each blade that stands is drawn, and once.

## The first try made the garden slower

Release 55.10 laid the tiles in meshes that joined the scene as one walked, as the gardens of the palaces do. Such meshes
are drawn by themselves, and there the blades are finished dot by dot. All that is joined from the start has its small
triangles finished at their corners. So the step that finds what shows got shorter by 1 ms at Moser's garden, and the
finishes, it seems, longer by 3 (the Mac mini, not yet taken apart). Now each form of grass has one set of tiles for each
of six distances, made with the scene and filled again. In a small scene in software, half as many triangles are worked
out, as many small ones are finished at their corners as before, and the picture differs by 0.07 of 255 on average.

The rule: what changes as one walks should be a set that is there from the start (`instanceMatrix.setUsage` other than
static, and a `boundingSphere` that holds all it may ever hold), never a mesh that comes later.
