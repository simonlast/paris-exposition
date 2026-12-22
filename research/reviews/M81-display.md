# Herbst · furniture and fixtures

**Superseded on 22 December 2026.** The shop now follows report plate XXX and is baked by `tools/storefront/herbst.mjs`. The files this page tested are gone. Its readings of plate 37 still hold.

Use the printed positive on the right in [Napolitano, figure 8](https://www.chartes.psl.eu/sites/default/files/public/media/document/2026-02/08-napolitano_cjm2020-23-02-2026.pdf#page=15), René Herbst plate 37, and the [shop registration](../bridge-survey/herbst/README.md). The JPEG plane extracted directly from the PDF can display with reversed values if its decoding instructions are lost. Check the pale fascia and bright sky against the page. The front floor lamp has a dark post and the upholstery is substantially darker than the sky. The dark silhouette beside the lamp may be a figure or a reflection. It has been left out.

The unscaled display uses physical metres. Positive local X points right from the street and positive Z faces the avenue. The chamber floor is .285 m above the centre datum. The high light's rim lies above the first curtain edge. Seat it in the vestibule with a dark frame and translucent-looking faces. The second lamp stands just in front of the river aperture. [Maciet 309-20-69b](https://dr.madparis.fr/IMG/jpg/maciet-309-20-69_expo-1925-herbst2.jpg) independently shows the wide triangular light, divided face, narrow stem, three splayed feet, veil and upright folios. [Maciet 309-20-71c](https://dr.madparis.fr/IMG/jpg/maciet-309-20-71_expo-1925-herbst3.jpg) shows upholstered sides within dark wood, doubled uprights and a clipped cushion. Use these for construction, with the positions from the frontage. Neither establishes an identical arrangement of furniture. The upholstered block overlapping the right-hand chair, the small vessels, the folio grouping and the stepped foreground card are provisional. No legible text is claimed on the card. No illumination is painted into the mesh.

## Native projection

The source is 665 × 814 px. Bounds refer to the projected geometry before glass, stiles, curtain and sill occlusion. The [study camera](../../tools/studies.mjs) was fit to the architecture and balusters. Display features were withheld. Width and distance are coupled at a single station. The following checks support silhouettes, not unique depth.

| Feature | Plate estimate | Display |
| --- | --- | --- |
| Porch lamp | x231–425 y315–357 | x232–424 y317–357 |
| Standing lamp | x289–340 y455–477 | x286–338 y456–477 |
| Right-hand back cushion | x390–440, top y561 | x374–436, top y561 |
| Case at left end of table | x238–279, top y589 | x240–278, top y591 |
| Front left stand | x143–224, upper edge near y623 | x143–226, upper edge y630 |
| Small upright circles | near x314 y570–588 | x315–320 y572–590 |

The first light upholstery and regular empty uprights left too much blank white. The second study used darker material, folded lamp ribs and visible spines. The first left stand projected at x187–272. Moving it closer to the curtain and towards the left reveal places the top at x143–226. The revised cabinet clears the side wall by 24 mm and the deepest curtain fold by about 88 mm. Remaining risks are the uncertain lower-right overlap, the degree of floor reflection, and the apparent brightness of the wood and card through glass. Depth and polish are less constrained than the front profiles.

The support test, since removed, checked the actual transformed triangles and the clear limits at the shell. All 119 pieces join the floor or ceiling through surface contacts within 0.1 mm. Dropping the high lamp by 33 mm fails. This is a geometric attachment check and leaves appearance in the lit views for separate review. The display uses six shared shapes including a common cube, about 21.7 kB counting attributes and instance data, and 2,968 triangles before shared geometry savings.

```sh
node --test tests/herbst.test.mjs
COMPARE_DIR=.test/herbst node tools/compare.mjs --study --raw
QA_DIR=.test/herbst node tests/snapshots.mjs herbstFront herbstLeft herbstInside herbstRear
```
