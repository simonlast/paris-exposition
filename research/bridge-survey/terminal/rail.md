# Last scroll at the southwest quay

This baseline uses M31 at `01931dba2171`. See [the revised seat](turn.md) for the subsequent trial.

Rol 751, 21 April 1925, resolves a small bright turn and a darker loop against the landing plinth. A shadow could explain part of that second shape. It does not establish a second fitting. Leave the loop unresolved. The plausible shadow readings merit a depth trial once a second view constrains where the long rail actually reaches the quay.

## Contact and direction

Use the original 8470 × 6167 scan at x 6650–6840, y 4520–4830. Run `node research/bridge-survey/terminal/triangulate.mjs` from the repository root. The isolated test uses the actual quay. The exported `terminal(scene)` also accepts an assembled district after updating the 751 view. Both produced the same classifications on the M31 scene.

For each proposed shadow point, intersect the recorded line of sight with the visible stone. Require the first hit on the projecting cheek, at X −23.897 ± .003 m, facing west. Then test for obstructions in the direction of the sun, excluding only the fence under investigation. Report its actual intersection separately. The upright at (6739,4770), the head at (6737,4662) and the neck at (6762,4608) cannot be used as receivers. The first two project to Z 58.155 and 58.168 on an extended plane, beyond the wall. The neck is hidden by the fence.

Let u run from the camera toward the candidate feature and v from the wall toward the sun. Solve for the nearest points on these two rays. Positive separation is from the second ray to the first along the unit vector parallel to u × v. The last column gives the required position change relative to where the same eye ray meets the nominal plane of the fence, in the local direction toward the river. All measurements are in millimetres. The shifts are hypotheses, not survey measurements.

| Source x,y | Dark x,y | Receiver Z m | 14.90 UTC | 15.15 UTC | 15.40 UTC | Outward at 15.15 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 6758,4598 | 6769,4628 | 58.347 | +21 | +36 | +49 | 498 |
| 6735,4625 | 6767,4650 | 58.332 | −52 | −34 | −17 | 524 |
| 6735,4625 | 6766,4660 | 58.324 | −30 | −9 | +11 | 502 |
| 6735,4625 | 6755,4668 | 58.264 | +19 | +40 | +60 | 539 |
| 6735,4625 | 6750,4703 | 58.229 | +99 | +133 | +163 | 468 |
| 6718,4645 | 6757,4687 | 58.270 | −41 | −15 | +10 | 532 |

The four readings of the same tip are alternatives. The innermost dot at (6750,4703) misses by over 99 mm even at the earlier angle. The middle tip and lower return miss by 9 and 15 mm at the estimated angle. The projected offsets there are only (+2,−2) and (+3,−3) pixels. Both lie near the stroke width. The inferred features would be roughly 0.49 m farther along the railing, 0.15 m lower and 0.52 m farther toward the water. Oblique viewing couples these displacements. A small residual shows only that the two rays nearly meet. It does not identify their correspondence. The M31 fence does not physically intercept any of these rays. The point (6735,4656) is a further rejected emitter because its sightline misses the M31 rail.

Moving the entire rail along the camera rays preserves the visible top but buries the feet in the paving. A separate trial splaying the four eastern bays changed contact and lost the ray through the nominated source tip. It cast a shadow onto the lower mark, but the dark tip was missed at the nominal hour. The existing cornice and opening measurements are independent reasons to keep the sun angle. Seek an oblique image resolving the seat before changing the alignment.

## Inspecting a rendered shadow

Run these commands from the working tree root, setting `p` to this folder. NumPy and Pillow are needed. Use a separate mask from each revision if geometry differs.

```sh
node "$p/mask.mjs" > /tmp/rail-mask.json
python "$p/measure.py" --rays /tmp/rail-mask.json .test/comparisons/751-stone.png
```

The mask checks the actual fence along the sun ray on the exposed wall at two-pixel intervals in the scan. Keep x 6772–6852 and y 4640–4760 clear of the joint and modeled boundary. The mask uses the same fixed region across the M31 lighting trials. A fitted optical spread of 2.32 native pixels smooths the predicted coverage. Treat less than 5 percent as clear and greater than 70 percent as shadowed. Divide the grayscale deficit on each row by the median wall level at x 6872–6949. No exposure tuning or recentering is applied.

Correlation and intersection over union at relative deficits of 10, 15 and 20 percent measure consistency with predicted shadows. The mean absolute difference to the original in the same units measures a separate historical discrepancy. The original shows little corresponding darkening at the M31 location. A sharper simulated shadow can score better on the first comparison and worse on the second. If moving the rail, recompute the visible patches and do not compare absolute averages over different masks without also reporting the result on their common support.
