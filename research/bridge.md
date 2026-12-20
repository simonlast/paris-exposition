# Rue des Boutiques · exterior study

## Evidence

The archive pairs these 1925 photographs by Auguste Léon, Musée départemental Albert-Kahn, with live cameras. Museum records are linked below. The [local catalogue](../public/data/images.json) includes the Commons sources and rights for each scan.

- [A47195](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-une-boutique-d-art-moderne/617a7a42cf8b8968b337a6c3), 12 October. L’Acropole. The angled windows, three bases, shelf heights, panels, lettering and relief are visible. The six coloured transom sections sample this plate. The lower display objects are three-dimensional approximations of visible silhouettes.
- [A45530](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-boutiques-sur-le-pont/617a7a42cf8b8968b3379ef9), 18 June. DELZA. Look for the fine curves on the disc, its suspension, the door on the left, the fluting and alternating coffers. GIMEL is visible across the roadway. The name follows Simon’s correction. The [Sorbonne study](https://hicsa.pantheonsorbonne.fr/sites/default/files/2024-11/architecture_et_evenementsbook_bat.pdf#page=71) gives context for the jeweller. The plate is our source for the lettering.
- [A47154](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-lina-mouton-couture-specialite-robes-de-jeunes-filles/617a7a42cf8b8968b337a5d2), 5 October. Lina Mouton, SIEGEL, a vertical ECKER FILS fragment, projecting awnings and the curb.
- [A73764X](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-boutiques-sur-le-pont/617a7a42cf8b8968b337dafa) and [A47104S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-peniche-amours-et-rue-des-boutiques-sur-le-pont-alexandre-iii/617a7a42cf8b8968b337a51f). River elevations constrain the paired bays, span hierarchy and roof profile.

The [Musée des Arts Décoratifs register](https://dr.madparis.fr/les-boutiques-du-pont-alexandre-iii) lists Acropole at 23 and Siegel at 26 and credits the decorative plasterwork. The [École des chartes study](https://www.chartes.psl.eu/sites/default/files/public/media/document/2026-02/cjm2020-def-ok_v2.pdf#page=70) gives the 5.5 m gallery width used for scale. The height suggested by the plates and the reported pylon height remain in tension. The model uses separate central and lateral arches. Span, height, exact shop positions, lens, light and materials remain estimates.

## Review

1. Search the archive by name or plate number. Use **Match photo**, **Next photo** and **Walk from here**. Returning to walking keeps the ground position and direction and restores walking eye height and field of view.
2. Run `npm run compare` for all ten pairs under `.test/comparisons/`. The browser checks that both halves use the same dimensions. Set `SITE_URL` to test a deployment. Locally, `npm run compare -- --details` also renders the three inscriptions and plaster at 900 pixels wide. It uses a sub-frustum of the full plate, preserving perspective. The left and right crops share a single rectangle in reference pixels.
3. Compare the [DELZA face](https://simonlast.org/paris-exposition/#1,11.25,-3.7,1.72,0,24,0,-1,explore), [oblique view](https://simonlast.org/paris-exposition/#1,12.9,-4.5,1.72,-36,27,0,-1,explore) and [plaster relief](https://simonlast.org/paris-exposition/#1,5,-24.12,1.72,90,35,0,-1,explore). Press H to hide controls. In development, add `?reverseLight=1` before the hash in a walking link to change the sun direction.
4. [Camera parameters](../src/matches.ts) use a shifted perspective projection. [Registration tests](../tests/matches.test.mjs) project seven reference points per storefront. Reference dimensions are in pixels. Coordinates in the model are metres above the local deck. These checks measure framing against the chosen anchors. Compare the silhouettes, reflections and spacing independently by eye.

The display interiors are incomplete. Unidentified windows stay spare. Repeated mouldings, garment and figurine shapes, ornament depth, colours, metal finishes and glass reflectivity are approximations. The separate exposure and sun choices for each view help study photographs taken in different conditions.

## Surface credits

The active Poly Haven material scans are [White Plaster 02](https://polyhaven.com/a/white_plaster_02), [Asphalt 04](https://polyhaven.com/a/asphalt_04) and [Concrete Floor Worn 001](https://polyhaven.com/a/concrete_floor_worn_001), all [CC0](https://polyhaven.com/license). The ground uses 1536 px colour and OpenGL normal maps with 1024 px packed occlusion and roughness. The [former paver scan](https://polyhaven.com/a/pavement_03) and [previous sky](https://polyhaven.com/a/kloofendal_38d_partly_cloudy_puresky) remain available for cached releases.

## DELZA detail checks

Use the [left tassel](https://simonlast.org/paris-exposition/#1,10.17,-4.86,1.72,4,40,0,-1,explore) and [right tassel](https://simonlast.org/paris-exposition/#1,12.44,-4.95,1.72,-4,41,0,-1,explore) to inspect the lengthwise folds, gathered centres and tapered ends. Walk sideways to check the reflected outline. The geometry in [drapery.ts](../src/drapery.ts) follows the original 2560 × 1900 scan of A45530. For DELZA the local detail comparisons load [the full scan](../public/photos/full/A45530.jpg) from [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Rue_des_Boutiques_sur_le_pont_Alexandre_III%2C_boutiques_sur_le_pont_-_A45530.jpg) (CC0). The public viewer links the original from the photo credit. The projected silhouettes in [the registration test](../tests/matches.test.mjs) use full-scan coordinates, with a five-pixel tolerance on the lower edge in each measured strip. This tests the chosen contours, leaving the texture and the curvature through depth open to revision.


Run `npm run compare -- --details` from the repository root. In `.test/comparisons`, start with `A45530-delza-facade.jpg`, then `A45530-delza-window.jpg`, `A45530-delza.jpg` and `A45530-delza-ornament.jpg`. The photograph and the live scene use the same lens and crop at each step. The [door and window](../src/delza.ts) are also tested at 32 positions on the plate. The tests use the projected mesh, including its installation transform within the storefront. A flat pane fails the depth and normal checks.

For a second angle, [stand in front of the window](https://simonlast.org/paris-exposition/#1,11.25,-3.4,1.72,0,0,0,-1,explore) and walk sideways, then [look along the door](https://simonlast.org/paris-exposition/#1,9.82,-4.6,1.72,17,-4,0,-1,explore). The upper mirror catches the sign fittings, while the bowed glass uses a local cube map and the actual surface normals. The two methods give different levels of detail near the glass.

The dark plinth uses the colour and roughness maps of [ambientCG Marble 006](https://ambientcg.com/view?id=Marble006) (CC0), converted to JPEG at 1024 and 512 pixels. Only the light veining on a dark surface is clear in the photograph. The particular stone and the finish on the disc are interpretations.

The storefront also uses the 1K roughness maps from ambientCG [Surface Imperfections 001](https://ambientcg.com/view?id=SurfaceImperfections001) and [Metal 032](https://ambientcg.com/view?id=Metal032) under [CC0](https://docs.ambientcg.com/license/). The greyscale maps vary the polish of the brass, glass and opaque finishes in model space. They supply plausible variation at walking distance. Neither identifies a historical alloy, coating or a specific mark in the photograph.

### Sky, time and air

Walking uses the date of [A45530](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-boutiques-sur-le-pont/617a7a42cf8b8968b3379ef9) at 18:30 local time, or 17:30 UTC under [Paris summer time in 1925](https://www.timeanddate.com/time/zone/france/paris?year=1925). Applying [NOAA's approximate solar equations](https://www.gml.noaa.gov/grad/solcalc/solareqns.PDF) at the [bridge origin](README.md) puts the sun 20.8° above the horizon, azimuth 282.1° true. The A45530 comparison assumes 08:21 UTC+1 for light across the east return. A47154 uses 13:45 UTC on 5 October and A47195 uses 14:30 UTC on 12 October. The dates are documented. The times and cloud cover are estimates.

The current cloud layer uses the upper hemisphere of Poly Haven's [Sunflowers Pure Sky](https://polyhaven.com/a/sunflowers_puresky), a [CC0](https://polyhaven.com/license) photographic light source. It replaces Kloofendal. The sky photograph is a modern visual analogue. Only the direction of the sun is calculated for the period. [Historical research on smoke in Paris](https://books.open.tudelft.nl/home/catalog/download/137/219/657?inline=1#page=42) informs the choice of a lightly hazy horizon. No measured pollution or weather record for the day is implied.


### Street level

A47195 shows the joints in the curb and changes of tone by the shop. A47154 shows the pale raised walkway and darker road. Neither clearly supports the large modern block pattern of the previous model. An [ICOMOS account of the bridge structure](https://publ.icomos.org/publicomos/jlbSai?base=technica&file=1275.pdf&html=Bur&path=Fontes_fers_aciers_architecture.pdf#page=47) describes the underlying wooden paving and asphalt and cement cover. This informs the choice of a continuous mineral surface. The specific finishes in June 1925, wear, camber, gutter, grain placement and dimensions of the individual curb stones are estimates. The same surface family on the banks stands in for less documented ground.

Inspect the [curb](https://simonlast.org/paris-exposition/#1,5.45,-1,1.72,25,-53,0,-1,explore), [westward light from DELZA](https://simonlast.org/paris-exposition/#1,17,-2.5,1.72,-70,4,0,-1,explore) and [sunlit shop row](https://simonlast.org/paris-exposition/#1,2,1,1.72,157,2,0,-1,explore). Press H to hide the interface.

## DELZA jambs

Compare [A45530](../public/photos/full/A45530.jpg) at native resolution. The right grooves occupy approximately x = 1322–1348 and 1417–1442, y = 1060–1680. The left ones run near x = 770 and 850. Five open bends appear in each strip. Along the right edge the split narrows around y = 1090, opens around y = 1150 and closes again around y = 1210. The left side opens at the opposite phase. Vertical breaks near x = 1376 and 1473 run between the waves.

[The section](../src/jamb.ts) alternates a shallow curved channel and two flat faces meeting along a straight bevel. Each V cut changes depth across the round. Both edges belong to the continuous nonmetallic mineral surface. The local finish varies over the bevels. Cross-section depth, polish, corner treatment and the estimated 697 mm pitch are inferred. The slight drift of the verticals across the original plate remains unresolved.

Run `npm run compare -- --details` and inspect both full-height jamb crops. [The tests](../tests/jamb.test.mjs) cast rays through the actual mesh and check the opening and closing of the two edges, the depth of each groove and their projected locations. This complements the visual check on the installed return and side wall. [Walk backwards](https://simonlast.org/paris-exposition/#0,18.148,6.642,1.72,-22.581,11.7,0,-1,explore) by holding S. Run `npm run build && npm run test:shadow` to compare each side of nine lighting and terrain boundaries.
