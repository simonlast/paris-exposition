# Garden dining room opening

## Reading the evidence

[Fig. 26 of the published plan](https://www.chartes.psl.eu/sites/default/files/public/media/document/2026-02/08-napolitano_cjm2020-23-02-2026.pdf#page=14) gives one broad four-part opening on the right wing, the *salle à manger*. With the main entrance at the bottom, this corresponds to local 270° and appears at the left in the June garden view. The right wing in that view has three separate tall windows. There is no reason to force the arrangement across all three wings. The plan supports the four divisions, but is too small for fitting their exact width. Fig. 27 shows a narrow upper door elsewhere. It does not establish the material of the visible high inset.

Roger Dumas, Musée départemental Albert-Kahn, [A45587S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a3b6) and [A45588S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-pavillon-du-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a3b7), 22 June 1925. See the archive and licensing notes in research/atlas/pomone.md. These are almost the same view and count as one baseline. [A45587S](../../public/photos/full/A45587S.jpg), upper left origin at 2560 × 1900, has the final CHE at x95–157, right jamb x154, a slender upright x89–94, a dark head at y1073, strong bars at y1163, 1334, a weaker line around y1226, and a dark band below y1379. Registering A45588S by the M76 affine map corroborates them. The narrow mark farther left at x80 is a plate edge in A45587S. The upright at x89 is present on both. The weak y1226 line could be an interior or reflection. Its treatment as a thin rail is less secure than the other two. The dark strip may be a shaded lower portion of the glazing or an object inside rather than a solid sill.

[Auguste Léon, A47096S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-pavillon-du-gant-grenoble-sur-l-esplanade-des-invalides/617a7a42cf8b8968b337a517), Musée départemental Albert-Kahn, 24 September 1925. The foreground monument blocks x1185–1262 and leaves the ARCHE, lintel and right jamb just to the right. Hedges screen most of the window height. The three measurements of its head, last upright and title are held out of a provisional fit on 13 building corners. Its 6.91 px radial RMS includes correlated points on the same coping. The station and obstructions are provisional. Do not treat this as a new calibrated camera or infer the hidden letters solely from these plates.

## Joint check

The opening is 3.14 m wide, with 0.775 m divisions and a common head at 4.24 m. The stone face stays at 9.92 m, the glazing is set back 75 mm. The opaque backing and window material are estimates carried from the other salon windows. The retained AU BON MARCHE is 3.26 m nominal width, 0.20 m high at y4.31 m. A 20 mm stroke depth maintains visible gaps at this incidence. The original 69 mm projection would make adjacent glyphs merge in June. The two high ledges are modeled as an inset surface with a second reveal. Its hidden lower edge, depth, precise width and colour are not resolved. The old upper wall extent, paint phase, hedge, cornice, ground boundary and all other wings are unchanged.

| Control | June observed | Previous | S3 | September observed | Previous | S3 |
|---|---|---|---|---|---|---|
| Jamb head | 154,1072 | 262,1035 | 155,1072 | 1342,897 | 1407,887 | 1337,902 |
| E upper end | 156,1040 | 219,959 | 157,1038 | 1344,880 | 1381,849 | 1339,886 |
| Last upright | 89,1080 | 204,1041 | 89,1077 | 1295,898 | 1371,889 | 1291,903 |
| High step end | 200,731 | — | 213,731 | 1296,721 | — | 1286,720 |

The high step remains the least certain. Back-projecting its far end on the present wall gives +0.11 m and +0.45 m from the centre in June and September respectively. At this depth the fit cannot reconcile the ~34 cm disagreement. An unconstrained two-ray triangulation shifts that corner outside the upper coping by ~31 cm. The observed dark edge could also terminate inside the recess. We keep the surveyed room and a compromise edge at +0.27 m, rather than projecting a new volume in front or moving the chart. The separate tall slot in September around x1065–1115 lies farther left on the main hall and has not been copied onto this wing.

## Appearance and limits

[The paired garden exposures](M76-salons.md) have different exposure and haze. Compare within a plate, using fixed medians per region. The aperture trial first retained the dark glass and light steel from the separate lights. It inverted the measured contrast. The second trial gave the glass a much lighter diffuse backing, changed the bars to the existing jamb finish and reduced the brilliance of the lettering. The last trial uses the same reflection shader and an intermediate diffuse tint. This is an estimate of the combined response of glass and the space behind it. Neither the backing nor the interior lighting can be reconstructed from the light rectangle alone. The stripes in the lower light remain a little strong and the glazing lacks internal variation at walk distance.

| Luminance ratio | A45587S | A45588S | First | Pale | Final |
|---|---:|---:|---:|---:|---:|
| Upper pane to adjacent plaster | .872 | .894 | .537 | .982 | .890 |
| Lower rail to pane above it | .752 | .697 | 1.961 | .598 | .657 |

Pale dots and short rays previously ran through U, O and H. None is clearly resolved across the visible CHE. The final drawing interrupts only positive highlights within 1.70 m of the axis and 20 cm vertically of 4.42 m. This is an inferred clearance for the applied lettering. Dark joints continue through it. The old fully painted repeat still covers all plaster outside it. Fixed-field detail correlation on the lower left rose from .103/.104 to .319/.412 against 87/88. This reflects the loss of the misplaced glazed bay. The paired geometry and glass tone checks are more informative than a single correlation.

## Reproduction

Regenerate the shelter and probes after altering geometry. Run from the repository root.

```sh
node --test tests/pomoneGlazing.test.mjs tests/pomone.test.mjs
COMPARE_IDS=A45587S COMPARE_DIR=.test/garden node tools/compare.mjs --raw
.venv/bin/python research/pomone-opening.py .test/garden/A45587S-salons.png
.venv/bin/python research/pomone-salons.py .test/garden/A45587S-salons.png
```

The [projection study](../pomone-opening.py) prints the provisional September fit, native projections, ranges from omitting one fitted anchor at a time and rail heights. Pass one or more 1293 × 865 raw comparison crops to include the luminance samples. The old jamb control uses the outer edge of the casing in the wall plane. Assembly checks use actual first hits for the letters and their gaps, exposed wall, stepped recess, lights and bars. The old arrangement fails the geometry test. The revised Pomone hall has 49,281 triangles instead of 49,341 across the same nine batches. The five fewer box instances require no new map, draw or pass.
