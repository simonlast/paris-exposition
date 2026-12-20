# Western quay review

**Revise.** Three rounds have run. Passing the engine and interaction tests qualifies this build for feedback. The scene still needs further visual review before acceptance.

## Evidence and repeatability

Use [Rol 751](../../public/photos/full/751.jpg) and [Léon A73764X](../../public/photos/full/A73764X.jpg) as simultaneous constraints. The first records construction in April, the second the opening weeks in May. The reconstruction omits loose construction materials. Neither scan measures colour reliably. The shaft, landing, lanterns, hall and boats all have projection tests. The arch has section rays. Those tests cover selected features.

Run `COMPARE_DIR=.test/quay/candidate npm run compare -- --west`. The two complete pairs, five native-coordinate cuts and nine uncropped explorer views use the same scene. Keep each candidate in a separate folder for the next round. In particular inspect the low side view from over the river, the human-height view above the landing, and the return toward the shaft. Use `npm run test:scorecard` after building for both screen sizes, the overlay, individual points and the transition to low flight. The independent opinions for the bronze are [A](ronde-751.json) and [B](ronde-751-b.json).

## Round 1

Three makers worked on cast iron, light standards and the boats. Each reviewed someone else's work against the first integrated images in `.test/quay/dev`. All three identified the floating shaft and the lit obstruction in the opening. The shaft had no lower support after cutting the bank, and the backing plane was buried inside the southwest mass. The arch front and lining had different coordinates at the same edge. The missing railing left an empty strip, the castings looked rigid and the upper lamp glass was opaque.

We extended the foundations below water, matched the intrados to the face, built the stepped bollard and curled guardrail, moved the retaining lip and refitted the camera with an independent width check on the shaft. We retained the negative registration evidence on the repeated lamps in [ironwork](../ironwork.md).

## Round 2

The independent retest in `.test/quay/r2` found the crown and course turns much closer. The plinth still obscured the outer edge, a bright crescent and the light footings exposed the short recess, and the rail disappeared against the river. A wall hid the braced undercroft of the Lévy pavilion. Reviewers identified a missing festoon and a reversed lean on the bronze. Their criterion scores remain separate from the measurements.

We extended the passage, returned the footing material into shade, added the projecting pier and rolled courses, lightened the low rail, added a stepped octagonal foot and continued the quay cut to expose the bracing. The [Lévy and boat study](../quay-hall.md) records a remaining 304 px vertical error on the boat standards.

## Round 3

All three critics retested the same integrated images in `.test/quay/r3`. Ratings are on a 0–4 scale, with 3 close and 4 indistinguishable at evidenced resolution. The ratings below come from independent reviewers, without averaging away objections.

| Part | Technical match | Aesthetic quality | Remaining objection |
|---|---:|---:|---|
| Passage | 3 | 2 | All three saw bright lines at the base of the dark passage. The right pier still covers too much and the stone courses are too regular. |
| Ironwork | 2 | 1 | Repeated garland clusters obscure the shell and mask rhythm. The open webs lack depth in the far view. |
| Candelabrum | 2 | 2 | Lantern proportions are close. Glass reads as solid. |
| Bronze figures | 1 | 1 | Pose, links between the hands, negative space and anatomy fail the close view. |
| Lévy hall | 3 | 2 | Glazing, upper trim and shadow beneath the structure are weak. |
| Boats | 2 | 2 | Blank ends and high foredeck, rigid planting and an obstruction at the stair. |

After the third review we closed the footing return, removed the railing across the blue staircase and moved the first table aft. The overall scene stays open. Further reviews must challenge those changes, castings, the north bank, plain retaining wall and the provisional gilded groups. See [southwest group references](../renommee.md).

## Scorer limits

The 751 study scores the projected medium-detail bronze at the same camera and pixel scale as the negative. A hand trace and eleven visible joints are estimates. Compare raw positions before interpreting the translation diagnostic. Eight of the points describe the central figure. The raw median error is 53 px. Only 3 of 11 points meet the 16 px tolerance even after subtracting the median shift. Shaft and plinth registration can mask anatomical failures in a full-lamp score. Restricting the mask to the bronze and using a boundary measure exposes these failures.

The reviewers also challenged the scorer. A hole crossing the trace added a false bronze island, and the masks originally had unequal lower limits. Both stop at the same row now. A browser test checks background and interior samples. A geometry fingerprint requires a fresh judgment when a change moves the projected casting.

## Passage rounds 4–7

The [full negative](../../public/photos/full/751.jpg) shows rounded ends on the underside of the arch. The mitres continue to a dark vertical break. On the lower courses, the visible break lies near column 7580. The projection below the spring line puts this about 1.7–1.9 m behind the mouth, with uncertainty in the exact end. That is a constraint on the length of a stone return, not the total depth of the passage. Only one upright and its stepped foot are easy to place. The interior behind them, material of the upright and height of the landing are uncertain.

- R4 turned the ribs onto the soffit. Reviewers scored the passage 2–3 technical and 2 aesthetic. A narrow white line ran down both sides. The ledge triangles had downward-facing normals and a 2 mm gap.
- R5 closed the joint by sharing its full profile. Upward ledges now have a regression check at 24 points. The dark gradient still erased too much detail under direct light.
- R6 separated daylight into direct and indirect contributions, raised the parapet and shortened the landing fence. Reviewers scored it 2.75–3 technical and 2.5–3 aesthetic. The floor stayed light too deep into the arch. Lower courses appeared to extend indefinitely.
- R7 ends the relief, adds the upright and moves the estimated April exposure from 16.1 to 15.15 UTC. The pillar in the foreground, projection of the footing, shadow extent, unmodeled equipment and ground materials still disagree with the negative. Do not consider this accepted.
- R8 narrows the upright foot and places it farther into the opening. The wedge of deck visible over the crown is covered at the cornice. The foreground stonework still has insufficient height and the floor in the return view meets a hard shadow. An independent reviewer gave R7 3.1/4 technical and 2.8/4 aesthetic. R8 needs a separate judgment.
