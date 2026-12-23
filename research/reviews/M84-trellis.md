# Sauvage gallery · the grille behind the scrolls

[June exposure 87](../../public/photos/full/A45587S.jpg) and [88](../../research/photographs/full/A45588S.jpg) show small crossed lines in the backing between the spirals. The [September oblique](../../public/photos/full/A47099.jpg) shows the horizontals more clearly. The [contemporary account and close view](M78-gallery.md) support open gold trelliswork, interlocking scrolls and a darker tie. The photographed grille ahead of the pier is a different part of the building. These sources do not establish the wire section, attachment or exact colours. The drawings of the walls of Pomone itself are independent of this gallery.

## Registration

Use the June bay between world Z114.934 and 120.836. The front of the backing is X56.3632. For both edges take Y = −0.45 + 1.3h with section heights h5.86 and 4.34. [The script](../pomone-trellis.py) gives the projections for the registered camera, plus the affine alignment used for the [salon checks](../pomone-salons.py). Sample 681 × 228 at 150 chart pixels per metre of the unscaled section, or about 115.38 per metre in the scene. One chart pixel is about 8.67 mm. The relief extends in front of this reference plane. Projection onto it is an approximation.

Run from the checkout root. Supply any number of raw two-times crops in comparison order, never full frames or web screenshots. The columns of each measurement start with 87 and 88. The ordinary chart, contrast view and strips along the arches stack those same images from top to bottom. Each strip group starts with both scans. The visual charts can contain material from the June scans, so keep them with the local study.

```sh
.venv/bin/python research/pomone-trellis.py -o "$OUT/arcade" "$BEFORE/A45587S-scrolls.png" "$AFTER/A45587S-scrolls.png"
node --test tests/garden.test.mjs
```

## Backing

Across three narrow bands just below the cornice, measured left to right on the unwarped 733 × 338 native crop, the vertical-grid spacing reads 3.8, 4.3, 4.9 px on 87 and 3.8, 4.2, 4.9 on 88. The strips are at columns 314–365, 381–448 and 532–597. Intersect rays at those spacings with the backing at the midpoint of each strip. They span about 76–78 mm. The full rectified upper field gives a strong vertical frequency near 90 and 89 cycles per bay width, corresponding to 65–66 mm between horizontal wires. The narrower patches show some higher frequencies. A local maximum can also pick up a bead, a crease or film grain. Use several patches, inspect actual crossings and check both exposures.

The earlier model had horizontal strips spaced 73 mm in section coordinates, 94.9 mm in the scene. It resolved near 63 cycles per bay width and missed the uprights. The new proposal uses 77 uprights over a 5.902 m bay and 65 mm between horizontal wires. Five strips entirely behind the tie are omitted. In local section depth the backing comes to .336, the upright folds from .335 to .341, and the transverse strip bears on it from .341 to .345. Narrow folded faces approximate the lit strips. A continuous backing remains behind them. No hole through the beam or separate frame depth can be inferred. The mesh follows the existing six sections. The blank end past the last pier is provisional. A full reconstruction of the 125 m gallery would continue well beyond it.

Brightness affects recognition at least as much as pitch. In the two openings below the left and right arches, the first crossed mesh gave horizontal-frequency magnitudes 3.35 and 3.15, against 1.27–1.63 in the scans. A quieter test gave 1.07 and 0.81. The intermediate wire tint gives 1.89 and 1.55 with the rounded bosses in place. Magnitudes are the absolute Fourier coefficient divided by the number of samples in an averaged 8-bit luminance profile. They are photographic comparisons rather than material measurements. Check the long walk for flicker. The wires project to less than a pixel in the 1,024 px view.

## Bead spacing

The strongest measured repeats are in the upper arcs. Fit a separate sampling circle on each image type so a positional mismatch does not change the measured pitch. The script fixes those circles for later trials. It averages nine radial readings per station, subtracts a smooth trend and searches periods from 7.5 to 18 chart pixels. Inspect ±0.70 radians about each crown and ±0.76 radians about the lower points. The lower right inner row contains a blemish in 88 and has conflicting peaks. The centre crossing and concealed portions do not support a count.

| Row | Period 87, px | Period 88, px | Earlier mesh, px | Paired trial, px |
|---|---:|---:|---:|---:|
| Left arch outer | 12.7 | 12.6 | 14.8 | 12.4 |
| Left arch inner | 11.1 | 11.0 | 14.8 | 10.9 |
| Right arch outer | 13.2 | 13.1 | 14.8 | 12.3 |
| Right arch inner | 11.4 | 11.4 | 14.5 | 10.7 |
| Lower left outer | 11.5 | 11.5 | 14.9 | 12.6 |
| Lower left inner | 9.0 | 9.0 | 14.8 | 10.4 |
| Lower right outer | 11.2 | 11.3 | 14.8 | 12.6 |
| Lower right inner | 8.5 | 16.0 | 14.4 | 10.2 |

The paired-station trial sets the nominal pitch along the body at 77 mm in section units, about 100 mm in the scene. Its upper periods are close on both exposed arcs. The lower two outer rows are still too widely spaced. The lower arches in the model are also shifted right by about 18–28 chart pixels. Increasing the bead count alone cannot correct those offsets.

The upper rows have almost the same *angular* spacing across each pair. In the left arch the outer and inner numbers are 12.7/106 and 11.1/89 radians. The absolute pitches differ by about 14 mm in the scene. Below, the left arc has 11.5/69 and 9/53 radians. This favours paired stations along the arch, with smaller beads on the shorter curve. A fixed spacing measured separately along each row gives too few on the inside of a bend. Both scans are observations from essentially the same location. The count inside hidden bends and how the maker joined each row remain open.

## Scope and cost

For the trellis change alone each bay replaces 17 single strips with 77 + 25. Each strip takes two triangles. Increment across six instances is 1,020 triangles and the shared geometry increases by 13,260 bytes, without a new material or draw. The test counts only full-bay and full-height strips toward this increment. Bead geometry and carved capitals are separate costs. The same test checks first hits at wire crossings, bare plaster and the returning scroll above the tie.
