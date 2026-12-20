# Western landing post · upper profile

Inspect [Rol 751](../../public/photos/full/751.jpg), x5130–5470 y4340–4700, at native resolution. The shoulder has a raised lip with dark interruptions around x5345 and x5398. The smaller bulb above it narrows into a distinct band. Two tips flank the rounded bud. Two dark diagonal lines cross the silhouette and continue over the river. Their attachment and permanence are unclear.

## Measurements

Take the outermost samples brighter than 125 in Pillow L, x5155–5444 inclusive. Count pixels inclusively, with no extra smoothing on these new rows. Compare to widths from projected triangle edges in the [profile test](../../tests/bollard.test.mjs). Run `node --test tests/bollard.test.mjs tests/north.test.mjs` from the repository root. All quantities below are pixels of the full negative.

| y | Photograph | Range at thresholds 145 and 105 | M29 | B2 | B3 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 4385 | 71 | 65–74 | 50.8 | 71.4 | 71.6 |
| 4395 | 71 | 67–73 | 76.5 | 74.5 | 76.4 |
| 4540 | 167 | 164–171 | 165.1 | 170.7 | 172.1 |
| 4545 | 181 | 176–184 | 165.6 | 180.5 | 180.8 |
| 4550 | 185 | 183–188 | 166.0 | 185.3 | 183.3 |
| 4555 | 188 | 183–190 | 166.5 | 184.2 | 180.2 |

Across y4385, 4390, 4395, 4400, 4405, 4415, 4445, 4455, 4495, 4505, 4510, 4540, 4545, 4550 and 4555 the fitted width RMS is **10.1 → 2.1 → 3.5 px** for M29, B2 and B3. These are fit residuals. The clipped and shadowed intervals near y4435, 4470, 4525 and 4575 remain unreliable. At y4550 B3 still sits about 15 px left of the bright outer points. The rest of the post aligns much better. Retain the independently checked [axis and foot constraints](../bridge-survey/bollard.md).

## Choice and limits

Choose B3. B1 raised too much of the lip, exceeding the visible width at y4530 by 32 px. B2 lowered its crest by 26 mm and produced the closest width fit, but at a distance of 2.3 m the shoulder still formed conspicuous triangular points. B3 samples the upper section at 48 angles instead of 32 and rounds the section through each recess. Its developed texture coordinates and local shading distinguish the two grooves and reduce streaking near the turned edges. Inspect the north post at X −29.95, Z −50.67, eye Y −4.12, yaw −16°, pitch 0°, then X −32, Z −51, Y −4, yaw 37°, pitch 2°. The thin upper tips still have angular edges.

The count of recesses, their radial depth, continuation behind the crown and shared treatment at the north landing are estimates. [Rol and the auxiliary Léon view](../bridge-survey/north.md) support the placement, broad shoulder and flare of the second post. Neither resolves individual lobes there.

B3 uses 5,480 triangles per post against 3,440 in M29. Together the two copies add 105,344 indexed geometry bytes in the existing batches. Rebuild post and north floor visibility after geometry changes. The 24-sided waist meets a 48-sided collar. At the joint, check the overlap at both vertices and midpoints of the waist facets. Even a smooth silhouette can conceal a millimetre gap.
