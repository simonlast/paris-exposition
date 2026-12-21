# Trees and planting

Stream C of [the realism plan](../../REALISM.md). Before is on the left.

![Trees](planting/trees.jpg)
![Gardens](planting/gardens.jpg)

## How it works

- [grow.mjs](../../tools/plants/grow.mjs) grows two horse chestnuts and an elm offline. [treeMesh.ts](../../src/treeMesh.ts) turns them into bark, separate leaves, twigs and boughs.
- Eyes within 15 m of a crown see separate folded leaves. Twig sprays take over to 58 m and boughs beyond. Shoots trade places one at a time. The distances are in `levels` in [foliage.ts](../../src/foliage.ts). Lower them to cut cost.
- One spray of leaves serves every shoot of a near tree. A small texture holds the place of each shoot.
- [treeMaterial.ts](../../src/treeMaterial.ts) passes sun through the leaves, dims it by the depth of crown it crosses, and uses the sky access baked into each shoot.
- The sun map sees two shoots in three, so light falls in flecks beneath the trees.
- [gardens.ts](../../src/gardens.ts) has `lawn`, `hedge`, `cone`, `globe`, `bush` and `flowerBed` for any plot. Call them while laying out a garden.

## Limits

- The plan asked for octahedral impostors. The bough mesh costs about 1,300 triangles a tree, keeps its parallax and shades in the live sun, so there was nothing left for them to save.
- Tree heights still come from the photographs. Crowns above A73764X and A45587S are tested against the skyline read from the plates.
- Ivy is in the atlas but nothing climbs yet.

## Cost

`tools/perfCheck.mjs` compares this branch with main in a software renderer. Read
changes under about 15% as noise. Six of eight views moved by 2 ms or less in its
estimate for the M5. Those facing many plants rose: the garden from 29.5 to 37.4 ms,
the esplanade from 36.2 to 42.1 and the gallery trees from 38.9 to 49.3. The increase
is nearly all vertex work, which a software renderer overstates. Main itself is over
the 28 ms limit in five of the eight. Real timing on the M5 has not been done.
Planting adds 13 MB of geometry and about 73 MB of textures.
