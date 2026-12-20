# The southwest landing ornament

[Agence Rol 100132](../../public/photos/full/751.jpg), native x 5110–5510 and y 4360–5170, resolves a stepped polygonal foot, a flared body with a folded shoot and paired inward curls, a narrow waist, deep grooves between the upper rolls and small tips flanking a rounded bud. The two diagonal lines continue across the water. Their attachment and permanence are uncertain. The [landing rail](foreground.md) stays fixed. The north counterpart near (1373, 3275) supports the taper but gives little detail. [Léon A73764X](../../public/photos/full/A73764X.jpg) near (1773, 1098) is too obstructed to check the carving.

With the [Rol camera](rol/README.md) and base fixed at (−30.72, −5.95, 59.28) m, the waist radius drops from 0.275 to 0.233 m and the highest point rises from 2.200 to 2.254 m above the seat. The rear repetition, number of smaller lobes, exact undercuts and stone reflectance are estimates. The projected tip remains about 25 pixels left of the photograph.

Measure the horizontal span of the pale silhouette against the water in the original negative. The narrowest rows are blurred, and lines cross the upper rolls. The [profile test](../../tests/bollard.test.mjs) intersects projected triangle edges at 13 native rows. It allows 18 pixels per width to accommodate edge ambiguity and minor shifts. The following readings are rounded to whole pixels.

| Native y | 4370 | 4410 | 4450 | 4500 | 4560 | 4590 | 4680 | 4710 | 4750 | 4820 | 4860 | 4900 | 4930 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Photograph | 38 | 80 | 95 | 116 | 170 | 222 | 145 | 139 | 151 | 183 | 218 | 260 | 269 |
| Earlier | 0 | 80 | 87 | 150 | 250 | 256 | 174 | 179 | 193 | 226 | 254 | 280 | 257 |
| Revised | 35 | 78 | 94 | 124 | 163 | 221 | 147 | 149 | 159 | 187 | 212 | 263 | 280 |

Width RMS falls from 37.3 to 6.1 px, counting the first missing span as zero. These are fitting residuals. The independent contribution of the new plinth and curled shoots is best reviewed in the oblique river view and the registered landing pair. The new solid and relief together use 3,216 triangles, the previous budget, and 1,913 vertices compared with 2,265. Both use the existing stone batch.

## Centring the ornament

In the [Rol 751 negative](../../public/photos/full/751.jpg), the old reconstructed tip and both edges of the lower stem sit about 24 px too far left. Keep the camera, rail and coping fixed. Translating the post **92 mm along the coping towards the bridge** places its axis at X −30.628, Z 59.275 m. This changes the projected tip by less than half a pixel in [Léon](../../public/photos/full/A73764X.jpg). Figures and the landing obscure that part of the second view, so the precise setback remains unknown.

To reproduce the horizontal centres in [the profile test](../../tests/bollard.test.mjs), convert the 751 scan to 8-bit greyscale, smooth with a 1.5 px Gaussian and take the midpoints of the outer crossings at 125 grey in columns 5140–5474. Use linear interpolation between samples at pixel centres. Skip y4680 where changing the threshold from 105 to 145 shifts the midpoint by 17 px, and y4820 where the rail curl enters the interval. The remaining eleven fitted centres have RMS error **24.0 → 2.8 px**. Keep the original thirteen width estimates. Their RMS changes from **6.1 to 3.3 px** after the position, waist and collar revisions.

The octagonal facets now meet at sharp vertical edges. At x5320–5385 y4870–4990 the lower shoot opens into narrow branches. The model continues this fold around a central blade and curls the outer shoots inwards. The hidden sides remain estimates. Moving the ornament about 45 cm towards the viewer could bring the apparent bottom edge closer, but would also require changing its height and setback. The dark line near y5166 could include contact shadow. Retain the paving height and record the roughly 40 px discrepancy at the foot. The revision adds 224 triangles and 207 vertices to the existing stone mesh.
