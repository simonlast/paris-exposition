# Tétard Frères at the central crossing

[Atlas](README.md) · [East gallery](east.md) · [DELZA](delza.md) · [Shop order](shop-order.md)

The Musée des Arts Décoratifs [bridge catalogue](https://dr.madparis.fr/les-boutiques-du-pont-alexandre-iii) identifies boutique 21. [EALP 0 221](https://dr.madparis.fr/IMG/jpg/ealp_0_221.jpg), 2000 × 1491, resolves the metal sign, casing, upper display and opposite shop in the glass. Inspect x545–1452 y403–513 for TETARD and the F with stacked small letters. The centre inscription has no discernible accent. The upright capitals, distinctive R foot, curls and grille use modelled sections. The fine punctuation in the little trade diamond is unresolved here. No photograph is embedded.

## Locating the opening

Inspect x876–1144 y985–1212. The central glass carries a round sign with an A at left and reversed D at right, a pair of hangers, drooping drapery and a horizontal rail. Compare Auguste Léon's [18 June view of DELZA](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-boutiques-sur-le-pont/617a7a42cf8b8968b3379ef9) at [x990–1200 y1130–1380](../../public/photos/full/A45530.jpg). The offset reverses as expected in a reflection. The wings carry open sky and bridge lamps. These cues together strongly favour the eastern cross-shop facing north across the central opening. A45530 independently establishes the reflected object. It does not show a second Tétard frontage.

The estimate uses the existing 2.944 m clear opening and assumes nearly frontal projection. The shadow line at y154 anchors the 4.095 m soffit. For a subject at depth d behind the front plane the vertical projection is q + (v₀ − q) D/(D + d), where v₀ = 154 + s(4.095 − Y), q is the horizon, s the scale in pixels per metre, and D the distance to the shop. The image in the door is a further 13.725 m plus twice the door recess from the front. This uses DELZA's existing mark plane at −7.18 + .205 m, a compromise within the several depths of its mount.

Estimate the opening from 1716 px, the hanger pitch from 121 px over .838 m, the rod at row 1010 and the soffit return from 752 to 805. Those four constraints give s 582.88, q 1221.82, D 4.93 m and recess .627 m. The joint fit including the four checks below gives a .648 m recess, .838 m door, 4.90 m distance and 2.27 m lens height above the shop base. Depth, upper section and width are uncertain by several centimetres, especially where bright metal flares.

| Separate check | Read in EALP, px | Four-input prediction, px |
| --- | ---: | ---: |
| DELZA disc width | 202 | 203.6 |
| Centre row | 1118 | 1118.6 |
| Lower cross rail | 1205 | 1210.1 |
| Oblique bar at the door | 994 | 989.9 |

These are checks of geometric plausibility. No reflected word or decorative plate is applied to the glass. Only the single centre light receives a planar reflection. The adjoining panels retain the secondary glass material. The two narrow fronts and the oblique wings have separate joints. The circular lower fitting follows the outline in EALP at y1275. Its interior behaviour is uncertain. The grille primitives simplify the small convolutions and the faceted head. The photograph cuts through the display at about 1.85 m above the shop base. Lower shelf spacing, individual silverware forms, colours and contents are inferred.

## Controls and limits

Use `node tools/compare.mjs --study --raw` and inspect `.test/studies/MAD-Tetard-shop.png` beside the original at native scale. The [private lens](../../tools/studies.mjs) assumes a nearly frontal view. Keep the MAD photograph at its source. The [comparison record](../../src/future.ts) links to it without redistributing it or borrowing the matched A45530 lens.

Run `node --test tests/tetard.test.mjs tests/future.test.mjs` for the projection, eight positive and three negative inscription rays, adjoining glass edges, an unobstructed aisle, 24 shelf contacts, bounds and an assembly contact graph. The graph uses bounding boxes. The vessels have independent ray checks. Six new shapes and 198 instances cost 42,516 geometry bytes including matrices and colour. Replacing the old fabric arrangement and its pane saves 2,812 bytes, a net 39,704 bytes and 12,334 extra triangles. This excludes reflection storage and rendering time.

The number sequence suggests checking [L’Acropole and Gants Alexandre](https://dr.madparis.fr/IMG/jpg/maciet-309-20-39-expo-1925-acropole.jpg) on the two avenue bays immediately south of Tétard. The print clearly puts Acropole to the viewer's left. It shows nearly square apertures, whereas the first southeast pair in this reconstruction has narrower openings. Do not squeeze the existing 3D cases or infer a new station from the numbering alone. Reconcile the opposite street reflections and [Rol's upstream survey](../bridge-survey/rol750.md) before any move.
