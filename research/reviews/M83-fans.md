# Pomone · west sill and bevel

[Auguste Léon's first exposure](../../public/photos/full/A47152S.jpg) and [second exposure](../../research/photographs/full/A47153S.jpg) on 5 October 1925 show light and dark strokes on the same face. The [period material references](M79-plaster.md) support decorated plaster with some gold accents. They leave the pigment, sheen and exact technique unresolved. The present drawing changes the colour of the painted surface only. The bead courses, terrace, metal and glass remain separate. Neither painted fan needs raised metal.

## Above the west case

At x652–655 and y1189, 1196, 1204 and 1210 the light tips rise from the darker edge above the stepped line. Two more light strokes slant to the left near x635 y1199 and x641 y1205. The lower-right curl at x622–628 y1294–1302 is a separate feature. The right-hand window post obscures much of the corresponding upper area on the opposite face, so the new group appears only on the west. Do not continue it under the post. The upper traces and faint connections between tips are less certain than the tips themselves.

The fitted plane is at local Z10.135. Trace in centimetres from X−5.926, Y4.271, rightwards and downwards in the existing west chart. The three strongest outer tips are near (175.7,30.9), (177.5,36.8), (178.4,43.5). Signed G values below 128 make pale tips and above 128 make dark outlines. The change in isolation affects 3,557 G texels within columns 0–88 and rows 465–579. Neither the size of the atlas nor the shader changes for this correction. Tests use the real first hits, check two bare gaps and preserve an eastern interval. Reusing the old artwork fails the first added light check at (652,1189).

## On the inner bevel

The lower light rays diverge beside the dark teeth and do not meet at a single point. Both exposures also have brighter edges on two scallops above. The first trial made the clearest parts too uniform and strong. Reducing their width or weight gives a closer contrast despite a small decrease in correlation across the whole bevel. The lower edge under the first curl and the secondary turn near x787 y1353 are still cleaner and simpler than the records.

## Native checks

Run from the checkout root with [the comparison script](../pomone-fans.py).

```sh
.venv/bin/python research/pomone-fans.py "$BEFORE/A47152S-walls.png" "$AFTER/A47152S-walls.png"
node --test tests/pomoneGlazing.test.mjs
```

Use unscaled crops. In 53 read (x−9, y+5) at the western controls, (x−7, y+4) at the eastern. Subtract luminance blurred at six pixels from luminance blurred at 1.2 pixels. SD includes texture, emulsion and shadows. The two images confirm individual strokes but share a station. These are in-sample checks.

| Field, x/y inclusive–exclusive | Photo SD 52 / 53 | M82 correlation 52 / 53 | W2 correlation 52 / 53 | W2 SD |
| --- | --- | --- | --- | --- |
| West above case 610–662 / 1173–1235 | 3.34 / 3.95 | .136 / .130 | .418 / .458 | 2.87 |
| Tips 633–661 / 1180–1217 | 3.97 / 4.85 | −.018 / .061 | .507 / .589 | 3.73 |
| Opposite control 1775–1806 / 1145–1220 | 4.02 / 5.60 | .664 / .653 | .664 / .653 | 5.93 |
| Bevel 757–800 / 1227–1400 | 3.44 / 4.38 | .438 / .482 | .552 / .612 | 4.01 |
| Low rays 770–800 / 1369–1400 | 3.99 / 5.60 | .356 / .526 | .626 / .765 | 5.77 |

In W2 the first three tips on the west sill rise by 6.9, 6.9 and 7.6 levels. In the photographs the corresponding rises are 18.2, 11.8, 12.3 and 15.5, 18.0, 11.3. The agreement in spacing and sign is stronger than the fit of individual peaks. The bevel is now slightly strong and the sill still weak. A global contrast increase would aggravate the discrepancy on the bevel.
