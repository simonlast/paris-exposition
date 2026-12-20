# Rue des Boutiques · exterior study

## Evidence

The archive pairs these 1925 photographs by Auguste Léon, Musée départemental Albert-Kahn, with live cameras. Museum records are linked below. The [local catalogue](../public/data/images.json) includes the Commons sources and rights for each scan.

- [A47195](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-une-boutique-d-art-moderne/617a7a42cf8b8968b337a6c3), 12 October. L’Acropole. The angled windows, three bases, shelf heights, panels, lettering and relief are visible. The six coloured transom sections sample this plate. The lower display objects are three-dimensional approximations of visible silhouettes.
- [A45530](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-boutiques-sur-le-pont/617a7a42cf8b8968b3379ef9), 18 June. DELZA. Look for the fine curves on the disc, its suspension, the door on the left, the fluting and alternating coffers. GIMEL is visible across the roadway. The name follows Simon’s correction. The [Sorbonne study](https://hicsa.pantheonsorbonne.fr/sites/default/files/2024-11/architecture_et_evenementsbook_bat.pdf#page=71) gives context for the jeweller. The plate is our source for the lettering.
- [A47154](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-lina-mouton-couture-specialite-robes-de-jeunes-filles/617a7a42cf8b8968b337a5d2), 12 October. Lina Mouton, SIEGEL, a vertical ECKER FILS fragment, projecting awnings and the curb.
- [A73764X](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-boutiques-sur-le-pont/617a7a42cf8b8968b337dafa) and [A47104S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-peniche-amours-et-rue-des-boutiques-sur-le-pont-alexandre-iii/617a7a42cf8b8968b337a51f). River elevations constrain the paired bays, span hierarchy and roof profile.

The [Musée des Arts Décoratifs register](https://dr.madparis.fr/les-boutiques-du-pont-alexandre-iii) lists Acropole at 23 and Siegel at 26 and credits the decorative plasterwork. The [École des chartes study](https://www.chartes.psl.eu/sites/default/files/public/media/document/2026-02/cjm2020-def-ok_v2.pdf#page=70) gives the 5.5 m gallery width used for scale. The height suggested by the plates and the reported pylon height remain in tension. The model uses separate central and lateral arches. Span, height, exact shop positions, lens, light and materials remain estimates.

## Review

1. Search the archive by name or plate number. Use **Match photo**, **Next photo** and **Walk from here**. Returning to walking keeps the ground position and direction and restores walking eye height and field of view.
2. Run `npm run compare` for the three pairs under `.test/comparisons/`. The browser checks that both halves use the same dimensions. Set `SITE_URL` to test a deployment. Locally, `npm run compare -- --details` also renders the three inscriptions and plaster at 900 pixels wide. It uses a sub-frustum of the full plate, preserving perspective. The left and right crops share a single rectangle in reference pixels.
3. Compare the [DELZA face](https://simonlast.org/paris-exposition/#1,11.25,-3.7,1.72,0,24,0,-1,explore), [oblique view](https://simonlast.org/paris-exposition/#1,12.9,-4.5,1.72,-36,27,0,-1,explore) and [plaster relief](https://simonlast.org/paris-exposition/#1,5,-24.12,1.72,90,35,0,-1,explore). Press H to hide controls. In development, add `?reverseLight=1` before the hash in a walking link to change the sun direction.
4. [Camera parameters](../src/matches.ts) use a shifted perspective projection. [Registration tests](../tests/matches.test.mjs) project seven reference points per scan. Reference dimensions are in pixels. Coordinates in the model are metres above the local deck. These checks measure framing against the chosen anchors. Compare the silhouettes, reflections and spacing independently by eye.

The display interiors are incomplete. Unidentified windows stay spare. Repeated mouldings, garment and figurine shapes, ornament depth, colours, metal finishes and glass reflectivity are approximations. The separate exposure and sun choices for each view help study photographs taken in different conditions.

## Surface credits

The active Poly Haven scans are [White Plaster 02](https://polyhaven.com/a/white_plaster_02), [Pavement 03](https://polyhaven.com/a/pavement_03) and [Kloofendal 38d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_38d_partly_cloudy_puresky), all [CC0](https://polyhaven.com/license). The pavement and plaster use OpenGL normals and packed surface maps. The 4096 px sky is tone mapped. Earlier concept atlases remain available to cached builds. The current renderer no longer loads them.

## DELZA detail checks

Use the [left tassel](https://simonlast.org/paris-exposition/#1,10.17,-4.86,1.72,4,40,0,-1,explore) and [right tassel](https://simonlast.org/paris-exposition/#1,12.44,-4.95,1.72,-4,41,0,-1,explore) to inspect the lengthwise folds, gathered centres and tapered ends. Walk sideways to check the reflected outline. The geometry in [drapery.ts](../src/drapery.ts) follows the original 2560 × 1900 scan of A45530. The close comparisons use the web copy of the same plate. The projected silhouettes in [the registration test](../tests/matches.test.mjs) use full-scan coordinates, with a five-pixel tolerance on the lower edge in each measured strip. This tests the chosen contours, leaving the texture and the curvature through depth open to revision.
