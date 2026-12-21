# M78 · The Sauvage gallery beside Pomone

**Keep the G2 pier and soffit with the G7 flower heads.** Keep the shop glass where it is pending better evidence for the depth of the passage. These carved groups belong to the Galerie des boutiques françaises at plot 50. Pomone’s exterior wall decoration is a separate surface.

## Evidence and registration

[La Construction moderne, 6 September 1925, pp. 577–578](https://www.citedelarchitecture.fr/sites/default/files/documents/2025-04/pagesdefrapn02_com_1924-1925_049192536pavillongalerieslafayette_compressed.pdf) credits the front photograph to Paul Cadé. The account of Henri Sauvage’s gallery describes 21 shopfronts, glossy black finishes, piers with rounded sides and five red grooves, open gold trelliswork, a thick half-octagonal hood, cream carved flowers and trailing foliage. It describes small illuminated cubes and a black ceiling curving into the shopfronts, with red recesses. The photograph shows a Siegel display. Its place along the row remains uncertain.

For the readings below render the journal page at 1429 × 1910 and subtract (95, 260) from full-page coordinates. Fit the **facade plane** with the 5.902 m bay spacing. The approximate repeat gives 123.94 m for 21 bays, compatible with the 125 m gallery identified in [A47099](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-galerie-des-boutiques-francaises-125-m-le-long-de-la-gare-des-invalides/617a7a42cf8b8968b337a51a). Use coping rows 81, 78, 77 at 7.36 m, heads (80,334), (578,332), (1069,326) at 4.41 m and plaque feet (86,586), (581,578), (1066,575) at 1.62 m. These are model heights, so the exercise checks proportions. The local approximation below, with X in metres from the central axis and H = height − 4 m, has about 2.4 px RMS on the fitted coordinates.

```
u = (578.622 + 84.205 X − 0.726 H) / (1 + 0.00138 X)
v = (370.066 − 0.195 X − 87.238 H) / (1 + 0.00138 X)
```

The central pier edges, withheld from that fit, are roughly x505–653, equivalent to 1.77 m with at least 0.1 m uncertainty from the dark boundaries and projecting sides. G2 brings the widest collar from about 1.06 to 1.62 m and keeps the existing 255 mm pitch, close to 22 px here. A thin projecting lip approximates the highlighted edge of each band. The inner profile of the groove and the ceiling radius remain estimates.

The 2560 × 1900 autochromes are from the Musée départemental Albert-Kahn, Département des Hauts-de-Seine. Roger Dumas photographed [A45587S](../../public/photos/full/A45587S.jpg) and A45588S on 22 June (CC BY-SA 4.0). Auguste Léon photographed [A47099](../../public/photos/full/A47099.jpg) on 24 September and [A47152S](../../public/photos/full/A47152S.jpg) and A47153S on 5 October (CC0 per the image catalogue). The following first-hit spans use the existing June and October poses. The September study uses a **provisional** pose at (50.56, 2.03, 129.196), yaw 25.5°, pitch 0°, vertical field 35.61°, shift .202. Do not treat that view as a new registered station.

| Row | Earlier model | G2 | Photo reading |
| --- | --- | --- | --- |
| June y1329 | 1869–1953 | 1860–1953 | ~1854–1954 |
| September nearest y1090 | 1694–2050 | 1657–2062 | ~1655–2064 |
| October return y1368 | 224–315 | 224–334 | right edge partly obscured |

The next pier in September still lands roughly 20 px left. The article explicitly warns about photographic depth and reports **2.20 m** between portico and shops. The main model body ends at x57.060 and the glass at x60.245, leaving 3.185 m, or 3.179 m from the plinth. Extending a solid pier to x58.045 would cover exposed background out to x2021 in June and x2324 in September. The article also describes hollow piers with benches. Their recesses and circulation limits remain unresolved. The short end heels, passage to x59.7 and daylight slot around the first pier are retained. The bright fitting beyond the June opening is unplaced.

## The seven heads

Cadé x538–622 y330–405 shows a triangular crown of overlapping ribs. The small central bunch near x583 ends around y391, above the outer drops at x542 and x613 near y400. The dark apron changes direction on either side. Immediately below, around x570 y420 and x590 y431, two unequal whorls merge into a ragged surround. The left eye is ambiguous among the folds below it. A47099 x1643–1844 y590–950 confirms a projecting underside, flanking drops and relief beside the grille. See [the earlier grille count](M74.md#gallery) and [the interlocked scrolls](M75.md).

G3’s central box and side pieces produced three conspicuous rectangles from below. G5 replaces them with one tapered, half-octagonal part whose five exposed faces, top and underside seat inside the pier. A separate instanced draw allows the dark finish and preserves the clear first hit between hanging clusters. G6 added closed, twisting folds over the hood and staggered hollow roses. G7 turns small overlapping leaves around the grille corners and raises a short fold into the right side of the dark gap. Slightly uneven, angular tips suggest the reported small cubes in daylight. The exact spiral, pendant count, depths, colour and tilt of individual parts are interpretive. The model has no new night lighting.

## Checks and cost

- Run `node --test tests/garden.test.mjs tests/pomone.test.mjs tests/gardenCanopy.test.mjs`. Keep the previous grille, inner and outer drop rays and the existing walk and light controls. For all seven piers also check the staggered eyes and clipped corners from below. The return must bear on its terrace. The southern plinth reaches grade.
- A separate CPU audit intersected triangles in the generated local mesh, grouping the 64 folded leaves, 21 pendant solids and both rose surfaces and linking them through the grille backing, apron and pier core. All had a path to the core. No individual leaf showed an inverted signed volume or crossing between disjoint faces. This tests contact. The historical means of attachment remain unknown. Overlap within each carved cluster is deliberate.
- The old 51,996-triangle subtotal becomes 51,968 at G5, 58,576 at G6 and **61,334 at G7**. G7 exceeds the old 52,000 ceiling. The split accounting measures 44,618 outside the seven heads plus 2,388 triangles per instance. The shared indexed geometry is 83,916 bytes, including shafts, bands and upper hooks. The 18-triangle hood is in the 44,618. The separate chairs and border keep their own allocations. Rebuild visibility and lighting before judging an integrated change.

## Visual decision

My G7 assessment is **3.3/4 technical, 3.1/4 aesthetic**. At `galleryFar` the narrow dark space, shortened central drop and two levels of relief read together. At `galleryFlower` and `galleryFan` the earlier paired hexagons become legible rolled flowers. The upper right lip above the pair still reads as a detached eyebrow from a low angle despite physical contact. At very close range the pointed apex, bright angular beads and pinched corners between leaves remain conspicuous. The plain lower spray below the grille is now the weakest nearby carving. The strongest next evidence would be a closer view of that spray and a measured section through the seating recess. Avoid using the gallery’s frontal perspective to infer how far back the glazing should move.
