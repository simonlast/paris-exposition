# Trees and planting

Stream C of [the realism plan](../../docs/history/REALISM.md). Before is on the left.

![Trees](planting/trees.jpg)
![Gardens](planting/gardens.jpg)

## Overgrown edges

![A47102S, before and after](planting/primavera.jpg)

Plate A47102S on the left, the earlier planting in the middle, the new on the right.
Pale pelargoniums break over both troughs of Primavera and creeper wraps the corner
columns. Tubs heap up and spill as in A47096S. Grass leans over the curbs. Crowns
have lobes, gaps and a skirt that hangs lower on one side, as in A45403 and A45526.

![A45403 and A45526 beside the scene](planting/cours.jpg)

Rows seen from the ground on the Cours-la-Reine are in [coursTrees.ts](../../src/plants/coursTrees.ts). The closed canopy seen from the air is in [canopy.ts](../../src/plants/canopy.ts).
Two trunks are measured in A45403. The rest are extrapolated. The avenue row is
clipped into a wall, as in A45526. The renders include
the pavilions of a separate branch.

## How it works

- Trees were remade in December 2026 with every leaf modelled. See [how the trees are made](../foliage/trees.md). The pictures above show the earlier crowns.
- [bedding.ts](../../src/plants/bedding.ts) grows beds, tubs and hedges leaf by leaf, with three lighter versions for distance.
- [gardens.ts](../../src/plants/gardens.ts) has `lawn`, `hedge`, `cone`, `globe`, `bush` and `flowerBed` for any plot, `mound` for tubs and urns, `ledge` for planted edges at any height, and `climber` and `pier` for creeper. Call them while laying out a garden. They follow `group()` and `within()`, so a turned building can use its own frame.

## Limits

- Tree heights still come from the photographs. Crowns above A73764X and A45587S are tested against the skyline read from the plates.
- Only Primavera and the Pomone roofs have climbers and overflowing borders so far.

## Cost

`npm run perf:check` against main at af352be passes. It estimates 15.5 to 26.3 ms
on the M5 in its six views, under the 28 ms limit. The esplanade adds 2.9 ms, a
warning, and the garden 0.8 ms. The other four stay level or get cheaper. These are
estimates from a software renderer, not frame rates on the Mac.
