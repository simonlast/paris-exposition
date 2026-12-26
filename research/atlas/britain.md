# Great Britain

[Atlas](README.md) · [18 June · front](../../public/photos/full/A45534.jpg) · [18 June · return](../../public/photos/full/A45536.jpg) · [14 June · long view](../../public/photos/full/A45525.jpg)

## Evidence

In A45534, x185–471 y215–823, the freestanding lamp has opposed curved arms with turned ends, two hanging fittings, a ball, a collar with attachments and a shaft changing section below. Compare the lower shaft separately at x230–410 y1330–1700. Keep this street lamp distinct from the standards flanking the door.

Each straight reveal has four roundels. Three more lie around the head. The oblique right jamb gives larger, clearer markings than the left in the frontal view. See the [portal study](../pavilion-details.md) and [crest](../british-crest.md).
## British pavilion · emblems on hanging standards

Coordinates are zero-based from the upper left of the scans. [A45534](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-pavillon-de-la-grande-bretagne/617a7a42cf8b8968b3379efd), x480–578 y311–417, shows a red figure on white above a curved green field. [A45535](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Pavillon_de_la_Grande-Bretagne_-_A45535.jpg) retains the steep raised wing, left-facing head and upturned tail in a different fold. On A45534 x581–667 y450–531 three thin, separate golden forms run across red. The oblique [A45536](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-pavillon-de-la-grande-bretagne/617a7a42cf8b8968b3379eff) confirms the narrowing and twist. [A45525](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-pavillon-de-l-italie/617a7a42cf8b8968b3379ef4) x590–627 y895–945 adds a small gold triangle with pale left edge on dark blue.

A Welsh dragon, three English lions and an Irish harp are plausible readings. Their silhouettes should deform with the cloth. The scans do not resolve individual claws, harp string count, reverse work, exact colours or the fourth motif. The four standard positions do not justify repeating national flags along the approaches.

## Interpretation and limits

