# Pomone · eye above E and left fan

**Prefer F6 for these two groups. Maker marks 3.2/4 technical, 3.0/4 visual.** The turned fluting and complete left cup are legible from the steps. The high eye is still too open below the fork. In the matched detail its ridges have twice the contrast observed in the photographs. The broad reflection above and below that group remains unresolved.

## Trace

Auguste Léon’s [A47152S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d0) and [A47153S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d1) show a compact group beneath the high bow. Coordinates in centimetres from the top left on the 534 × 435 cm chart in `research/pomone-score.py`. Both exposures informed this fit. Their near-coincident viewpoints cannot establish cut depth.

* From x338 to 372 nine nearly upright marks extend down to a dark field. A diagonal and two almost horizontal strokes turn the left end. Inside, a fork near (348.5,57) points right. The name “eye” describes the shape only.
* Across the heart, seven parallel slants sweep from (162.5,114.5) to (184,120.5). The low edge rises to the right. The pale downward point at (178.5,98) lies inside the same broad dark shape. The upper ends of the four chips beyond the divider are approximate. The former double row crossed the divider and competed with the tip.
* There is insufficient evidence for a second concentric outline above the first O. Leave that region intact.

## Attempts and limitations

E1 had six reversed faces at the elbows. E5 corrected them but its lower skirt caught light where the scan shows a hollow. Flattening the cup in E6 made that discrepancy worse. E10 used the same narrow cut profiles, left the lower edge open and extended the last tip rightward. F1 added the opposite fan. F3 rounded its cheek to clear the adjacent spray. F4's wider shoulders crowded the highlights. F6 retains F3’s narrower folds, refits the four upper chips and raises the right hub one centimetre to keep it within the original 4 cm registration bound. A separate crease profile failed the first-hit check.

The new cuts use existing glass and relief classes. No optics, draw, pane or leading changes. The assembly drops from 49,995 to 49,963 triangles. The two new groups clear the metal by 23.1 and 18.7 mm respectively at the closest mesh points. Pre-existing intersections at the unrelated (164.5,74) bead and near (207,116) remain. Looking up and from across the steps, the upper turn is easier to separate from the arch. The left interior is rather smooth and its shoulder remains angular. Stills do not establish movement stability.

## Repeatable checks

Run `node --test tests/pomoneGlazing.test.mjs` and capture the 1280 × 950 detail at x900 y690 w640 h475 on A47152S. Use `python3 research/pomone-score.py --layers old.png new.png` and `python3 research/pomone-score.py --against old.png new.png`. The nine regional checks pass. Existing contrast warnings persist on the central spray and shoulder. Values below are signed ridge agreement at σ = 1.4 / 3.2 / 7 cm.

| Region | M49 | E5 | F6 |
|---|---|---|---|
| Full | .233 / .364 / .466 | .233 / .363 / .462 | .237 / .367 / .467 |
| High right | .035 / .197 / .688 | .048 / .142 / .491 | .119 / .175 / .629 |
| Left of heart | .353 / .637 / .752 | .353 / .637 / .752 | .355 / .637 / .763 |
| Lower twins | .704 / .858 / .821 | .704 / .858 / .821 | .704 / .858 / .821 |
| Name | .341 / .324 / .450 | .341 / .324 / .450 | .341 / .324 / .450 |

Use the first 19 axes from the upper fans and cups test. Rectify grayscale at two samples/cm with the bicubic charts above. Smooth at σ0.475 cm. Sample at nine equal stations 10% through 90%, with pixel centres at (2x−0.5, 2y−0.5). Subtract the mean at ±1.5–2.4 cm from that at ±0.30 cm, in increments of 0.15 cm. Count positive axes and take the median across axes. These are display levels and a fitting diagnostic.

| Group | A47152S | A47153S | M49 | F6 |
|---|---:|---:|---:|---:|
| Upper | 12 / +12.7 | 12 / +13.1 | 6 / −0.5 | 12 / +26.6 |
| Left | 7 / +22.8 | 7 / +22.9 | 5 / +8.9 | 7 / +21.7 |
