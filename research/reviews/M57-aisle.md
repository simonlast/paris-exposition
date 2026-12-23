# M57 · Pomone aisle and summer trees

All ten scenes remain under review. These are local feature checks. No scene-level acceptance or performance waiver follows from them.

## Pomone

The [two October exposures](../atlas/pomone.md#chairs-seen-through-the-planting) resolve a lower course of planting behind the round chairs. Use the aisle crop of [A47152S](../../public/photos/full/A47152S.jpg), then [A47153S](../../research/photographs/full/A47153S.jpg) to check where the metal curves stop. The images show the same arrangement. They constrain little of its depth.

* The three fitted centres land within 1.2 native pixels. Five other marks on the upper bows miss by 1.5–7.9 px. The left back blends with the crossed folding chair in the scan. The two slatted backs farther from the lens still project low and wide. Pushing them into alignment at fixed height would put their feet in the planter.
* The [wire tests](../../tests/pomoneWire.test.mjs) use the actual transformed metal parts. The frames clear one another by at least 26 mm. Floor contact, intersecting supports, joined rim and dished seat all matter at eye height. [Slat checks](../../tests/pomoneSlats.test.mjs) also cast 16 rays through the staggered chairs. A separate inspection of assembled frames measured 117 mm between the front slatted chair and low border.
* The early seats showed false horizontal bands. Disabling shadows diagnosed the cause. Reusing the thin canvas shadow material on the sheet seats removed the bands while retaining their cast shadows. At (18.5, 99.4), yaw 126°, pitch −34°, 980 × 615, the green channel deviation across x755–811 y385–417 fell from 5.7 to 3.2 levels.
* The first reviewed assembly still looked suspended in shade. A [ground visibility chart](../../tools/aisleSky.mjs) closes that gap. Sky access under the seats is 76–85%, increasing from 54–56% at 2 cm from the long edge of the planter to 98% at 45 cm. The reverse garden image was identical before and after. The adjacent falloffs look a little soft.
* Planting follows a high left group and a smaller crest. The revised cup geometry has separate lobes and a raised centre. A centreline-only test missed floating cups on 14 of the first 16 heads. [Actual triangle contacts](../../tests/gardenContacts.mjs) caught neighbouring petals cutting through stalks. Staggering the upper growth and shortening the offsets at the fork resolved them. All 91 close heads now touch their own stalks. The stems over the soil still look too evenly spaced.

## Upper branches

The photographic target is the edge rising from behind the last vent in [A47102S](../../public/photos/full/A47102S.jpg). The [measurement script](../foliage/dome.py) now reports overlap and open sky as well as edge position. Use the same region, lens, thresholds and photo for all trials. The crop excludes most of the roof. Small roof and vent errors can still affect it.

| Dome trial | Edge RMS at .64, px | First rise % | Crest % | Shoulder % | Mask overlap % | Body sky % |
|---|---:|---:|---:|---:|---:|---:|
| Source | 0 | 82.93 | 94.98 | 69.51 | 100 | 1.27 |
| M56 | 23.72 | 42.65 | 90.58 | 64.33 | 66.94 | 4.50 |
| T3 | 15.92 | 62.44 | 85.51 | 72.99 | 71.05 | 10.74 |
| T6 | 16.31 | 62.16 | 88.38 | 65.65 | 71.91 | 8.62 |
| T6 with forked leader | 17.50 | 61.38 | 91.20 | 65.15 | 72.37 | 3.92 |

A more accurate edge can leave a clear hole in the body of the tree. A trial with 74.16% overlap did so well on one measure partly by exposing a solid triangular plane on the lower shoulder. We rejected it.

On steep shoots, a bend in the leaf surface could turn half a leaf group edge-on while the other half remained opaque. The [angular test](../foliage/fanProbe.mjs) checks both faces of each pair in the unscaled tree over 128 viewing directions. At the apex the number with one half at or below 34% and its partner at or above 80% retention fell from 169 of 2,048 to 1 of 2,176. The count includes repeated observations of the same faces. It cannot detect a flattened spray that stays opaque across its whole width.

The first forked version changed all three crown forms. A second reviewer caught long smeared leaves at the entrance. Retaining the original lateral folds on the two forms without the new fork recovered the distinct leaflets. In the entrance panel at x1140–1640 y500–850, pixels differing from the earlier entrance by over 15 RGB levels fell from 10,741 to 10 out of 175,000. The dome kept its improved interior. The long pointed wedge still visible from the eave occurs farther down the tree.

The [Seine](../../public/photos/full/A73764X.jpg) upper-edge RMS went from 7.21 to 7.17 pixels. The right opening is 36.46% against 36.94%. Body sky increased from 5.53% to 6.01% against 5.19%. The canopy remains too contrasty. The [garden reverse](../../public/photos/full/A45587S.jpg) has 14.83% body sky against 14.62%.

## Clipped standards

Long, narrow shoots stretched the leaf scans on 395 of 893 groups. The uppermost groups now span a shorter arc, with broader leaves on longer stalks. No group exceeds twice the tile aspect in the physical check. The total area of the unscaled triangles increased from 22.46 to 29.11 square units. This may add overdraw even with a fixed triangle count.

Pomone's combined outline is 416 × 338 against 420 × 340 pixels. Mean luma in the crop matches at 48.2. Fine contrast remains 4.4 against 2.1. On [Britain front](../../public/photos/full/A45534.jpg) the far standard is still about 35 luma levels brighter than the source, with an abrupt lower edge. Colour and light in the Autochrome are imperfect evidence.

## Review status

Component reviews only. The reviewer who made the slatted chairs assessed the rest of the aisle at 3.3 technical and 3.0 aesthetic out of 4, rising to 3.4 and 3.2 after the contact correction. The wire chair maker excluded that work and scored the flowers 3.2 and 3.0, the clipped trees 3.15 and 2.9, the slats and ground contact 3.2 and 3.05. The former all-tree fork scored 3.0 and 2.65 before the entrance correction. Confirmation of that correction is not a fresh whole-scene score. Keep all scenes open.

The reviewer reproduced the restored leaf tips after the fork correction. The narrow wedge at the eave is still obvious from below. The bright British crowns also need another study.

## Reproduction

Run `npm run test:canopy` followed by `.venv/bin/python research/foliage/dome.py .test/canopy`. Repeat with `light.py`, `islands.py`, `standards.py` and `skyline.py` for the other controls. Use `node research/foliage/fanProbe.mjs` for the face-pair analysis. Render the human links with `node tests/snapshots.mjs pomoneAisle pomoneBorder pomoneSeats pomoneSkirt primaveraFan` after building.

The original garden allowance stays below 52,000 triangles. It now uses 51,984. The two newly resolved folding chairs add 432, the wire chairs 5,580 and the low bed and plants 3,807. The complete district and bridge use 60,042,903 bytes of geometry after assembly, up 73,794 bytes from M56. The new ground chart is separate from this figure.

All ten comparisons were rendered. The largest increase in edge recall is 0.713 percentage points at Pomone front. Britain return lost 0.060 points. The first L’Acropole reference panel differed from the stored one. The scorer skipped its delta. Three fresh captures matched the baseline panel and all three returned zero change. Retain the original mismatch in the run history.

## Timing on the M5

Chrome Metal at 1925 × 1246. All three canopy routes passed with zero late callbacks. The wider motion run and the pass timing check failed. All limits remain in place.

| Walk | Completed fps | Callbacks over 25 ms | GPU p95 ms |
|---|---:|---:|---:|
| Under Pomone | 59.80 | 0 | 12.32 |
| Primavera | 59.85 | 0 | 11.76 |
| New aisle | 59.84 | 0 | 13.24 |
| DELZA backwards | 59.89 | 0 | 13.33 |
| Diagonal | 58.15 | 7 | 16.15 |
| Avenue | 58.68 | 5 | 14.52 |
| Crossing | 59.58 | 1 | 14.29 |
| River | 58.82 | 4 | 15.24 |
| Garden | 59.83 | 0 | 15.54 |

Avenue delays clustered in the opening 700 ms. Diagonal delays occurred after 2.1 s. Neither the scene median of 8.32 ms nor the contact median of 5.39 ms met its budget of 8 and 5 ms respectively. Do not equate separate WebGL timer sums with fenced frame time. Repeat the failing gestures and compare timing windows before attributing the losses to any single change.
