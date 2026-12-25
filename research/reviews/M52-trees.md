# Summer foliage · M52

[Previous study](M50-crowns.md) · [Source regions](../foliage/light.py) · [Tree build](../../src/plants/foliage.ts) · [Motion test](../../tests/canopy.mjs)

## What changed

The dense texture occupied 69 of the 73 permanent sprays in each tree. Equal left and right growth made branches resemble balls. The new core has a tapering upper shoot and unequal lateral fans. Their lift varies with the fork, and the highest sprays have shorter neighbours below. The fine layer has shorter outer twigs with different inclinations on the two sides. None of the trees moved. The same approach runs across the district.

Nine leaves from [ambientCG Leaf Set 024](https://ambientcg.com/view?id=LeafSet024), a [CC0](https://docs.ambientcg.com/license/) surface photogrammetry set, populate the two finer atlas regions. The base of each stem is measured from the opacity channel. Rotation and foreshortening pivot there. A thin midrib gradient approximates the tonal change across a folded leaf. Trilinear filtering and colour beneath transparent edges protect the cutouts at distance. The sky reflection term uses the current indirect irradiance, the viewing angle and crown exposure. It also reaches smaller plants sharing this material. The bark and the dense, distant silhouette are still procedural. The species, density, pigment and exact branches are interpretations.

Rebuild offline from the project root. The generator checks the archive digest. The site loads only the finished 1024² PNG, now 290,145 bytes, up 8,322 bytes. No extra runtime texture, geometry or pass.

```sh
mkdir -p .test
curl -fL 'https://ambientcg.com/get?file=LeafSet024_2K-PNG.zip' -o .test/LeafSet024.zip
# The importer was replaced in 2026. See research/foliage/scans.md.
PYTHON=.venv/bin/python node tools/probe.mjs
PYTHON=.venv/bin/python node tools/probe.mjs --check
npm run test:canopy
.venv/bin/python research/foliage/light.py .test/canopy
```

## Plate observations

Values below come from the paired JPEGs produced by the same script on both revisions. Each cell gives photograph / M51 / M52 in percent. The first column measures local contrast in blue. The other columns count brighter pixels after smoothing, with a threshold relative to each frame's own dark leaves and sky. They can also count bright walls or glints. Neither a colour calibration nor an exact mask.

| Native crop | Contrast | Body sky | Outer sky | Body sky at stricter threshold |
|---|---|---|---|---|
| Pomone garden A45587S | 44.55 / 62.65 / 55.82 | 14.62 / 13.90 / 14.54 | 45.88 / 47.66 / 49.63 | 8.54 / 12.02 / 11.85 |
| Primavera entrance A47102S | 61.08 / 71.25 / 66.25 | 7.66 / 8.59 / 9.28 | 57.48 / 50.94 / 51.60 | 5.67 / 7.52 / 7.23 |
| Primavera dome A47102S | 52.53 / 66.38 / 61.70 | 1.27 / 0.39 / 2.79 | 49.69 / 39.70 / 45.81 | 0.25 / 0.08 / 1.71 |
| Seine A73764X | 38.65 / 54.19 / 51.72 | 5.19 / 11.22 / 8.78 | 76.07 / 68.11 / 67.94 | 2.07 / 9.46 / 7.34 |

All four contrast errors shrink. The garden body agrees closely but its perimeter loses accuracy. The opening over the river remains too large. Both Primavera body errors increase as the outside edges improve. A count close to the photograph can still hide one big opening where the plate shows many small ones. Keep these separate.

## Movement

For three inspection poses, test centre and ±45 cm laterally at the historical test height of 1.72 m. Count green changes over 22 levels in the upper central 1024 × 640 of the 1280 × 950 image. The wind sample includes the sky. All nine positions reproducing both still and moving frames returned identical RGBA bytes. Mean percentages below are M51 → M52.

| Position | 0.6 mm | 1 cm | 1/60 s at 3 s |
|---|---|---|---|
| Under Pomone tree | .2665 → .2728 | 5.1013 → 4.3106 | .0229 → .0264 |
| Looking through the portico | .0570 → .0604 | 1.8940 → 1.8040 | .0035 → .0036 |
| Primavera | .0995 → .1029 | 1.7102 → 1.6268 | .0054 → .0055 |

Micromovement changes slightly more pixels. The 1 cm move changes fewer in all three views. A lower count alone could also reflect lost fine detail. Inspect the outline in motion.

## Adversarial review

1. A first scan trial replaced the old star shapes with broad paddles. The first set covered 52% and 43% of its two atlas tiles, up from 37% and 26%. Reduced leaf length, varied the pitch and exposed small twigs. Rejected a heavily cut crown that opened 26% of the dome sample.
2. Three independent views of the integrated options favoured the shorter forks. The extra folded mesh exposed a horizontal edge under the upper-right limb and did little for distant shape. One reviewer scored the shorter-fork intermediate at 3.1/4 technical and 2.95/4 aesthetic. The left branch still looked flat in profile.
3. The trial with stronger texture anisotropy changed .319% of the under-tree patch after 0.6 mm. Regular mip filtering took it to .261%. The final fork angle variation separates the upper two silhouettes while retaining .273%. Remaining concerns include straight exposed stems, flat lower fans in profile, bright yellow-tan trees against the sun, repeated mature shapes and limited movement of the wood. No scene acceptance.

## Frame pacing

Local headless Chrome on the Apple M5, 1925 × 1246 pixels. The stock, candidate, candidate, stock, candidate, stock garden sequence used the same 4 m/s test and 1.72 m eye. Stock completed 59.77 / 59.82 / 59.82 fps with GPU p95 12.64 / 12.67 / 11.94 ms. Candidate completed 59.80 / 59.78 / 59.78 with 12.17 / 10.59 / 11.54 ms. Zero late callbacks in all six runs. This is evidence of comparable performance, with no claim of a speedup.

The separate full sweep used the candidate with the original static shop probes, before refreshing the two affected reflection images. Reproduce with `npm run perf:m5`.

| Route | Completed fps | Callbacks ≥25 ms | GPU p95 ms |
|---|---:|---:|---:|
| DELZA backwards | 59.11 | 3 | 14.84 |
| Diagonal | 59.77 | 0 | 14.37 |
| Avenue | 59.44 | 2 | 14.46 |
| Crossing | 59.53 | 1 | 15.50 |
| River | 59.52 | 1 | 14.21 |
| Garden | 59.79 | 0 | 12.64 |

The backwards run exceeded the two-late-callback limit. The sweep failed. Short runs have varied substantially with machine load. The [previous avenue study](M50-motion.md) remains relevant.
