# M63 · Tree coverage, repeated casts and openings

Component studies only. No photograph passes the three-round scene review. Technical and aesthetic grades below are out of four.

## Trees on approach

1. An earlier exact return check allowed the tree to disappear slowly and reappear on the way back. Moving the observer through a locked projection exposed up to 15.93% endpoint exchange at 2–21 m and 12.03% at 21–51 m. The same branches were in place but the supporting foliage faded with distance.
2. Retained the fine crown wherever the tree is in the frustum. Set fixed densities on supporting sprays. This also removes the near replacement of those sprays. Individual close twig details still phase in. Across three forms and four directions, the largest endpoint exchange was 5.010% near and zero far. Largest single 25 cm step was 0.351% near and zero far. Perspective motion remained measurable. Run `npm run test:tree-stability` and inspect `sweep.json`. Compare the full path with live wind by backing away from `treeApproach`.
3. The [fork study](../foliage/leader.md) caught an early variant that lost the Primavera fan. With both changes integrated, Primavera dome profile RMS falls 19.98 → 13.91 px. Width of the fan improves 60.78 → 64.29% against 82.93%. Garden body sky drops 10.90 → 6.53% against 14.62%. The Seine skyline worsens from 7.32 to 7.85 px. Reopen the side clusters without hollowing out the centre. Keep F01 and F02 open. The locked test isolates camera-driven change and cannot certify real wind or all viewing angles.

## Street and boat

- [A47195 and repeats](../acropole-relief.md). Early ridges obscured the sweep. Recutting the eye after the roll, then blending the shoulder, improved the registered gradients. Two reviewers gave the local carving 3.35/3.15 and 3.35/3.10. A further check on the neighbours rated repetition 3.2/3.1. The common mould addresses the inconsistent depth and colour. Siégel loses too much clearance at the coping. The shortened fields have possible subpixel seams along reduced edges.
- [Cases](../acropole.md). A single-sided return read as a broken figure. A second crossing bar read too strongly through the glass. The lowered return earned 3.25/2.90 and 3.35/3.00 before a final adjustment to the upper turn. The flanking stock went through three mount and silhouette passes. The tilted rest now supports the oval. Two reviews gave 3.1/2.9 and 3.3/3.1. Recheck the dark blue shoulder and right door initial. Weak wire samples are 4.7% facing the doors and 6.9% across the street.
- [Poiret](../bridge-survey/poiret-pc26.md). The unbroken dark field lacked depth, a uniform bright reveal made the upper openings appear merged, and a shorter return exposes the dark stop. A separate review gave 3.2/2.85. Inspect the oblique passage and the still uncertain backing. The four moving stair checks return exactly. Samples changing by more than 12 levels remain at 3.830% on Rol, 0.117% lateral, 0.592% backwards and 0.743% approaching.

## Fixed outline scores

These measure registered edge alignment. They miss changes in opacity during motion and many errors of material and construction.

| Plate | M62 | M63 |
| --- | ---: | ---: |
| 751 | 86.04 | 86.05 |
| A47195 | 87.48 | 87.81 |
| A45530 | 83.80 | 83.91 |
| A47154 | 86.33 | 86.51 |
| A73764X | 88.73 | 88.69 |
| A47102S | 88.13 | 88.23 |
| A47152S | 89.70 | 89.70 |
| A45587S | 87.10 | 87.10 |
| A45534 | 89.52 | 89.53 |
| A45536 | 85.10 | 85.13 |

## M5 measurements

The build, asset and geometry checks, desktop and touch, archive and tour, 30 snapshots, plate order, lighting, mirror, stair, door, floor, glass, depth and court checks passed. The shared casts and windows brought the assembled upload to 61,807,586 bytes. The p95 triangle count at DELZA was 3,949,786 against four million.

Nine routes at 1925 × 1246 completed at 59.71–59.93 fps with zero missed frames in the first series. **Crossing exceeded its 16.67 ms GPU p95 limit at 16.95 ms**. An isolated repeat gave 14.73 ms, one missed frame and 59.56 completed fps. The route needs more margin.

At 1440 × 900, DELZA and Seine whole-frame GPU median/p95 were 9.69/14.17 and 13.02/14.45 ms at 59.78 and 59.67 completed fps. **DELZA split contact failed** at 5.35 ms against 5. The DELZA runs submitted identical counts on 167 frames. Split queries totalled 2,643 ms versus 1,665 ms whole. The river traces differed in counts. Use the [audit](../../docs/history/ENGINE.md#auditing-split-and-whole-frame-timings) before attributing the difference to a specific pass. Retain both limits.
