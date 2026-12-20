# Pomone terrace vessel and guard

The [June and September garden photographs](../garden.md) come from two photographers and seasons. Both have a darker vessel at the right of the steps. Its bright outer shoulder and light lip survive in both views. A difference in reflectance is plausible. The pictures do not identify the material, glaze or weathering.

Run `python3 urn.py path/to/pairs` with the path to this script from the repository root and a full A45587S pair directory. Include the ordinary `--details` crop for the rim measurement. It also reads the two local 2560 × 1900 plates. The script measures green medians in the widest strip of the two flanking vessels, with the centre of the vessel on the left of the stair omitted in September because of the foreground sign. Left and right bands use 16–29% and 73–85% of the width, clear of its x2050–2073 mask. The June belly ratio uses 25–75%. The final column is the mean absolute difference between eight horizontal strips on the right vessel, each normalised by the central vessel's belly green. Errors compare like regions in June, allowing modest registration variation.

| Source | Right / centre belly | Left band | Right band | Profile error |
|---|---:|---:|---:|---:|
| June | .603 | .671 | .703 | — |
| September | obscured | .763 | .731 | — |
| Initial | .980 | .967 | .959 | .313 |
| Y1 | .652 | .614 | .650 | .085 |
| Y2 | .593 | .560 | .594 | .093 |
| Y3 and Y4 | .652 | .614 | .682 | .075 |

The first tests changed the southern vessel's instance tint alone. Y2 (676763) came closer on the single belly comparison but was too dark at both sides. Y1 (71716e) retains the brighter shoulder. No geometry or material program applies a painted highlight. Y3 then separated the guard from the bright flank in projection. Y4 retained it and changed the raised lip of the common lathe. The final trial moved the opposite guard end from 126.17 to 126.12 m to clear the middle vessel as well.

## Projection and contact

June x2292 y1430 reaches green 188 and x2296 falls to 72. The original guard post at (43.51, 133.52) projected to x2268–2312. It obscured the last 25 pixels of the model vessel. Increasing z alone to 133.72 would put the centre at x2322, but x2486 in the tentative September camera. Moving along the coping to (43.70, 133.51) places it at x2325 in June and x2480 in September. The cap spans x2298–2352, y1372–1385 in June and the upright begins at x2303. The slim bars seen on rows 1450–1520 are near x2369, 2413, 2457 and 2500, the last cut by the film edge. Four pickets at .256 m pitch put the axes within five pixels. The far end is inferred.

The September image shows a post near x2475 and a vessel centre near x2415. The [provisional camera](../holdouts.md) is uncertain, so compare only the local separation of roughly 60 px. It gives about 62. Do not count this as an independently registered view. `node --test tests/garden.test.mjs tests/gardenRail.test.mjs` checks the actual geometry, including rail and cap overlaps, seated posts, pottery clearance and both projections. Earlier stair and vessel landmarks retain 22.2 px RMS and 34.8 px peak error. The narrowest plan clearance between a post cap and a vessel's full radius is about 16 mm.

## Remaining differences

Across June x2195–2246, from y1305 downwards, four-pixel-high bins give a crest to groove contrast of 59 green levels. Y3 gives 39, Y4 gives 69. The rolled lip raises the returned edge and deepens the groove with three extra profile rings, 168 triangles in the shared mesh and 504 across its instances. The groove is still about four pixels low. A horizontal pass over the belly gives a rise from its minimum to rightmost sampled strip of 51 levels in June, 70 in September and 39 in Y4. The darkest portion remains too far toward the left. The current June half vector is roughly 0.34 radii to the right, well inside the observed bright outer flank. Simply reducing roughness could concentrate light in the wrong place. Retain the diffuse finish while the source remains ambiguous.
