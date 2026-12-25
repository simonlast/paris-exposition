# South portal · width and position

The April and May 1925 photographs support widening the smaller portal toward the Invalides. Its exact position along the street is still uncertain. This study compares the [gallery at ddcab1e](https://github.com/simonlast/paris-exposition/blob/ddcab1e/src/street.ts) with the [survey cameras](survey.md). The northern end needs separate evidence.

## Count before scale

[Auguste Léon, A73764X, 12 May](../public/photos/full/A73764X.jpg) and [Agence Rol 100132, 21 April](../public/photos/full/751.jpg) show the west face. Between the central arch and the south portal I count four tall piers with three pairs of curved bays between them. This agrees with the model's six bays. Bays alone do not establish the number of shops. [Rol 100313, 28 April](../public/photos/full/753.jpg) looks north along the road. The eastern row above the crowd provides an independent check on the repeating piers and roof.

The table uses approximate horizontal coordinates in the full scans, from the left edge. Follow the same face from the centre southward. Mark the centres of the four raised pier caps and the two outer tips of the portal's dipping cornice.

| Scan | Pier centres in pixels | Cornice tips | Width in pier spacings |
| --- | --- | --- | --- |
| A73764X · 2560 wide | 657, 891, 1125, 1363 | 1457, 1578 | 0.51 |
| 751 · 8470 wide | 4041, 4551, 5235, 6189 | 6607, 7314 | 0.48 |
| 753 · 8461 wide | 2224, 2407, 2634, 2923 | 3035, 3245 | 0.54 |

To correct for oblique viewing, label the piers `i = 0, 1, 2, 3`. Solve `a + b i − c i u = u` by least squares for image column `u`. Evaluate `(u − a)/(b − c u)` at each tip and subtract. This assumes equally spaced piers and approximately coplanar caps. The original model gives 3.00 / 11.50 = **0.26**. Perturbing all six picks in each image independently by ±4 px on Léon's scan and ±16 px on the Rol scans gives ranges of 0.44–0.58, 0.42–0.55 and 0.35–0.84 over 64 sign combinations apiece. These are sensitivity checks. They exclude errors in the assumed plane and spacing.

## Metric check

Hold the [original cameras](https://github.com/simonlast/paris-exposition/blob/ddcab1e/src/matches.ts) fixed. Solve for each tip's z along the west gallery at x = −14.138 m for the projecting cornice and −14 m at the opening. Use model heights above deck of 8.69, 6.73 and 5.112 m respectively. The opening marks below are approximate where a lamp or the far row overlaps the outline.

| Span | A73764X pixels | 751 pixels | Inferred widths in metres, same order | Original | Revised |
| --- | --- | --- | --- | --- | --- |
| Cornice tips | 1457–1578 | 6607–7314 | 5.23, 5.47 | 3.00 | 5.30 |
| Flat underside | 1474–1567 | 6707–7256 | 4.03, 4.24 | 2.32 | 4.12 |
| Opening where the slopes begin | 1423–1616 | 6465–7635 | 8.35, 8.91 | 5.25 | 8.60 |

The tips give midpoint z ≈ 46.3 m on A73764X and 49.9 m on 751. The 751 fit already used the portal centre. Its agreement with the model there is expected. On the 960 px Léon preview the four pier centres originally missed by about 0, +15, +29 and +40 px, then the portal by +31 px. The mismatch accumulates along the run. Moving only the arch would leave the piers misplaced.

Aligning vertical edges in the pylon and shop crops gives apparent leans of about −0.4°, +2.3° and −1.7° respectively, positive when drifting right downward. Removing these approximate tilts changes the three width estimates by under 0.01 pier spacing. Roll matters more for heights. The small tilt in A73764X cannot explain its horizontal miss.

## Revised geometry and remaining errors

Both [southern openings](../src/places/bridge/shops/portals.json) retain their centres at z = 49.875 m and their previous heights. The first two bays retain the measured LINA camera alignment. Sharing the reduction across the next four bays gives a 5.331 m pitch. The short end block loses the same 1.675 m, bringing its returns up to the pier. This division of the available space is provisional. The [walk checks](../tests/model.test.mjs) cross both new edges of the passage and check clearance around the shifted trim.

After the [pylon and camera revision](survey.md#bridge-pylons), the [width test](../tests/matches.test.mjs) projects 123, 95 and 199 px on A73764X, and 681, 530 and 1111 px on 751. All six widths agree within 5.1% of the measured spans. This checks geometry before occlusion. In the rendered 751 view the near shaft now clears the opening but still hides the right pier. The sculptural lamp in front is absent. On A73764X the cornice midpoint still projects about 74 px right and 50 px high in the full scan. Keep 753 as a check on the east row until its camera is independently constrained.

## Four-cap frame revision

The [paired camera study](bridge-survey/leon/README.md) supersedes the previous dimensional test. [Six western marks](bridge-survey/leon/gallery.csv) agree on Z 49.79–49.93 m for the centre. Retain 49.875 m and use half widths 4.20 m at the spring, 2.00 m at the flat soffit and 2.56 m at the top lip. The west wall projects 0.54 m beyond the adjoining shop row. Its lip projects another 0.138 m. The intersections of corresponding rays span approximately X −14.42 to −14.76 m. The exact returns are ambiguous.

On Rol 751, the lower ends of the slope are around v 2260 and 2125. The bright cross bands are around v 2310 and 2170. The spring is approximately 25–30 cm above the top of the fluting. The model uses heights above the local deck of 3.57 m for the band, 3.86 m for the spring, 5.88 m for the soffit and 7.60 m for the high tips. The shoulder curve and 0.55 m central dip follow Rol's silhouette. The end glazing heights and illumination are provisional. The eastern opening shares the section pending a second view. Only the western wall has the measured outward projection.

The two camera fits disagree in world height by up to 32 cm at the spring. The [registration tests](../tests/matches.test.mjs) check both ends at native resolution, including the offsets. The largest residual is about 4 px on Léon and 40 px on Rol. These are fit residuals, since both photos already informed the dimensions. In addition, `npm run test:geometry` checks for a continuous solid face across both western returns at four heights. The preceding pier and roof heights still need separate correction across the gallery.
