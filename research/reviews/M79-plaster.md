# Pomone · what the exterior evidence supports

## Material

The strongest period construction note is [L’Architecte 6, June 1925, p. 63, plates XL–XLI](https://gargantuart.com/books/l-architecte-1925-06). The accessible transcription describes mixed iron and wood construction and says “les revêtements extérieurs sont en staff décoré”. That is decorated fibrous plaster cladding. A complementary period account, [Hiriart, Vient de paraître, special issue Paris 1925, p. 151, reproduced in note 3](https://doportoenaoso.blogspot.com/2025/07/), specifies “Le revêtement en plaques aux champs rehaussés d’or”. This suggests gold accents on the panel fields. Lionel Landry’s account in note 1 also describes the oblique divisions. The second source is a later transcription of the French text. Neither account specifies a metal relief, depth, exact pigment, thickness of gilding, paint recipe or specular response.

Treat the decorated ground as a wall finish. Retain a subdued warm ochre-brown line against light cream, paired with lighter accents where photographic polarity changes. Do not claim those RGBs as measured original pigments. The crisp projecting cornice and grille throw displaced shadows. The narrow zigzags and shell fans show no corresponding displacement in the readable areas. Surface masks on the actual wall faces are warranted. Very shallow worked relief remains possible. The entrance glazing, window lattice and band of beads remain separate physical details.

## Evidence at native scale

Musée départemental Albert-Kahn, Archives de la Planète. October front by Auguste Léon [A47152S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d0) and [A47153S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d1). June garden by Roger Dumas [A45587S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a3b6) and [A45588S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-pavillon-du-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a3b7). These are pairs of exposures from two stations. A matching shape across one pair confirms a mark better than it confirms depth or material.

- Both front tower chamfers, breast walls under the glass, the recessed salon wings and upper drum carry patterned fields. Fine dotted chains, graduated scallops, acute stepped lines and a few light fan-shaped strokes have different weights and interruptions at turns. The field is substantially broader than a few gold outlines. It does not imply a uniform repeated covering across every part of the tower.
- October east inner fan and western core already track the source fairly well. In M78 the western fan detail RMS is 4.49 versus 3.69 and 4.66. The western angle gives 4.80 versus 5.50 and 7.07, high dots 2.07 versus 3.06 and 3.85. Pale and dark assignments matter more here than turning up all contrast. The identical repeats in the eastern background are more assertive than weak upper traces support.
- June signed forward dots are +9.74 and +16.88 versus +17.44 simulated. Shells are +9.29 and +18.78 versus +16.37. Dark return dots are −5.98 and −12.31 versus −9.19. The upper dots at x971–996 y672–706 measure −0.04 and +1.44 versus −6.68. These exposures support different visual weights on adjacent facets. They do not warrant copying the lighting into the artwork.
- The weak western cheek x804–817 y1195–1421 is partly a shadow problem. Across x816–829 column means fall by roughly 52 and 76 values in the two photographs versus 4 before the simulated gate. Gaussian 1.4 minus 5 px RMS detail is 3.50 and 4.90 versus 1.03. Demean each column before attributing this to pigment and photo agreement falls from .81 to .54, RMS 2.33 and 3.10 versus 1.00. Reconstruct the short line turning from x799 y1225 and the folded accents x771–801 y1355–1403 first. Avoid a painted shadow or invented vertical joint on the entire cheek.

## Reproduction

From the project root, use the registered M78 render crops and the existing scripts.

```sh
.venv/bin/python research/pomone-fields.py .test/m78/qa/raw/A47152S-walls.png
.venv/bin/python research/pomone-salons.py .test/m78/qa/raw/A45587S-salons.png
.venv/bin/python research/pomone-coverage.py .test/m78/qa/raw/A47152S-walls.png
```

Local western measurements use native 52 coordinates and sample 53 at (x−9,y+5). The wider field and salon scripts use their own documented registrations and apertures. M78 numbers precede the M79 material changes. Texture luminance, photographed values and signed local contrast are distinct diagnostics.
