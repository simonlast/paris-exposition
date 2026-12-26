# La Maîtrise · Galeries Lafayette · plot 40

[Atlas](README.md) · [Clichy](clichy.md) · [Pomone and gallery 50](pomone.md#cadé-and-the-garden-gallery)

**A45572S is the public comparison from the garden.** This frame connects a second end of the long shop arcade to a pavilion, with an intervening flight of steps. It tests three distances in a single exposure. A45532S reverses the view across the landing. Save the September views for the other flank of the building.

## Evidence

All four autochromes are from the Musée départemental Albert-Kahn. Dates and rights follow the [image catalogue](../../public/data/images.json), which also lists the museum accession links. Positions below are approximate pixels from the top left at the stated image size.

| Station | Visible checks |
|---|---|
| [A45572S, native 2560 × 1900](../../public/photos/full/A45572S.jpg) · [Roger Dumas, 22 June 1925](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Pavillon_des_Galeries_Lafayette%2C_dit_Pavillon_La_Ma%C3%AEtrise_et_galerie_des_Boutiques_Fran%C3%A7aises_-_A45572S.jpg) | The upper front edge of the projecting room runs from about (1435,633) to (2032,564). The large central ground-floor light spans x1648–1833, y1089–1351. Four narrow windows step away around the return at x2206–2370. Across the garden stair two light vases have rims near (273,1212) and (935,1247). Six bright tread edges are visible near x630. |
| [A45532S, native 2560 × 1900](../../public/photos/full/A45532S.jpg) · [Auguste Léon, 18 June 1925](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Pavillon_des_Galeries_Lafayette%2C_dit_pavillon_de_la_Ma%C3%AEtrise_-_A45532S.jpg) | Compare the corner of the upper room near (128,144), the dark diamond window x130–173, the hedge, vase bases near (320,536) and (720,574), reddish rails and pale landing. At both ends a railing stops beside a vase. Do not continue it across the stair. |
| [A47095, native 2560 × 1900](../../public/photos/full/A47095.jpg) and [A47094X, preview](../../public/photos/A47094X.jpg) · [Léon, 24 September 1925](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Galeries_Lafayette_-_Pavillon_La_Ma%C3%AEtrise_-_A47095.jpg) | Treat the pair as one station. In A47095 the seated figures at x86 and x373 bracket a recessed side entrance. Check the direction of the curved return and the pergola at x406–634. Another flight near the right edge heads toward the gallery. The June pair of vases cannot be assumed here. |

Dumas’s image is [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Credit the photographer and museum, link the source and licence, identify changes and retain the licence for adaptations. The catalogue identifies Léon’s views as [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

## Interpretation and limits

[La Construction moderne, 6 September 1925, pp. 578–583, plates 193–194](https://www.citedelarchitecture.fr/sites/default/files/documents/2025-04/pagesdefrapn02_com_1924-1925_049192536pavillongalerieslafayette_compressed.pdf) gives the ground plan, upper floor and section on pp. 582–583. The architects were Hiriart, Tribout and Beau. The ground plan on p. 582 has its principal entrance at the left. Use the section to distinguish the taller central approach from the two side approaches. The text describes twelve central steps and two intermediate landings, four steps to each lateral landing, gold-edged display cases and four rounded piers with flower boxes. These belong to the pavilion. The separate flight between the large vases in A45572S serves the gallery terrace.

The article describes box hedges on the terraces and flowering pergolas. The photos support two narrow upright plants and low shrubs against the lower garden wall. Flower species in the freestanding vases, individual colours and exact planting intervals remain uncertain. The repeated grille and scrolls support a common design for gallery 50. Matching their shape alone cannot identify a particular bay or prove equal depth at both ends.

## In the simulation

The [plan transcription](../../tools/plan.py) places the centre at u238, v779. On the [working grid](../../src/world/places.json) this gives X40.90, Z228.89 m, 54.61 m south of the centre of the southern Clichy envelope. See the [June registration](../maitrise/README.md) and [independent reviews](../reviews/M92.md).

## The three approaches to La Maîtrise

The rebuilt exterior uses the [published plans, section and plates 193–194](https://www.citedelarchitecture.fr/sites/default/files/documents/2025-04/pagesdefrapn02_com_1924-1925_049192536pavillongalerieslafayette_compressed.pdf) in *La Construction moderne*, 6 September 1925, and the four Albert-Kahn photographs above. The plans describe one building. The two June views and the September pair show different sides, grades and stages of occupation. A47095 and A47094X provide essentially one check of the southern side. The paired urns in A45572S flank the garden steps to gallery 50, a separate flight.

### Position and level

Set the centre of the hall at X40.90, Z228.89 m. X increases east, Z south. Relative to the hall the main façade faces west. In the p. 582 scan at the original page scale, put the hall centre at pixel (724, 1006) and divide by 47.9 pixels/m, allowing for page skew. For pixel offsets u right and v down, use X = (u − 0.011v)/47.9 and Z = (v + 0.011u)/47.9. This is a working alignment, not a survey of the demolished building.

* The four fluted shafts sit at (−9.30, ±3.50) and (−3.28, ±9.30) m. The shallow steps project in front of the shafts. The central glass stands almost five metres farther back at X−5.166.
* Subtract the plan datum 33.40 from its spot levels. The side porch rises to 0.83 m, the lateral threshold to 1.16 m, the middle landing to 1.49 m and the main door to 2.82 m.
* **The stair counts disagree.** The text describes twelve central steps and two intermediate landings, with four steps at the sides. On the drawing and plate 193 a closer fit is nine rises to the first landing and eight more to the door, about 0.166 m each on 0.28 m treads. The reconstruction uses that reading. For each lower porch it counts four treads plus the landing nose as five rises, followed by two short threshold steps as suggested by plate 194. The walking surface smooths the rises and stops at the closed entries.
* The north return at Z−10 has three lights between about 1.51 and 3.89 m and a fourth window with a diamond. A47095 and the plan support just one broad light in the corresponding southern wall. The 5.64 m parapet lowers to 4.91 m in front of the terrace planter, leaving the planted trough visible. The upper tea room is set back to |Z|9.237 m and rises to 8.50 m.

### What to look for

A45572S and A45532S jointly constrain the corner, windows and pergola. The four tall narrow lights on the curved stair enclosure were described in the journal. The first model swallowed the fourth behind a rectangular wall. With the corrected junction the upper centres project in A47095 at x269, 282, 300 and 323 in the 960-pixel comparison, against about 267, 278, 296 and 321 in the plate. Portions of the lower lights can be hidden by the terrace furniture. These are checks after fitting, not independent estimates of lens accuracy.

Approach from the west to see the central radial glass above the dark doors. The account credits Maurice Dufrêne, the architects and Gruber, describes gray and gold facets around a cut centre and mentions the silvered cases displaying ceramics and glass. The model builds raised rays, folded diamonds and the central boss. Individual facets, reflected colours and the exact shelf contents are estimates. The side entries use physical lettering. The façade lettering follows the visible words with approximate strokes. The four gilded seated figures share one simplified form. The photographs do not resolve their individual attributes well enough to copy them. The parasols appear in the published views, so their grouping and colours are provisional, especially against the September photographs.

### Checks and limits

Run `node --test tests/maitrise.test.mjs`. The tests raycast the assembled exterior, check tread heights and headroom on all three approaches, sightlines to the main door and both shelves, and the distinct lower openings and planter recesses. Simply turning a rectangular lintel 45° sent both inner corners into the central stair. A mitred soffit restored the opening. The hidden backs of the oblique cases still masked the central shelves, so their thickness was reduced from 0.97 to 0.422 m while keeping the visible plane fixed. At local X−7.798, Y2.132 the nearest hit now reaches the shelf near |Z|2.73 instead of the backing at |Z|2.66.

The pavilion on its own uses 1,764 placements and 48,048 triangles. Counting transforms, colours and the shared geometry once gives about 278 kB before the separate garden. Reusing the Clichy lettering builder left the position, normal and index arrays of its four existing sign groups unchanged. The remaining weaknesses are the plain rear openings, the regularity of the case stock and roof foliage, simplified gilded figures, and a more opaque and reflective central panel than the historical glass may have been. The exterior does not reconstruct the interior rooms or allow visitors through the doors.

### Opposite the urns

A pale figure stands in line with the garden staircase. [A45572S](../../public/photos/full/A45572S.jpg) shows the profile at x2107–2230, y1048–1578, including the long fall at the side, an arm rising above the head, a straight support and a curved foot above a rectangular plinth. In [A45532S](../../public/photos/A45532S.jpg) it stands behind the right-hand rail, around x851, y405–551 on the 960 px preview. The two views intersect near X35.98 Z208.12 m, top at Y3.17, plinth top about 0.48 m. Treat these as working estimates. In particular the other architectural controls permit changes to both camera positions. The neighbouring [A45499S](../../public/photos/full/A45499S.jpg) looks north from Z191.45. Its closer figure at x135–415 y653–1695 supplies a comparison for the raised arms and the hanging relief. It cannot be this same object at the same site. The face, carved pattern, reverse, turf boundary and exact material are interpretations.

The six front risers reach a terrace about 0.80 m high. The camera at the northern end in A45532S is consistent with standing on it. The northern stair and end protections are provisional access. [A47095](../../public/photos/A47095.jpg) supports a flight at the southern end, with its far limit cropped. The two large urns at X45.03, Z204.575 and 211.625 m give centres near x272 and 940 in A45572S and 720 and 322 in the reverse preview. The [walking check](../../tests/maitriseGarden.test.mjs) probes actual supports, foot clearance, the reverse railing and entry to the raised aisle. Stair height underfoot interpolates between treads with at most half a rise of discrepancy along the sampled routes.
