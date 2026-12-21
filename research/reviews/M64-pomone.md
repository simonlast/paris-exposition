# M64 · Pomone walls, entrance glass and movement through the trees

This review covers the changed components. All ten photographs remain open.

## Adversarial checks

- [Pomone walls](../pomone-walls.md). The first drawing put a face-like pair of fans beneath the windows. Tracing the east return restored the steps and the row of thirteen marks. The next check against the second exposure found a reversed sawtooth at the opposite angle. After repositioning the repeat and reducing the breast contrast, the fan pivot at x760 was within roughly five native pixels vertically. Independent reviews gave 3.25/3.10 and 3.35/3.10 for technique and appearance out of four. The end of the left stepped line and the rear coverage remain uncertain.
- [Entrance glass](../pomone-return.md). The former continuous bow crossed two groups of facets. The first new bend exposed them and the second restored the surrounding stepped field. Broadening the tips on the third test improved the oblique group. The isolated narrow upright cuts still lose medium-scale agreement, .384 → .123. Two local reviews gave 3.25/3.00 and 3.15/2.95.
- [Trees](../foliage/approach.md). The 10 detailed trees kept 602 physical shoot groups. Removing all additional low leaves from the other 500 made the quay branches look bare. Giving them a small subset of detailed shoots helped only a few joints. Folded sprays distributed across the lower canopy gave the best cost and coverage. The maker rated stability and support 3.7 and appearance 2.95. An independent review rated motion 3.7, the garden 3.0 and massed foliage 2.6. Exposed diagonals are still heavy. The garden needs lateral sky gaps while the shoulder at Primavera needs more leaves.
- [Siégel and Becker](../west-coping.md). The previous curve covered the caps. A shorter pair of arcs corrected the measured spacing but left a slot above the rear jambs. Stepping the bottom edge closed that opening. A narrow vertical joint survives. Station disagreement with Rol still needs a separate camera check.

## Verification

The 48 locked projection sweeps showed zero endpoint exchange, zero peak 25 cm change and zero additional change over a moving perspective control. Perspective alone produced 15.73–27.46% near and 0.49–0.85% far. These tests separate changes in foliage coverage from real parallax. Lighting, wind and texture filtering still change the displayed colour.

Opening the plates in reverse order initially changed 16 pixels across four views. An instanced mesh computed its sorting sphere from the first visible foliage subset. Bounds now include the entire planting before the first frame. The full, reversed and subset captures agree byte for byte. The original Pomone wall camera also failed the copy-link test. It was inside a collision volume. The final position at x28.6 z104.2 opens directly in the walk.

415 unit tests passed, including the backing projection test. Rebuilt the district sky field and all four probes. Geometry upload is 61,915,884 bytes. Checked browser walk and touch controls, 20 snapshots, tour and archive, probe consistency, mirrors, depth, floor, glass, treads, door legibility, tree movement and wall stability. On the nine steps along the wall the largest p99 green-channel residual at corresponding points was 6.35 levels out of 255. The ceiling is 12.

## Drawing only visible carvings

At 1440 × 900 the first DELZA approach reached 4,347,610 triangles at p95 against a four million ceiling. Behind solid stone the east gallery reliefs still drew at high density. The new check projects the whole relief box onto the wall, rejecting it only if the projection stays inside the casting and the near clip is clear. Both sunlight and mirror draws keep their own visibility rules. The independent geometry audit found opaque faces at all 432 samples on the 24 supports. All 4,608 rejected oblique corner rays hit the casting before the relief. All 48 near-plane cuts retained the relief.

All ten fixed lossless frames and all captured native detail crops were identical before and after culling. Differences in compressed browser pairs were confined to the historical scan half.

The preliminary run reduced the p95 count to 3,696,730. Its split timings failed scene, contact and total budgets at 9.80, 6.90 and 19.78 ms median despite 59.74 completed fps. City startup took 113 ms against 100. The untrimmed control also missed the river component limit at 4.61 ms p95. Keep the budgets and record repeat measurements separately.

## Fixed outlines

These are frame alignment scores. They cannot judge whether the material is right.

| Plate | M63 | M64 |
| --- | ---: | ---: |
| 751 | 86.05 | 86.05 |
| A47195 | 87.81 | 87.81 |
| A45530 | 83.91 | 83.91 |
| A47154 | 86.51 | 86.78 |
| A73764X | 88.69 | 88.73 |
| A47102S | 88.23 | 88.26 |
| A47152S | 89.70 | 89.94 |
| A45587S | 87.10 | 88.98 |
| A45534 | 89.53 | 89.53 |
| A45536 | 85.13 | 85.13 |

## M5 motion

Before the backing check, all nine walks at 1925 × 1246 completed at 59.78–59.87 fps with zero missed frames. The highest GPU p95 was 15.03 ms. With the check, all 26 local verification stages passed, including the camera order test and the original river test. Separate performance runs remained variable.

- The three dedicated canopy walks held 59.77–59.82 completed fps with no missed frames or late callbacks. GPU p95 peaked at 14.68 ms.
- The six other walks held 58.54–59.80 completed fps. No drawn interval exceeded 25 ms. Five callbacks were late on the avenue. The DELZA retreat, avenue and crossing missed the 16.67 ms GPU p95 budget at 20.67, 18.87 and 22.41 ms.
- At 1440 × 900 the DELZA and Seine whole-frame runs passed at 59.85 and 59.63 fps. The respective GPU median/p95 pairs were 10.07/11.91 and 11.55/14.92 ms. The DELZA p95 triangle count held at 3,696,730. Its separate split run passed the GPU limits but the city stage took 144.5 ms. The second Seine split run missed its 16.7 ms summed median at 17.45 ms. Split queries totalled 2,439 and 2,634 ms across the two routes, compared with 1,685 and 1,885 ms whole. Do not use the split sums as a substitute for observed frame time.

A repeat of the six routes improved DELZA retreat to 14.71 ms GPU p95. The avenue still failed at 56.19 fps with 15 late callbacks and ten intervals over 25 ms, including a cluster 1.8–2.1 s into the walk. Crossing p95 was 19.25 ms. Testing each route alone reproduced avenue 54.11 fps with 22 late callbacks and crossing 59.63 fps at 24.62 ms GPU p95. A further split sample measured city 176.3 ms, street 432.1 ms and river CPU submit p95 6.8 ms. Investigate pacing independently of triangle count. No scene passes on this evidence.
