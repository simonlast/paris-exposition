# Poiret deck furniture and parasols

Evidence from [Léon’s four views](../quay-hall.md), with pixel coordinates from the upper left of the native scans.

- **12 May, A73765X.** On Délices the nearest yellow canopy runs from x218 to 495, the apex near y1003 and the rim near y1062. The skirt ends around y1101. Rise and hanging depth are about 0.21 and 0.14 of the diameter. Five whole or partial lobes face the camera. The reconstruction uses ten around the circumference. The first unoccupied backs near x398–480 and 498–573, y1162–1242, have closely spaced horizontal bars, two narrow interior stays and distinct side posts. An apparent ratio of 3.4–3.7 chair widths per canopy suggests about 1.5 m if a chair is 0.42 m wide. Several chairs are farther away than the canopy, angles vary, and the real widths are unknown. The model tries a 1.60 m scalloped hem on Délices and a larger 1.78 m one on Amours where the red crowns overlap in May. Neither the dimension nor the same skirt on Amours is established.
- **10 June, [A45420S](../../public/photos/full/A45420S.jpg).** Look near x1430–1480 y1248–1315 on the blue boat and x1560–1820 y1010–1220 along Amours. Blue, pale green and warm brown frames face different directions around small tables. Overlap prevents a reliable count. The model uses pairs and groups of three, eight bars per back and two interior stays. Spacing, rake, leg construction, arms and paint remain uncertain. [September A47104S](../../public/photos/full/A47104S.jpg) x1179–1495 y743–803 corroborates thin open backs through the guard. The deck is less crowded than in June.
- **12 May, [A73764X](../../public/photos/full/A73764X.jpg).** Five red canopy axes still project near x1868, 1905, 1944, 1986 and 2032. Yellow spacing is less regular. In the reverse view A73765X the yellow crests near x355, 827, 1250, 1883 and 2430 have adjacent gaps of roughly 1.8, 1.8, 2.9 and 2.8 diameters. These ratios include foreshortening. The revised spacings of 3.38 and 5.06 m are estimates. We moved the outboard tables 0.32 m farther toward the river and raised the yellow canopy attachment 0.18 m. The hull and camera are unchanged.

## Registration

Read the yellow crests in May starting at the bridge. Upper-left origin in the 2560 × 1899 scan. The last two skirts overlap and the final one meets the black border. Allow several pixels of uncertainty, especially in widths.

| Control | Native measurements | Trial projections |
| --- | --- | --- |
| Crown x | 2145, 2216, 2307, 2371, 2418, 2480 | 2184, 2251, 2325, 2379, 2437, 2499 |
| Crown y | 1124, 1151, 1169, 1179, 1194, 1201 | 1145, 1155, 1166, 1174, 1183, 1193 |
| Apparent width | 65, 70, 78, 78, 81, 84 | 71, 74, 78, 81, 84, 88 |

The first candidate narrowed all the canopies, leaving even spacing. Its yellow crests projected up to 159 px too far right. The revised model cuts horizontal RMS from 94 to 25.4 px and vertical RMS from 17 to 10.5 px. Apparent width RMS is 3.9 px. These are fit controls. Despite improved overall spacing, the first two remain displaced by 39 and 35 pixels. Exact count, berth and arrangement through the season remain open.

## Tests and limits

Across the three boats the change adds 360 triangles and one batch, reaching 64,736 triangles in 27 batches. The indexed canopy shares normals across each side, splits at the hem and retains its underside. The bars meet inside the uprights. Run `node --test tests/quayBoat.test.mjs` for 296 feet, 1,184 slat-end contacts and 11 canopy tips. A shortened upright, an 8 mm foot lift and a pole 40 mm shorter each failed the corresponding check.

A shadow need not sit under a pole. From Amours’ third parasol the walk sun projects the rim centre onto the deck plane 4.56 m east and 0.65 m south. For A73764X the offset is 1.48 m east and 0.95 m north. Rays at these points hit that canopy. Rays from the pole foot miss it. A 24 mm tube is narrower than a 47 mm walking shadow texel at 2048 resolution. Check contact and motion separately before attributing weak foot shadows to floating legs.
