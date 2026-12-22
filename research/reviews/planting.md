# Trees and planting

Stream C of [the realism plan](../../REALISM.md). Before is on the left.

![Trees](planting/trees.jpg)
![Gardens](planting/gardens.jpg)

## Overgrown edges

![A47102S, before and after](planting/primavera.jpg)

Plate A47102S on the left, the earlier planting in the middle, the new on the right.
Pale pelargoniums break over both troughs of Primavera and creeper wraps the corner
columns. Tubs heap up and spill as in A47096S. Grass leans over the curbs. Crowns
have lobes, gaps and a skirt that hangs lower on one side, as in A45403 and A45526.

![A45403 and A45526 beside the scene](planting/cours.jpg)

Two rows of 29 chestnuts now line the Cours-la-Reine ([coursTrees.ts](../../src/coursTrees.ts)).
Two trunks are measured in A45403. The rest are extrapolated. The avenue row is
clipped into a wall in A45526, which the scene does not show yet. The renders include
the pavilions of a separate branch.

## How it works

- [grow.mjs](../../tools/plants/grow.mjs) grows two horse chestnuts and an elm offline. [treeMesh.ts](../../src/treeMesh.ts) turns them into bark, separate leaves, twigs and boughs.
- Eyes within 15 m of a crown see separate folded leaves. Twig sprays take over to 58 m and boughs beyond. Shoots trade places one at a time. The distances are in `levels` in [foliage.ts](../../src/foliage.ts). Lower them to cut cost.
- One spray of leaves serves every shoot of a near tree. A small texture holds the place of each shoot.
- [treeMaterial.ts](../../src/treeMaterial.ts) passes sun through the leaves, dims it by the depth of crown it crosses, and uses the sky access baked into each shoot.
- The sun map sees two shoots in three, so light falls in flecks beneath the trees.
- [gardens.ts](../../src/gardens.ts) has `lawn`, `hedge`, `cone`, `globe`, `bush` and `flowerBed` for any plot, `mound` for tubs and urns, `ledge` for planted edges at any height, and `climber` and `pier` for creeper. Call them while laying out a garden. They follow `group()` and `within()`, so a turned building can use its own frame.

## Limits

- The plan asked for octahedral impostors. The bough mesh costs about 1,300 triangles a tree, keeps its parallax and shades in the live sun, so there was nothing left for them to save.
- Tree heights still come from the photographs. Crowns above A73764X and A45587S are tested against the skyline read from the plates.
- Only Primavera and the Pomone roofs have climbers and overflowing borders so far.

## Cost

`npm run perf:check` against main at 52055af passes. It estimates 15 to 24 ms
on the M5 in its six views, under the 28 ms limit. The garden adds 2.0 ms and the
Cours-la-Reine quay 3.1 ms, which it flags as a warning. Three views get slightly
cheaper. These are estimates from a software renderer, not frame rates on the Mac.
Geometry grows by 8 MB and textures by 73 MB.
