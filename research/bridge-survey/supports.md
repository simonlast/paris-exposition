## Width of the west supports

Compare the main uprights below the garlands. On the [Léon plate](../../public/photos/full/A73764X.jpg) they appear almost head-on. In [Rol 751](../../public/photos/full/751.jpg) the viewer sees both the face and the side. Use the same [cameras](optics.py) for both trials. Keep the station, rear edge, 0.43 m core width and 0.478 m flange width fixed. Reduce the front-to-back depth of the main casting from 0.61 to 0.41 m in local coordinates, setting the front trim back with it.

| Native widths in pixels | Stations in pitches south of centre | Photograph | Earlier | Revised |
| --- | --- | --- | --- | --- |
| Léon | 12½, 13½, 14½ | 11.35, 11.64, 11.92 | 12.95, 13.15, 13.35 | 12.22, 12.34, 12.45 |
| Rol | 11½, 12½, 13½ | 101, 123, 129 | 141, 153, 166 | 111, 121, 132 |

From the project root run `python3 research/bridge-survey/supports.py` with NumPy, SciPy and Pillow. The [script](supports.py) intersects the projected vertical edges at each sampling row. In Léon the half-contrast width uses the median of 45, 60 and 75 rows centred on each clear shaft. Changing the threshold from 40 to 60% shifts each width by about ±0.8 px. In Rol use peaks of the horizontal brightness gradient across median profiles of 150 rows. At station 12½ a bright sliver on the left may be another member. Excluding it would reduce that reading to about 112 px.

The revised centres fall 28–37 px left in Rol and 0.6–0.7 px left in Léon. The earlier Léon centre error was only 0.3 px. The observed contrast boundary can fall inside the geometric silhouette, especially on the dark side. Both scans informed this trial. Retain the post stations and treat the revised depth as an estimate.

## The narrow upright between supports

The main posts are left of the photographed centres by 27, 27 and 37 native pixels in Rol. The lamp seats above them have the same sign and similar magnitude, 29 and 34 px. This limits what a local change can correct. Retain the main axes, obliquity and rib profile.

Two intervening slivers in [751](../../public/photos/full/751.jpg) are farther out of register. Their first two clear centres are 62 and 56 px right of the earlier projections. Use the median of 41 rows around the listed y, within 36 px either side of each x. Select the contiguous bright run above 114/255 in greyscale. Row shifts of ±24 and levels 90–135 span widths 34–38 and 38–40. Changes in illumination and depth can move the measured boundary inside the true metal.

| Station | Rol x, y | Width observed | Width earlier / trial | Centre earlier / trial |
| ---: | --- | ---: | ---: | ---: |
| 12 | 5703, 3552 | 36 | 39.4 / 35.7 | 5641.2 / 5655.2 |
| 13 | 6129, 3673 | 40 | 43.4 / 39.5 | 6073.3 / 6087.9 |

The third sliver near x6687 y3876 is partly hidden by the pipe and masonry. Exclude its width. For [A73764X](../../public/photos/full/A73764X.jpg) take 17-row medians centred at (1431,1031), (1514,1043), (1606,1054) across ±7 px in x. Remove a linear background between the median values of the first and last three columns. Weight the pixel centres by the positive remainder. The marks are x1430.68, 1513.93 and 1606.02. Across them the projected centre RMS falls from 1.35 to 1.10 px. The first alone grows from 0.14 to 0.17 px. These are fitting observations, with only a few pixels through each bright section.

### Why only the last three bays

These are the three bays with a pre-existing station offset toward the abutment, 0.225, 0.225 and 0.45 m. Their uprights are taller and individually visible beneath the drapes. The next bay inward is different in both photographs. Across Rol x5224–5344, 41-row medians centred at y3348, 3393 and 3438 show no comparable shaft brighter than 105. Léon x1332–1348 on rows near y1018 and 1025 stays between 36 and 44 in 11-row medians. The outer slivers peak near 77–91. This is a limit of evidence. It does not establish that hidden bays used a different section or even precisely the same framing. Nor does it establish a change in the principal construction at that station. Adjacent unmeasured bays retain their earlier dimensions. Repetition at the opposite end and across the river-facing sides is an inference.

### Working section

Only at these offset bays the transverse centre in the casting template changes from 19.55 to 19.46 m, thickness across the flanges from 0.144 to 0.120 m. The longitudinal flange spread stays 0.157 m. The surveyed transform multiplies transverse values by 20.14/19.78 before applying the skew. Keep the channel and its collar at 19.55 so the channel ends still meet the main shafts. The upright overlaps the fascia in plan by 40 mm, the channel lips by 22 mm and the collar by 67 mm. The old 0.226 × 0.16 × 0.213 m block at each of these six feet sat entirely inside the rib, with 4–49 mm of cover under the actual 62-segment top chord. Omitting these hidden blocks saves 72 triangles per face without opening the section.

Run `node --test tests/{ironShaft,bridgeSteel,abutmentIron}.test.mjs` for the generated sections, projections, connections, and remaining foreground web in front of the southwest pipe. The uncorrected centre displacement in Rol still exceeds 40 px. Do not adjust the lamps or retarget the camera to eliminate it.
