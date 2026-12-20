## Width of the west supports

Compare the main uprights below the garlands. On the [Léon plate](../../public/photos/full/A73764X.jpg) they appear almost head-on. In [Rol 751](../../public/photos/full/751.jpg) the viewer sees both the face and the side. Use the same [cameras](optics.py) for both trials. Keep the station, rear edge, 0.43 m core width and 0.478 m flange width fixed. Reduce the front-to-back depth of the main casting from 0.61 to 0.41 m in local coordinates, setting the front trim back with it.

| Native widths in pixels | Stations in pitches south of centre | Photograph | Earlier | Revised |
| --- | --- | --- | --- | --- |
| Léon | 12½, 13½, 14½ | 11.35, 11.64, 11.92 | 12.95, 13.15, 13.35 | 12.22, 12.34, 12.45 |
| Rol | 11½, 12½, 13½ | 101, 123, 129 | 141, 153, 166 | 111, 121, 132 |

From the project root run `python3 research/bridge-survey/supports.py` with NumPy, SciPy and Pillow. The [script](supports.py) intersects the projected vertical edges at each sampling row. In Léon the half-contrast width uses the median of 45, 60 and 75 rows centred on each clear shaft. Changing the threshold from 40 to 60% shifts each width by about ±0.8 px. In Rol use peaks of the horizontal brightness gradient across median profiles of 150 rows. At station 12½ a bright sliver on the left may be another member. Excluding it would reduce that reading to about 112 px.

The revised centres fall 28–37 px left in Rol and 0.6–0.7 px left in Léon. The earlier Léon centre error was only 0.3 px. The observed contrast boundary can fall inside the geometric silhouette, especially on the dark side. Both scans informed this trial. Retain the post stations and treat the revised depth as an estimate.
