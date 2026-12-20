# A repeat check for the western rib

The [full ironwork crop](../../public/photos/full/751.jpg) includes trusses, water, lamps, a cloth screen and large draped garlands. A good score on these can hide the wrong number of scrolls on the rib. Fit that count independently. Use [Léon](../../public/photos/full/A73764X.jpg) as a second camera.

```sh
export COMPARE_DIR=.test/scroll
npm run compare -- --west
python3 research/bridge-survey/test_rib.py
python3 research/bridge-survey/rib.py "$COMPARE_DIR"
```

The JavaScript helper uses the two fixed cameras, surveyed rail offset, arch rise and rib depth. Each column advances 1/180 of the 3.627 m post pitch, beginning 4½ bays from centre. Each row advances 1 cm vertically through the middle 60 cm of the rib. Use the same projection plane at 20.135 in the local casting for every version. This arbitrary reference depth introduces parallax error in both plates. Apply the same mapping to source and simulation. No fitted shift, rotation or scaling of either image is allowed. Inspect the exported strips from top to bottom as native scan, paired photograph and simulation.

The spectrum suppresses low-frequency exposure variation along each row, clips glints, tapers the two ends and searches 2.30 to 5.00 repeats per bay. The 0.01 trial interval does not establish 0.01 accuracy. The 2½-bay detail includes only a handful of visible repeats. Other regularly spaced features such as posts and shadows can alias. Read the strip alongside both measurements.

* Power is the fraction of peak power present at three cycles per bay.
* Agreement is the real part of the inner product of the two row-wise coefficients at three cycles, divided by the geometric mean of the two peak powers. It ranges from −1 to +1. A perfectly aligned repeat scores +1, an opposite phase or reversed contrast scores −1. An absent repeat receives near-zero weight. It tests the bright and dark structure of the wave at the fixed coordinates. The shape of a leaf, projection of a crest and finish of an individual boss still require close inspection.
* Compare the paired photograph against its own native scan as a control. The negative controls include the wrong frequency, quarter-cycle delay and half-cycle delay. Blank strips must be rejected.

## Before fitting

| Window | Source peak | M23 peak | M23 power at 3 | M23 agreement | Source control |
| --- | ---: | ---: | ---: | ---: | ---: |
| Rol, south half | 3.00 | 4.20 | .014 | −.055 | .976 |
| Rol, ironwork detail | 3.01 | 4.21 | .017 | −.006 | 1.000 |
| Léon, south half | 3.01 | 4.20 | .024 | .050 | .953 |

Both cameras are fitting inputs. A separate check on the distant northern half gives about 2.91 in Rol, where perspective and shadow are less certain. The observations support about three repeats in a typical interval. The exact total at the abutments and around the central sculptural group remains uncertain.

## Three fitted versions

| Window | B1 agreement | B2 agreement | B3 agreement | B3 peak | B3 power at 3 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Rol, south half | −.277 | .136 | .081 | 3.02 | .955 |
| Rol, ironwork detail | −.400 | −.020 | −.034 | 3.02 | .997 |
| Léon, south half | −.065 | .336 | .549 | 3.00 | 1.000 |

B1 restored the count. Its light and dark bands still tended to fall between the photographed ones. The [boss survey](rib.md) changes the depth and phase together in B2. B3 addresses the visible corner of a support beneath the flange, the crest and the hollow under the scroll. The three-cycle signal now dominates in both views. Léon gains substantially in alignment. Rol remains weak and even loses ground against B2. The improved count alone cannot validate the relief. Recheck the height along the slope, the brightness of the projections and the repeated gaps with the cameras locked.
