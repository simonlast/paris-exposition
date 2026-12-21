# Pomone · octagonal cases at the foot of the stair

## Two different kinds of evidence

The October photographs [A47152S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d0) and [A47153S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d1) give the front silhouettes and relative tones. Their very similar viewpoints leave the side profile poorly determined. See the [M68 measurements](M68-cases.md) for the crop registration and previous straight-sided estimate.

Roux-Spitz, *Bâtiments et jardins*, 1928, figs. 26–27, reproduced by Camille Napolitano in [fig. 6, p. 75](https://www.chartes.psl.eu/sites/default/files/public/media/document/2026-02/08-napolitano_cjm2020-23-02-2026.pdf#page=14), adds a plan and a cutaway. In the embedded 1234 × 648 figure, inspect the 40 px squares around (187,576) and (420,578). A 5 m scale runs about 123 px. The two square bases span 32–33 px. Each contains three concentric octagons about 24–25, 17–18 and 12–13 px across the flats. The cutaway at (1195,370) shows an upright faceted body above the square foot, with a lower pointed rim and a taller crown inside it. The drawing gives the shape more reliably than the exact installed dimensions. One pixel represents about 4 cm.

The cases stand 9.32 m apart. Each 1.012 m octagonal body has a .419 m front flat. The 1.32 m square foot shares its rear portion with the landing and meets its cap at the same height. Folded faces rise .411 and .639 m above the case, with 18 mm returns seated 19 mm into its top. Completing both rings with eight folds each is an inference. The side-facing folds account for the narrow upturned edges beyond the broad points. The sources do not identify the material or establish a function such as lighting.

## October controls

Use the native 2560 × 1900 A47152S coordinates, x right and y down. A47153S confirms the edges after the local shifts in the previous study. The western pair is seen from the right, so the exposed outer edge includes a side-facing fold.

| Visible outer points | Photograph | Octagonal model |
| --- | --- | --- |
| West lower | (490,1326), (609,1325) | (487,1321), (607,1322) |
| West upper | (506,1296), (598,1300) | (504,1293), (591,1294) |
| East lower | (1655,1308), (1754,1308) | (1655,1308), (1754,1307) |
| East upper | (1667,1277), (1738,1278) | (1669,1278), (1741,1277) |

The largest horizontal residual on the west falls from 36 to 7 px without moving the camera. The upper centre remains faint in both scans.

Use the same [relative value samples](M68-cases.md#relative-values) with the revised wall setback and regenerated sky exposure. The east case body, front centre and two upper patches give .771, .842, .962 and 1.032 relative to the bare wall. The upright contrast check gives .951 against .883 and .845 on the photographs. The right upper fold and the narrow upright highlights remain brighter than observed. Neither the original finish nor a precise sun direction can be established from these crops. Reusing exposure from the previous wall makes this comparison invalid because the new surface is 54 cm farther back, exceeding the 37 cm normal offset of the sky sample.

Run `node --test tests/pomoneGlazing.test.mjs` for both cases, all 32 closed folds, contact through the lids to the foot, 24 grazing views and the eight outer points. In the model, neighbouring folds clear one another by at least 30.7 mm on the lower ring and 27.9 mm above. The revision adds 1,280 triangles and retains the same opaque batches. Inspect the walk from (25.04, 103.25), eye 1.62 m, yaw 134°, pitch 20°, then (28.5, 99.1), yaw 149°, pitch 23°.
