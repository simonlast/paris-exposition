# Pomone garden · east stair and gallery

## Photographic evidence

[A45587S, Roger Dumas, 22 June 1925](../public/photos/full/A45587S.jpg) shows five bright tread edges, sloping borders, a railing and two planted urns flanking the top of the stair. A third urn stands farther left. A low rectangular plinth is visible under the nearer left urn. Behind them the gallery has recessed openings, narrow grids on the piers and repeated beaded curves across a dark band. [Musée départemental Albert-Kahn](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a3b6), Département des Hauts-de-Seine, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

[A47096S, Auguste Léon, 24 September 1925](../public/photos/full/A47096S.jpg) looks across the garden from the Pavillon du Gant. The stair, flanking urns and gallery repeat at right. Use it to check their arrangement. The foreground pavilion still obstructs a reliable match from this position in the model. [Musée départemental Albert-Kahn](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-pavillon-du-gant-grenoble-sur-l-esplanade-des-invalides/617a7a42cf8b8968b337a517), [CC0](https://creativecommons.org/publicdomain/zero/1.0/).

## Registration

On the full 2560 × 1900 June scan, the bright stair bands at x = 1650 fall near rows 1687, 1655, 1626, 1600 and 1568 from bottom to top. The three rim centres read approximately (1378, 1363), (1598, 1347) and (2183, 1310), measured from the top left. The visible bodies span about 116, 156 and 234 pixels. The railing partly conceals the first.

[The projection test](../tests/garden.test.mjs) uses the [registered camera](../src/matches.ts) and the built instances. It checks the five bands separately and measures ten landmarks at the lowest and highest step ends and the feet and rims of all three vessels. Each edge must be within 16 pixels, roughly half a tread interval. Landmark limits are 1% of plate width RMS and 1.5% maximum. The ends partly disappear behind the borders. These checks measure agreement with a photograph used in fitting.

The [model](../src/model.ts) estimates a 5.35 m clear width, 1.40 m run and 0.634 m rise. [Walking tests](../tests/pomone.test.mjs) check the ascent, planting borders and gaps between piers. The [garden geometry](../src/pomoneGarden.ts) approximates the gallery depth, vessel profiles, planting and frieze. The photographs do not resolve the precise finishes or individual tesserae.

## The chairs, planting and covered walk

Five pale chair backs cross the low bed in the June photograph. Their approximate centres lie at x = 690, 768, 843, 914 and 985 near y = 1535. A separated chair near x = 671 shows the crossed legs in profile. The upper seats overlap at x = 1687–1800 and help distinguish the landing from the opening behind it. The [layout](../src/pomoneSeats.ts) estimates depth from these sight lines and assumes equal-sized chairs on the two levels. The upper row is less certain. Its back rails project about 30 pixels too high. The partial seat at the lower right is still absent. The [walk test](../tests/pomone.test.mjs) now blocks x = 41, z = 122.56 because this point lies inside the raised bed already visible in the model.

From x = 2074–2290, y = 1200–1330 the largest vessel resolves several upright stems, small pale blossoms and leaves that hang past its rim. The back of the long bed rises above a low strip of flowers at x = 400–1190. The rough planting left of the apron and a single tree above the gallery cornice are approximate. The location of the crown constrains a viewing ray. Its depth and 12 m height are a paired estimate. Species, colour, density and exact limits of the beds remain uncertain.

Rectifying the strip at x = 1874–2468 reveals four intervals between successive pier axes. The [gallery](../src/pomoneBeds.ts) repeats a lower hoop over a pier, two beaded hoops flanking a broader ring, and a dark ribbon interrupted by that larger ring. The number of beads, tile pattern, projecting fan profiles and concealed parts at either end are interpretations. The depth of the glazing and the shapes behind the dark panes cannot be read reliably. The model bounds the sun highlight and approximates the strip of visible sky under the gallery roof. The floor uses a half-plane estimate of diffuse sky visibility. The glass does not reflect individual nearby objects.
