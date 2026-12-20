# M18 · Ironwork and bank registration

The scene now shares one [survey frame](axes/README.md) across railings, ribs, uprights, ordinary lamps and reflected copies. Measure longitudinal station b along the oblique row, in metres. The 3.627 m pitch comes from the lamp spacing. The 107 m clear span and 1:17 rise come from the [structural study](../ironwork.md). Neither fixes the other. The rib key underside at −0.52 m is an estimate between roughly −0.40 m in Rol and −0.65 m in Léon. The airborne returns miss this underside. Tapered centre ribs, profile interpolation and the mirrored eastern ornaments remain interpretations.

## Lamps and supports

The rail centre at midspan is 20.14 m off axis. The transverse drift is −0.0065 per metre of b and the longitudinal offset is −0.106 times the signed transverse ordinate at midspan. Rails reach b ±55.8. At either side seven lamps per half-row occupy every second pedestal from 1½ to 13½ pitches. The fitted rail head, lamp seat and main globe centre stand 1.015, 1.165 and 4.05 m above the edge pavement. All lamps share these dimensions. The geometry test projects the actual instance matrices through the registered camera including roll.

| Scan and mark                         | Count | RMS distance in native pixels | Worst |
| ------------------------------------- | ----: | ----------------------------: | ----: |
| [Rol 751](rol/lamps.csv) globes       |    14 |                         17.14 | 34.47 |
| Rol shoes                             |    13 |                         17.35 | 33.59 |
| [Léon A73764X](leon/lamps.csv) globes |     9 |                          1.32 |  2.08 |

These are two-dimensional errors on the built model. The [earlier Rol camera experiment](rol/README.md) reports separate horizontal and vertical components for a constant-X row. The common drift costs horizontal agreement there. The shoes were excluded from that camera fit but their shared nominal elevation was estimated with the globes. The archive does not justify moving individual lamps to erase residuals.

At the southwest end, the upper lamp cluster lies about 19 cm west of the inferred square centre (−22.82, 59.22). A single transform for all detail levels and the reflection puts the casting at (−22.974, 59.22), yaw +6.1°, uniform scale 0.74 and vertical offset +0.211 m. The southwest base enters the 1.209 m masonry surface by 4 mm. The three other standards have the same nominal stature. Their sculptural details remain generic.

## Review scope

The eleven Rol landmarks helped fit the placement. The live desktop score is 11/11 within tolerance, median 8 px, overlap 86% and boundary F1 46%. The independent modern F camera remains 10/10, median 5.9 px, in local casting coordinates. It checks the shape independently of the bridge frame. The unconfirmed E corner retains its exploratory label. The weak contour score is material even with a good landmark fit.

The [new review](../reviews/ronde-751-m18.json) records independent shape-only observations on the projected triangles against Rol and its traced outline. Both assess pose at 3/4 and silhouette at 2/4. The high closed left arm and the lower right leg and foot still diverge. The [earlier](../reviews/ronde-751-r5a.json) [reports](../reviews/ronde-751-r5b.json) include lighting at the prior placement and are historical. Their crop fingerprint was `206bf08dbe6b6dd4f910b5a132e4883c29fcdd999889427fc1513839e23734f1`. The current fingerprint is in the new record. The test hashes every projected triangle intersecting the crop and the landmarks.

## West corner and moorings

[Rol 751](../../public/photos/full/751.jpg) shows a 38 px dark upright from about (6612, 2665) to the bend near (6686, 3840). Inverting the camera at X −24 m places these points at (Y 1.58, Z 58.05) and (Y −2.70, Z 58.19). A short socket, band and lower elbow are visible. The function, hidden connection and exact depth are unknown. A73764X projects it to a 3–4 px stripe at x1727–1729, too small for a shape check. The model includes it only at this corner. Ray tests check that the stone lip interrupts it while the upper bed leaves it visible.

The [A73764X scan](../../public/photos/full/A73764X.jpg) constrains three floating hulls separately from the plan marks. Waterline errors are 26.0, 12.8 and 19.6 px. In Rol the bow finials stay above the hull with maximum horizontal error 36 px. The worst vertical discrepancy is 87 px, sensitive to river level and trim. At the barges the inferred lower landing projects 3.1 m to the coping centre, leaving at least 30 cm of water between hull and coping. The gangways and mooring lines end at the new edge. The narrow upstream strip at the portal stays separate.

Plot 55 retains the plan width. Moving the west elevation 4.18 m in Z and raising its upper windows and roof by 0.49 m gives a maximum 4.4 px discrepancy across five Léon controls. Three upstream canopy heights put the skyline at y734, 724 and 745 against y734, 723 and 745. These are fits to observed outlines. Their depths, precise planting and the structures hidden by the embankment are uncertain.

Run `node --test tests/{bridgeIron,ironRelief,candelabrum,scoring,quayBoat,quayTrees}.test.mjs` from the repository root. For the registered model and trace use the Ronde study and the browser checks in `tests/scorecard.mjs`.
