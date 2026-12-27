# M55 · Branches at walking height and clipped trees

F01 remains open. These are component critiques from the development builds. They do not count as the three full-scene reviews or the two final independent scores.

## What changed on foot

The heavy lower arms now swell near the trunk, taper through a bevel and carry smoother normals through the elbow. This costs two triangles per permanent form. The close blades have a longer visible petiole, varied tilt, width and curvature. A solitary blade can turn farther edge-on before thinning. Its mask has to hold the stem on all nine scanned examples. Two and four samples of anisotropy drove the small-motion result above the 0.085% walk ceiling. Using multisample coverage for the broader clusters also missed the 0.4% overhead limit.

The middle branches bend laterally and the sprays turn through their own length. A folded group high on the crown exposed a failure that survived mesh, movement and mirror checks. In the left sky of the under-tree view, three of four connected triangles became thin enough on screen for alpha rejection. Only the tip survived. Removing it left a bald patch. Restricting the new bends to lower growth restored the whole branch at seven lateral positions.

[islands.py](../foliage/islands.py) bridges one pixel each way to retain twigs, labels connected dark pixels and counts green-dominant pixels in detached groups. Using only darkness falsely counted 5,612 pixels of a grey cloud. Using only green broke the connecting twigs. Exclude frame edges and low groups against buildings. The test misses overlapped leaves, bright leaves and defects outside the six sampled views.

| Upper canopy check | M54 | Broken trial | M55 |
| --- | ---: | ---: | ---: |
| Largest detached group, six poses, pixels | 190 | 688 | 208 |
| Support in the original branch window, pixels | 17,694 | 11,010 | 17,678 |

A second variant that erased the spray entirely scored 10,322 support pixels. The limits are 350 isolated and at least 14,000 supporting pixels. The support window belongs to the tree at the recorded pose. Revisit it if the planting or camera moves.

## Photo controls

The new leaf shading uses light from the opposite hemisphere and a broad reflection of the existing sky. It costs arithmetic without another texture lookup. Blue-channel contrast against open sky is a relative diagnostic. The average absolute contrast error across four regions dropped from 9.67 to 4.48 percentage points. These emulsions constrain neither the exact hue nor the gloss of a living leaf.

| Region | Plate contrast | M54 | M55 | Body sky fraction, M55 vs plate |
| --- | ---: | ---: | ---: | ---: |
| [Pomone garden](../../public/photos/full/A45587S.jpg) | 44.55 | 55.82 | 49.40 | 14.33 vs 14.62 |
| [Primavera entrance](../../public/photos/full/A47102S.jpg) | 61.08 | 66.25 | 62.08 | 9.04 vs 7.66 |
| Primavera dome | 52.53 | 61.70 | 54.47 | 2.82 vs 1.27 |
| [Seine](../../public/photos/full/A73764X.jpg) | 38.65 | 51.72 | 48.77 | 5.25 vs 5.19 |

The upstream skyline still has 7.24 px RMS error. The right opening measures 25.37% vs 36.94%. Above the Primavera dome the first rising fan is missing and the next crest starts too early. An average over the whole crown misses both. Across all ten complete pairs edge recall changed by −0.091 to +0.278 percentage points. The greatest loss was the Britain return and the largest gain was Invalides.

## Clipped trees

[Pomone](../../public/photos/full/A47152S.jpg) and [Britain](../../public/photos/full/A45534.jpg) now share a branching form. Each crown carries 106 woody runs and 893 sprays in 2,662 triangles. The geometry occupies 162,756 bytes once. Thirteen stems enter soil and overlap their leaders. Testing only axial overlap missed tips sticking out of the leader by as much as 16.6 mm. A narrower end and a later taper put the rim inside. The assembled district, lamps and iron use 59,936,677 bytes of geometry, up 54,416.

| Pomone pair, right side clipped | Plate | M54 | M55 |
| --- | ---: | ---: | ---: |
| Left edge in native crop | 75 | 47 | 78 |
| Visible width | 420 | 448 | 417 |
| Height | 340 | 331 | 338 |
| Typical lower edge | 433 | 436 | 433 |
| Median luma | 48.2 | 58.4 | 48.4 |
| Fine contrast | 2.1 | 7.3 | 4.5 |

