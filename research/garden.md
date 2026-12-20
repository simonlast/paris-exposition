# Pomone garden · east stair and gallery

## Photographic evidence

[A45587S, Roger Dumas, 22 June 1925](../public/photos/full/A45587S.jpg) shows five bright tread edges, sloping borders, a railing and two planted urns flanking the top of the stair. A third urn stands farther left. A low rectangular plinth is visible under the nearer left urn. Behind them the gallery has recessed openings, narrow grids on the piers and repeated beaded curves across a dark band. [Musée départemental Albert-Kahn](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a3b6), Département des Hauts-de-Seine, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

[A47096S, Auguste Léon, 24 September 1925](../public/photos/full/A47096S.jpg) looks across the garden from the Pavillon du Gant. The stair, flanking urns and gallery repeat at right. Use it to check their arrangement. The foreground pavilion still obstructs a reliable match from this position in the model. [Musée départemental Albert-Kahn](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-pavillon-du-gant-grenoble-sur-l-esplanade-des-invalides/617a7a42cf8b8968b337a517), [CC0](https://creativecommons.org/publicdomain/zero/1.0/).

## Registration

On the full 2560 × 1900 June scan, the bright stair bands at x = 1650 fall near rows 1687, 1655, 1626, 1600 and 1568 from bottom to top. The three rim centres read approximately (1378, 1363), (1598, 1347) and (2183, 1310), measured from the top left. The visible bodies span about 116, 156 and 234 pixels. The railing partly conceals the first.

[The projection test](../tests/garden.test.mjs) uses the [registered camera](../src/matches.ts) and the built instances. It checks the five bands separately and measures ten landmarks at the lowest and highest step ends and the feet and rims of all three vessels. Each edge must be within 16 pixels, roughly half a tread interval. Landmark limits are 1% of plate width RMS and 1.5% maximum. The ends partly disappear behind the borders. These checks measure agreement with a photograph used in fitting.

The [model](../src/model.ts) estimates a 5.35 m clear width, 1.40 m run and 0.634 m rise. [Walking tests](../tests/pomone.test.mjs) check the ascent, planting borders and gaps between piers. The [garden geometry](../src/pomoneGarden.ts) approximates the gallery depth, vessel profiles, planting and frieze. The photographs do not resolve the precise finishes or individual tesserae.
