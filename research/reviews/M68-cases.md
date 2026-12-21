# Pomone cases below the two front windows

Auguste Léon’s October views [A47152S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d0) and [A47153S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d1) resolve overlapping pointed silhouettes. The second exposure helps distinguish the edges from grain. Both are nearly frontal and give little independent evidence for depth, material or function.

## Registration and form

Using the 2560 × 1900 scans in `public/photos/full`, subtract Gaussian blurs of grayscale at σ 1.5 and 8 px. Search ±20 px in the second scan for peak normalized correlation with 250 × 280 rectangles in the first. West at (420,1240) shifts (−9,+6), r=.927. East at (1590,1230) shifts (−7,+4), r=.918. All coordinates below refer to A47152S from top left.

The east case has four slim upright edges near x1638, 1675, 1732 and 1774, with 1–3 px highlights. Faint paired diagonal strokes sit near the foot. The pale foot aligns with the landing at y1494–1496. The top runs near y1376 west and y1362 east. At approximately 125 and 136 px/m this suggests .95–.99 m. The model spans 1.420–2.388 m. Its narrower rear row rises about .64 m above the case and the front row .40–.42 m. The two outer peaks of each row lean apart slightly.

| Landmark | Plate estimate | Projected model |
| --- | --- | --- |
| East front, outer points | (1655,1308), (1754,1308) | (1654,1310), (1756,1309) |
| East rear, outer points | (1667,1277), (1738,1278) | (1670,1281), (1743,1280) |
| West front, outer points | (490,1326), (609,1325) | (488,1322), (573,1321) |
| West rear, outer points | (506,1296), (598,1300) | (513,1295), (575,1294) |

The western right edge is uncertain against a window division. Its 23–36 px discrepancy remains visible. The clearer east side supports broad faces with narrow edge folds. Three points per row, especially the rear centre, the returns and their depth are a symmetric interpretation. There is insufficient evidence to identify individual objects, flowers or lamps.

## Relative values

Convert to grayscale using Pillow L without linearizing. Divide each patch mean by the nearby wall mean at (1655,1248)–(1765,1274), excluding upper bounds. Shift both rectangles for A47153S. In a registered render use the same coordinates less the crop origin (380,505). These are contrast checks, not reflectances.

| East sample | Rectangle | A47152S | A47153S |
| --- | --- | ---: | ---: |
| Case | (1686,1380)–(1723,1431) | .718 | .673 |
| Front centre | (1689,1313)–(1711,1344) | .852 | .866 |
| Left rear | (1661,1280)–(1671,1295) | .935 | .931 |
| Right rear | (1734,1280)–(1742,1296) | .907 | .901 |

The folded trial produced .801 at the front centre and .932/.959 at the rear. Lightening the body from .743 to .824 reversed the first two values, so the darker body finish was retained. The wall finish also changed between trials. Direct sun still makes the folded edges conspicuous in walking views.

Run `node --test tests/pomoneGlazing.test.mjs` to check closed faces, twelve tips, the supporting cases and twenty-four grazing rays. The crests share the opaque lettering batch. The revision removes 840 triangles across both cases and adds no draw.

## Highlights and clearance

For the narrow upright returns, blur the grayscale image with a Gaussian of σ 0.7 px. Average each column over (1627,1382)–(1784,1457) and divide its 95th percentile across columns by the same unblurred wall mean above. The two plates give .883 and .845. The light returns and pale case reached 1.028. With the darker case, 12 mm returns in `0xc0b7a8` give .864 in the combined render, against .778 with the darker `0xaaa18f` alternative. This brackets the photographed highlights without identifying the metal.

Minimum triangle-to-triangle distances between neighbouring folds on each case are 20.91 mm in front and 1.72 mm behind. Each 18 mm shell begins at 2.369 m, seated 19 mm into the case. No separate crests share a face. The rear gap can disappear at walking distance, but there is no coincident surface to cause depth flicker there. This is a geometry check only.