After fifteen trials, the two heads still show dark V-shaped seams. The [Britain return](../../public/photos/full/A45536.jpg) right head has a median of 71.1 vs 88.1 and its outline is about 23 px too far right. Solving the two projections without collision tests pushed the crate and branches into the jamb. We allowed room for the wood, moved the nearest seat and reduced the sill vessels to a width consistent with both exposures. Overall top position RMS is 8.2 px in front and 10.6 px on the return. The wood check excludes flexible tips. Revisit the [terrace levels](../atlas/britain.md) and the thin metal chairs.

## Adversarial findings

* Independent branch reviews of the combined trial gave 3.2 technical and 3.0 aesthetic, and 3.05 and 2.95. The second reviewer caught the detached fan. The repaired view passes the image check. A pointed high tuft, abrupt grain changes and straight secondary forks remain.
* Clipped tree scores ranged from 3.15 to 3.25 technical and 2.8 to 3.05 aesthetic. Seen from below, stems run too parallel. Serrations line up across the crown. Test a less regular spread of tips and evaluate the actual shadows.
* The Pomone pot view averaged 1.018% of pixels changing by more than 22 green levels after 0.6 mm of travel, down from 1.849%. At 1 cm it fell from 18.71% to 7.56%. These are motion proxies. All 24 offset samples returned exactly and both mirror frames matched. The worst change in green coverage per 10 cm over 131 retreat positions was 0.630 points overall and 1.783 in any quadrant.

## Glass and submission cost

At L’Acropole the lighter inner wall and warmer wire move the two upper panes from about 106 and 84 to 127 and 108 against 179 and 144 in [A47195](../../public/photos/full/A47195.jpg). The pale alternative lost the wire in glare during a slide. Keep A05 open.

Pomone now uses a 276,304-byte walk capture, about 2 MiB resident with mipmaps. Approaching the 32 m boundary saves 861 draws and 2,851,740 submitted triangles on that frame. The capture has a fixed sky phase. Live archive lighting is unchanged. At the calibrated walk eye the maximum difference to the live computation was two channel levels. Cold and revisited archive frames can differ by one level even with the live control.

A separate trial of eight rigid bridge pieces saved an average of 79,501 submitted triangles over 22 diagonal samples. The straight avenue did not benefit. All 100 integrated visibility controls passed. [Reproduction](../../docs/history/ENGINE.md#checking-foliage-from-the-street)

## Two isolated timing runs

Chrome on M5 Metal, 1925 × 1246. Completed fps, callbacks over 25 ms and GPU p95 in ms. The full route suite failed once on the river and once on the avenue. Both close foliage routes passed twice. All timings include entry. No shader or link activity on the routes.

| Path | First run | Repeat |
| --- | --- | --- |
| Under Pomone | 59.85 / 0 / 12.97 | 59.76 / 0 / 12.65 |
| Past Primavera | 59.85 / 0 / 12.06 | 59.88 / 0 / 10.88 |
| DELZA backwards | 59.79 / 0 / 13.73 | 59.83 / 0 / 13.68 |
| Diagonal | 59.64 / 0 / 13.03 | 59.74 / 0 / 12.80 |
| Avenue | 59.63 / 1 / 14.32 | 56.99 / 12 / 15.99 |
| Crossing | 59.18 / 0 / 14.67 | 59.66 / 0 / 13.83 |
| River | 58.90 / 4 / 15.65 | 59.29 / 2 / 14.86 |
| Garden | 59.83 / 0 / 13.75 | 59.76 / 0 / 12.78 |

Reproduce with `node tests/motion.mjs --m5`, `node tests/motion.mjs --m5 canopy` and `node tests/performance.mjs`, in sequence. Median scene, contact and total pass time measured 7.49 / 5.57 / 15.12 ms and 7.61 / 6.56 / 15.78 ms in the separate component test. Contact missed the 5 ms limit both times. An earlier trial before the upper crown fix missed 8, 5 and 16.7 ms with 8.93, 6.08 and 18.03 ms. The variation precludes attributing timing gains to a single mesh change.
