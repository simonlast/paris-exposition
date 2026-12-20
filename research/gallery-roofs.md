# Rooftops between the bridge piers

A steep roof crosses each shop row from one tall pier to the other. The evidence for this arrangement comes from comparing different directions. The absolute heights, eave width and colours remain estimates.

[Rol 100132](../public/photos/full/751.jpg) on 21 April 1925 seems to show an almost uninterrupted roof above the west row. Look closely at columns 4470–5710, rows 1720–2370. The eave runs into the side of the next partly concealed capital. In this view the perspective compresses the gaps between different pairs of piers. Across the river, [Léon A73764X](../public/photos/full/A73764X.jpg) in May shows sky above the scalloped bays. On [A47104S](../public/photos/full/A47104S.jpg) in September the nearer and farther piers separate. At columns 1580–1636 the lit sloping face and the thin dark line below it run between them. A longitudinal ridge at the same height would close those gaps.

## Checking the fit from the quay

On Rol, use each near pier top as a local height reference. The film registration is less certain than these short offsets. Project the 5.5 m separation across the shop at each pier and measure down to the crest and eave. With a half width of about 0.72 m, the three estimates give a ridge near 8.1–8.2 m and eave near 7.05 m above the local deck. The following numbers are pixels in the full 8470 × 6167 plate.

| Near pier column | Pier, ridge and eave rows | Observed drop from cap to ridge | Model drop |
|---:|---|---:|---:|
| 4041 | 1854, 1953, 2048 | 99 | 97.1 |
| 4551 | 1825, 1945, 2057 | 120 | 113.7 |
| 5235 | 1766, 1905, 2045 | 139 | 134.7 |

These three points informed the shape. We lowered the ridge from 8.20 to 8.13 m when revising the pier capitals. The table uses the revised tips. The cap positions themselves are still 144–203 px too far left across the two long rows in Rol. No pier or camera was moved.

## Checks from the street

The reverse side above SIEGEL on [A47154](../public/photos/full/A47154.jpg) gives a separate edge check at columns 1125, 1140, 1160 and 1180. On the full scan the visible roof begins near rows 718, 720, 722 and 724. Before adding the links the matching view first met the shop at rows 793, 779, 757 and 731. With the roof it meets the shop at 719, 721, 724 and 726. The mean absolute vertical discrepancy on those four adjacent samples falls from 44 to 1.5 px. It describes only the exposed section of one ridge.

[A45530](../public/photos/full/A45530.jpg) shows another dark pitch framed by two pier tops above GIMEL at x193–429, y1045–1180. [Rol 100313](../public/photos/full/753.jpg), x3200–4570 and y1300–1900, supports a transverse pitch on a terminal block. Its short bay and the number of terminal piers need further study. Repeating the link over all existing pairs is an inference. The pale edge below the pitch is visible on Rol, but its construction and any slope seams remain unresolved.

The [physical checks](../tests/galleryRoof.mjs) run with `npm run test:geometry` on the street already built for that test. They check the pitch, lip, low spaces, three Rol offsets and visibility from the Lina camera. The 20 static assemblies add 800 triangles and two opaque batches to the street. In eight initial browser checks each view used two additional draws and up to 800 extra triangles. There is no alternate model for individual pictures.

## South gallery height check

The gilded group in [A47154](../public/photos/full/A47154.jpg) stands clear between two shop towers. In the model only 28% of its projected silhouette clears the shops. Moving the portal centre from 49.875 m to either 46.25 or 51 m did not reveal the figure. The second pier at 21.25 m blocks most of it. Moving the portal south also improves the horizontal fit in [Rol 751](../public/photos/full/751.jpg) while worsening it in [A73764X](../public/photos/full/A73764X.jpg).

We checked equal reductions of 12–32 cm per pair of shops on both southern rows, allowing for the bridge deck’s 48 cm fall. The model still exposed only 27–28% of the figure and lost all three sightlines to the [transverse roof](../tests/galleryRoof.mjs) above SIEGEL. A camera refit exposed 37% but left the figure low and slightly weakened the full-frame match. Keep the current physical heights and portal station pending a separate check on the pylon height, camera and gallery scale. The visible fractions depend on the current simplified sculpture.
