# L’Acropole under the wire

The [October Autochrome A47195](../../public/photos/full/A47195.jpg) shows a pair of dark arcs behind the two doors. The right arc crests around (975,1370), the left around (605,1373) where it disappears behind the upright. Both shoulders fall and flatten towards the returns. The dark intervals stay visible beneath the horizontal glare. [Plate XXVI of Rue et jardin, CNAM 4XAE94.11, view 117](https://cnum.cnam.fr/pgi/fpage.php?4XAE94.11/117/100/314/67/289#ill-27) shows two dark armchairs and a narrow table. The caption credits the furniture to Dennery. The print carries a Moreau credit, and CNAM reserves rights. Use the measurements below with the full 937 × 1273 page, without redistributing it.

## What the two images support

The [earlier room study](../acropole.md#conditional-depth-test) found a contradiction between the depths triangulated for the two seats. The new model keeps that contradiction explicit. Use October for the outer profiles. In the oblique print our two crests project near (243,734) and (470,723), while the visible patches are near (192,740) and (510,725). The stiles obscure the crests at this bearing and the shop contents changed. Moving the seats to force those matches would leave one chair against the rear cabinetry and the other inside a plinth. The common row, depth, symmetric upholstery, straight legs and colours are estimates. The visible shape, bearing on the floor and clearances constrain this reconstruction more strongly than any particular upholstery or joinery.

The earlier apparent table-end disparity is consistent with seeing opposite corners of a rectangular top. A 760 × 342 mm top at 983 mm above the shop datum projects over x714–889, y1393–1399 in October. Only the short dark extension to the right near (889,1397) and a sliver at the left are visible beyond the foreground case. The projection at (840,1397) hits the existing dark block. In the [centred printed-page fit](../acropole-pose.py) the top projects over x305–431, y740–750 versus approximately x305–427, y744, with two left feet near (315,860) and (328,867). These constrain the transverse span better than the exact depth. The right end of the top is an interpretation of a few pixels that may include glare.

The rear ledge stays at its measured height, 1.491 m behind the 1.4995 m lip. The estimated apron now bears on two posts under that rear ledge, freeing the space behind the foreground plinths. The rear masonry, opposite A45530 room, glass, wire and previous stock stay fixed. One closed arm and seat geometry is instanced twice. The timber uses existing box batches. The added shop geometry is 1,216 source triangles before any batching or refinement.

## Checks

Run from the repository root.

```sh
node --test tests/acropole.test.mjs tests/acropoleCase.test.mjs
COMPARE_IDS=A47195 node tools/compare.mjs --raw
```

The tests cast rays through the lower glass, checking the first opaque surfaces, aperture, previously readable strokes and the physical supports under all twelve legs. In the 1520 × 2048 scan use the upper left origin. Blur luma by σ 1.25 px. For each x in the test find the largest downward six-pixel difference centred between y1353 and y1450, averaging five columns. The two arcs informed the shape. Over the 17 exposed upper picks, the first intersections of the modelled backs have 1.24 px vertical RMS error and a maximum of 3 px. Column 605 encounters the upright. Over 21 shoulder picks at x515–565 and x1015–1060 every five pixels the error increases to 5.66 px RMS, worst 17 px at the reflected band. These are in-sample diagnostics.

Use the native crop A47195-cases.png at (235,1100), 1080 × 430. For the two half-open windows x450–600 and x930–1080, both y1340–1530, compare identically blurred model and scan luma without translating either. The earlier room, initial dark trial and lighter final trial give the following results.

| Lower light | Pearson r | RMS displayed levels |
|---|---:|---:|
| Left | .495 → .671 → .685 | 31.74 → 35.43 → 30.62 |
| Right | .095 → .635 → .648 | 37.41 → 38.18 → 33.30 |

The first trial improved shape but worsened absolute tone. The final lighter upholstery and apron move both measures in the desired direction. The median of x958–992, y1378–1391 is now 93 versus 94 in the scan. The pale area above, y1355–1368, is 133 versus 162. The two lower wire rails changed by at most 0.1 level in the local four-pixel contrast test at σ 1.25. The room is readable from either pavement angle. In the close downward view the reflected ground still masks much of the upholstery. Glare over the left back is weaker than on the plate, and the room may be too uniformly shaded. Overall the furniture is better supported in outline than in depth. This work does not resolve the reflection field or the finishes of the interior.
