# Pont Alexandre III · camera and section studies

The permanent bridge provides control points for the temporary 1925 gallery. The [survey tables](axes/README.md) are measurements in a new frame, centred on the four cap axes. The application at 0f2f522 uses the older map frame. Changing one origin or camera in isolation would shift the bridge relative to its approaches, shops, lights, shadows and collision surfaces.

| Evidence                                      | What to use                                                                                                                   | What still needs a check                                                                                                           |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| [Modern survey](axes/README.md)               | West cap separation 136.30 m. Ordinary lamp station pitch near 3.63 m, staggered across the bridge.                           | Three southern stations are extrapolated. The deck surface may have changed. There is no direct measurement of the central soffit. |
| [Rol 751](rol/README.md)                      | Separate globe and shoe centres. Use local roll in the photograph camera. Course pitch near 40 cm.                            | The roll of a stone joint and the dark edge have different apparent depths. The precise key and stone count remain open.           |
| [Léon A73764X](leon/README.md)                | Paired rays put the central crest at Z +2.27 m and the south portal near +49.9 m. Four successive pier tops fall about 2.9 m. | The SE cap is the sole far-side point. The two pictures disagree on the southern opening's spring by as much as 32 cm.             |
| [Southwest gilded group](southwest/README.md) | A fitted 3D study with 259 returns, verified on each held flight line.                                                        | The winged horse, figure and base need closer modelling. Do not use this particular casting on the other three corners.            |

## Reproduce the camera studies

Use Python with NumPy and SciPy from this directory. No renderer or network connection is necessary. The overlay reads the original photograph already in the repository.

```sh
python rol.py
python leon.py
python passage.py
python overlay.py
```

The first two commands check that the recovered poses still match the constants used for the subsequent analysis. Both use [the same projection](optics.py). The two historical images are independent views, but the fits share some scale assumptions. The camera studies start with straight ordinary lamp rows. Treat the small systematic X drift in the modern observations as an alternative hypothesis. Changing the west lamp X slope from zero to −0.024 m per station reduces some held errors while increasing the SW candelabrum vertical miss. That matters more than the extra digits in the fits.

The [overlay](rol/README.md#passage-profile) compares two projected sections. The coloured lines describe joint axes derived from geometry. Never use this overlay as an in-game texture. The [sculpture](southwest/README.md#inspect-the-study-in-3d) has separate reproduction and browser checks.

## Order of changes

1. Reconstruct the abutments, stairs and plinths with the pylon and lamp axes in the same frame. Test both cameras at native resolution, including the reserved shoe centres, stair break and cropped opening.
2. Adjust the iron stations independently of clear span. Move the railing, supports and garlands with them. Check the raised and reflected contacts.
3. Fit the gallery roof, shop bays and pier tops as one assembly. Keep the south portal position. Recheck Lina, DELZA and L’Acropole at the original door heights before moving ornamental details. A reduced bay width gives no reason to squeeze the lettering.
4. Seat each verified sculpture on its own surveyed support. Revisit silhouette, lighting and anatomy with independent close and distant reviews.
