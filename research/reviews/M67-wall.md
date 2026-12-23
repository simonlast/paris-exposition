# M67 · Pomone stair returns

[A47152S](../../public/photos/full/A47152S.jpg) and [A47153S](../../research/photographs/full/A47153S.jpg) show the western stepped line running across the corner from (763,1088) to (819,1151). On the opposite side four dots descend above the door. [M66](M66.md#paint-on-pomone) clipped the end of the western line and repeated its beginning there instead. The two October exposures are nearly coincident. Both informed the drawing, so the agreement below checks placement and gives little independent evidence for depth. [Evidence for applied decoration](../atlas/pomone.md#outer-wall-decoration) leaves both material and lustre uncertain.

## Following the corner

Measure along a face in hall coordinates using `x n.z − z n.x + phase`, where `n` is its outward unit normal. On the assembled model the west bevel projects 18.82 mm beyond the long return. Its back has a short exposed face 26.62 mm wide. Matching the surface distance at both joints gives phases of +1.42, −0.054 and −0.7932 m, modulo the 2.94 m repeat. The old −0.868 m phase missed the second joint by about 75 mm. That adjustment moves the other marks on this return too. The shape of the hidden joint follows the model.

The [generator](../../tools/pomoneGold.py) keeps the original 768 × 768 mask in red. Blue contains the stair field with the short stepped line removed. Green adds the western stroke. Alpha stores one minus half the eastern dot coverage. These are separate linear masks in one sample. The wall stays opaque and the texture upload keeps unpremultiplied RGB. Combining the two accents by taking the minimum of filtered fields left traces of their overlap at smaller mip levels. Distinct channels avoid this. The revised PNG is 277,917 bytes against 136,342, with unchanged decoded RGBA dimensions and draw count.

## Registered comparison

The [stroke check](../pomone-motifs.py) samples each path at one-pixel intervals in 2560 × 1900 A47152S coordinates. Entries below give the percentage within three pixels of a dark stroke. Nearby controls average two parallels 11 pixels away. The last row is an additional negative control along the erroneous M66 line at (1529,1078), (1539,1079), (1538,1089), (1551,1089), (1551,1100), (1567,1112). Its A47153S shift is (−7,+4). Real dots and grain give some support there.

| Path | A47152S | A47153S | M66 | M67 integrated |
| --- | ---: | ---: | ---: | ---: |
| West turn | 100.0 | 100.0 | 62.7 | 100.0 |
| West nearby controls | 15.5 | 14.5 | 28.2 | 15.9 |
| East entrance lower line | 94.1 | 94.1 | 100.0 | 100.0 |
| Unwanted eastern repeat | 15.4 | 15.4 | 66.2 | 4.6 |

All six previously scored eastern and wing paths retained their M66 scores. The integrated west turn and its nearby controls also match the first RGBA trial. The garden and front drum crops were pixel-identical to M66 in the isolated wall trial. The integrated build separately changes the [roof hedge](../atlas/pomone.md#hedge-below-the-high-windows). A six-pixel dash at (887,1128) had come from the next horizontal repeat. Limiting the western stroke to one panel reduced its peak local contrast from 15.6 to 6.2 levels, against 5.2 and 3.3 on the plates.

## Four eastern dots

Use the largest dark contrast in a 5 × 5 window at each centre. Subtract greyscale blurred at σ 1.1 pixels from the same image blurred at σ 6 pixels. Shift the eastern positions by (−7,+4) and the west dash by (−9,+5) on A47153S. Subtract (380,505) for the raw wall crop.

| Centre | A47152S | A47153S | First RGBA trial | M67 integrated |
| --- | ---: | ---: | ---: | ---: |
| (1542,1071) | 24.3 | 27.4 | 30.9 | 30.9 |
| (1553,1077) | 29.1 | 41.6 | 29.9 | 29.9 |
| (1564,1084) | 27.1 | 41.1 | 30.5 | 30.7 |
| (1576,1090) | 15.9 | 13.9 | 28.5 | 17.0 |

The fourth mark covers 10 pixels above half its own peak in a 9 × 9 window on both scans. The other three cover 12–16. Its contrast is 38–59% of the first three's mean. Reducing its estimated diameter from 42 to 37 mm and mask strength from 252 to 180 out of 255 brought the fourth mark from 13 to 10 pixels and from 94% to 56% of the mean in the integrated crop. Its absolute contrast remains a little high. Exposure and optical blur also influence these readings. The physical size and coverage remain estimates.

## Detail views

The 8× western comparison shows all four descending steps meeting the fan. The outer ticks and the extra fans on the return remain more distinct and regular than the two exposures suggest. The 10× eastern view separates the four dots from the lower chain. The adjacent spray on the glass stops short of the wall in the model, leaving a broader dark gap than in the plate. On foot the pattern reads across the turn, but the repeated fans and intersecting hairlines are conspicuous at close range. The June view gives weaker support for the number of complete fans across the garden wall.

## Reproduction

The [CPU test](../../tests/pomoneGlazing.test.mjs) checks both joints within 0.1 mm, actual first hits at the far western end, the individual dot centres and gaps in the field, including the lower repeat. Test walking stability separately.

```sh
node --test tests/pomoneGlazing.test.mjs
COMPARE_IDS=A47152S,A45587S COMPARE_DIR=.test/m67/raw node tools/compare.mjs --raw
.venv/bin/python research/pomone-motifs.py .test/m67/raw/A47152S-walls.png
npm run test:court-motion
```
