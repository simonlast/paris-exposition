# Folded glazing and reflected ground

At L’Acropole the earlier lookup treated the ground as a horizontal plane at world Y 1.26 m. The walk is at 0.856 m by the window, the road around 0.74 m. Rays through the bottom of each door could start *below* the assumed plane. That cut the intersection distance to its 0.1 m minimum and displaced the reflection across the shop contents. The two projecting central panes also look along different parts of the street. A change across their common mullion is physically expected.

The new estimate uses the footway height and deck tangent at the probe. Intersect that plane first. Within the kerbs allow for the approximately 0.114 m drop to the carriageway, feathering over 0.75 m around the measured edge to avoid a sudden direction change. Preserve the opposite row and 27 m bounds. The same calculation works from either pavement and leaves each probe, normal, exposure, absorption and camera untouched. It adds arithmetic to the folded-pane shader, with no new texture, mesh, capture or draw.

## Geometry study

Run `node research/folded-paving.mjs` from the repository root. The script assembles each shop and the three road meshes used for reflected views. On each pane it tests a 15 × 29 grid within the camera frame. It keeps first hits through the shop geometry with cosine of incidence above 0.15 and a reflected ray directed out across the street. For the direction check the true road must be nearer than the retained street and distance bounds. Compare directions **from the same probe** towards the estimated and the raycast intersections. These are lookup angles in degrees, distinct from image-space displacements. The middle control uses the same slope without a carriageway drop.

| Eye | Ground hits | 95th percentile old | Tangent | With kerb | Worst with kerb |
|---|---:|---:|---:|---:|---:|
| A47195 | 803 | 52.97 | 5.80 | 0.54 | 5.13 |
| L’Acropole centre | 698 | 21.87 | 3.23 | 0.47 | 4.08 |
| Both doors | 1,054 | 34.89 | 4.43 | 1.07 | 5.97 |
| Oblique approach | 598 | 38.85 | 3.81 | 0.45 | 5.00 |
| Left wire | 298 | 18.38 | 2.72 | 1.79 | 3.25 |
| Across the street | 662 | 62.89 | 7.31 | 0.83 | 7.61 |
| A47154 | 31 | 93.09 | 5.16 | 0.20 | 0.26 |
| Becker front | 255 | 24.34 | 5.24 | 1.88 | 6.70 |
| Becker corner | 230 | 26.83 | 5.90 | 0.51 | 3.50 |
| Becker near | 275 | 15.95 | 2.66 | 0.47 | 2.91 |
| Becker distant | 159 | 48.76 | 6.90 | 0.61 | 10.02 |

For a continuity check move the eye ±1 cm along the street, holding each surface point fixed. Compare the middle direction with the normalized sum of its neighbours. Across all fourteen poses the worst residual is 0.023°. Require more than ten ground hits, a 95th percentile below 2° and a fifth of the old value, and a peak 1 cm residual below 0.05°. The deliberate `--old` control fails at A47195. This is an independent CPU calculation of the geometric model. It excludes small normal variations, other buildings and moving occluders. It cannot catch a change confined to compiled shader code. Also run `node tests/glassMotion.mjs` and inspect both approaches in the live renderer.

## Rendered controls

Compare the same baked room before and after the projection change. Use `COMPARE_IDS=A47195,A47154 node tools/compare.mjs --raw` and the [October Autochrome](../../public/photos/full/A47195.jpg). Use native coordinates on the 1520 × 2048 image from its upper left. The cases crop starts at (235,1100) and spans 1080 × 430. Convert both crops to 8-bit luma and apply a 1.25 px Gaussian before measuring the half-open windows below.

| Region, y1340–1530 | Correlation before → after | RMS levels before → after |
|---|---:|---:|
| Across x265–1250 | .753 → .758 | 41.48 → 41.45 |
| Left door x450–600 | .693 → .703 | 30.46 → 31.85 |
| Left centre x650–744 | .757 → .729 | 30.58 → 32.20 |
| Right centre x778–884 | .894 → .908 | 29.92 → 27.13 |
| Right door x930–1080 | .663 → .694 | 32.49 → 33.34 |

At x265–1250, y1100–1250 there were no changed native pixels. The four rail contrasts also held. The plate shows only a marginal whole-window improvement, with both door medians moving further below the source. The walking difference is clearer. The strong diagonal reflection moves off the left chair crest seen above the central plinth. The right chair and tall outer vessel separate more clearly from the pavement at street height. Reflected stone still partly hides the central bowl. Across at Becker the bright stripe crossing the lower supports is weaker in the close view, with very little change from the corner. The upper letters remain legible. The lower-right corner remains difficult to read under glare. A47154 supplies very few useful ground rays and cannot establish this correction on its own.

The main gain is a more consistent relationship between reflection, road and viewer. A local tangent cannot reproduce the whole bridge profile, especially at the opposite kerb. The shared incident-light probe may miss near occluders, and the correction cannot restore the brighter room or establish historical glass reflectance.