The [25 May parliamentary reply](https://hansard.parliament.uk/commons/1925-05-25/debates/5777ec53-44f4-45ae-8d07-22306f27a48f/ParisExhibition%28BritishPavilion%29) records furnished rooms and an Ecclesiastical Court. The [interior image lead](https://www.flickr.com/photos/27862259%40N02/2596988195) still needs a plan and viewpoint check. The doorway view does not establish which room is visible. The [current roundel tracings](../british-inlays.py) retain light and dark islands. Their subjects, colour, depth and finish remain unresolved.

## Hall of honour and gallery

Rooms in `src/places/britain/rooms.ts`, their plan and what stops a visitor in `src/places/britain/plan.ts`, painted finishes in `src/places/britain/paint.ts`.

- [A47908](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Grande-Bretagne%2C_salon_d%27honneur%2C_armoiries_de_la_Reine_Elisabeth_model%C3%A9es_par_Lawrence_Turner_-_A47908.jpg), Auguste Léon, 2 November 1925, CC0. The only photograph of these rooms we may publish. Its camera was solved to 2.4 pixels: 1.31 m above the floor, against the street wall, to the right of the door. All heights inside come from it.
- Report, vol. II, plan G. 100: the hall, opening A, the gallery with its bays, the square hall behind. For measuring only. It draws the bays 5.35 m apart. The windows of the river side are 4.67 m apart in A45536, and we kept those.
- [A-144_0025](../sources/README.md), 24 May 1925: a low ridged roof over the gallery with four roof lights on the north slope, and a glazed rectangle over the front hall.
- The arms of Queen Elizabeth, carved by Laurence Turner, are the plate itself, flattened and scaled without added detail (`tools/britain_arms.py`).
- On the plate: the two columns with their pottery jars, crest with rolled ends and paler stone bands, the blue-green door frame, the letters A and B to E, the diamond piers with their slim posts, the salmon frieze and leaf cove, the lozenge cotton of the ceiling, the first cloths, the case with white ware, the clipped tree.

Inferred: the right side of the gallery, which mirrors the left; the cloths and pictures of the farther bays; roof lights on the river slope and white blinds over the bays, because the plate shows the bays as bright as the nave; the tall case and the table in the hall, of which only an edge is in the plate; the curtain at the end.

The cloths come from the plate itself: tent, damask, two flowered curtains, the ovals, the blue check and the red stripes, each flattened and evened out. The blank cell is ours. The runner on the table, the reeded legs and the polished floor were read from the plate at full size; the far side of the table is inferred. The carved garland on the hall for concerts follows the left edge of A45536.

Not built: the bronze on the table and the two figures of the art room (they wait with the statues), the hall of religious art behind the curtain (A47909, mural by A. K. Lawrence, sculpture by H. Wilson), and the painted wall fountain of A46321S.

## The back, from the air

IGN D-117_0024, 9 October 1925, open licence, looks down on it from the west. Its camera was solved for the bridge and is good to about half a metre here: the two western piers of the lantern come out at 13.5 and 21.3 m, where the ground photographs had put them at 13.6 and 21.2 m.

- The hall for concerts is a white block, 11.7 m wide, with a parapet round a low hipped roof. Its back wall stands 41.75 m behind the door of the street.
- Behind it a lower block: parapet at 7.25 m, 10.5 m wide, round corners of about 1.3 m. Its flat roof carries two bars from side to side and shorter ones at both ends, read as roof lights. In its west wall a wide window, 2.7 to 4.6 m up, between two narrow ones that reach 5.1 m.
- Inferred: the glass, the frames and the northern corner, which trees hide. No door is seen, so none is drawn.

## In the simulation

[Street and façade](../../src/places/britain/index.ts) · [Standards](../../src/places/britain/banners.ts) · [Portal](../../src/places/britain/portal.ts) · [Tests](../../tests/britain.test.mjs) · [Feedback B01–B08](../../docs/feedback.md)

Inspect the pole and pendants against the sky, walk around the standards and check the near face of each roundel. Require a credible view through the open leaf.

The [lamp](../../src/places/britain/lamp.ts) has a tapered shaft, curled brackets, shaped collars and opal regions. Compare the lit necks and missing shadow on the shaft carefully. The banners hang in the simulated cloth of [every flag](../../docs/crafts/flags.md). Their badges are taken by [banners.py](../banners/banners.py) from engravings in A. C. Fox-Davies, A Complete Guide to Heraldry, 1909: the dragon of figure 425, and the lions and the harp of the royal arms. The photographs show the same badges but are too small to trace. The mount below the dragon is drawn after A45534.

## Street lamp · M50

The unequal drops recorded in M40 were an error of interpretation. The old model put both lights in the façade plane at 8.262 and 7.592 m and scaled the second fitting to 90%. In A45534, distances from the horizon at y1446.8 give near to far ratios of 1.114 for the opals, 1.116 for the cap rims and 1.116 for the pins. The widths also scale by about 1.12. With opposed 1.21 m arms along world X at the surveyed shaft, the two eye depths are 20.76 and 23.17 m. Their ratio is 1.116. A single level explains both the vertical separation and relative sizes. The span and exact metal profiles remain inferred.

A45535 is a near-repeat. Shift the shaft and ball about seven pixels left and 31 up and the two lamps follow to within a pixel. The second exposure contributes little independent depth information. A45536 projects the street lamp over 710 pixels past the right border. Do not use the entrance standards to set the height of this freestanding lamp.

With the existing camera the [ray test](../../tests/britain.test.mjs) gives visible opal centres (252,464) and (393,567), versus (254,465) and (392,567) picked on A45534. Diameters are 54 and 48 pixels. The test also checks the unprojected casting, including level matched globes and the winding of all 7,480 triangles. The first sweep had a sky gap at the curl. A continuous sweep fixed it, then widening the inner curve cleared eight inverted triangles. The shaft shadow, metal response and shade lips need further review. Reproduce with `npm run snapshots -- vergeLamp vergeSide vergeBelow` after a build.

## Doorway and landing

See the [M51 entrance study](../reviews/M51-entrance.md) for the calibrated profile and moving-camera checks. A dark surface continues behind the pale top tread at the same elevation. Finish thickness and the exact seam are estimates. Use `britainApproach` for the pedestrian view and `britainFloor`, `britainInside` and `britainReverse` for inspection in flight mode. The hall and gallery now follow A47908, see above.

### Clipped trees and forecourt

The front and return show broad, trimmed crowns above exposed stocks. Projecting both views together places the left crate close to the modeled corner. The right one projects too far right in the return. Matching the apparent axis in both photographs would put branches into the jamb. Keep the physical clearance and revisit the corner, terrace and chair spacing together. Estimated rim heights suggest a step beneath the left crate. The plates disagree on the sign of the required crown height correction.

The right sill vessel spans roughly 53 and 84 native pixels in A45534 and A45536. Both favor about 0.56 m across the flats. The reconstruction uses 0.53 m for both vessels to clear the sloping return. The left vessel may be turned. Exact widths, stem angles and hidden wood remain estimates. [Cross-checks](../reviews/M55-growth.md)

The lower branching in M58 is a summer reconstruction shared with [Pomone](pomone.md#trees-at-the-entrance). Four main boughs branch into seven leaders in the bottom tier. Neither exposure resolves this count. The silhouette, clear stem and trim line are stronger constraints. The baked indirect light assumes a pale surface under the trees. Recheck the darker return and the far trees against both views before adjusting exposure.
