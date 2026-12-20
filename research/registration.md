# Reading the outline measurements

Run `npm run compare`, then `node tools/outlines.mjs`. Set `COMPARE_DIR` on both commands to retain an iteration. The second command reads only the paired captures and writes `outlines.json` alongside them. It leaves the interactive Comparisons tab untouched. Save results before making changes.

**What it measures.** Work at 256 and 512 pixels across. Exclude 8% on all sides to reduce the influence of the negative border. On a luminance image, thin the Sobel response to local peaks across the edge. Keep jumps of at least 12 levels. Weight by the square root of magnitude, capped at 75 levels before taking the root. Look up edges in the opposite image within 2 and 4 pixels respectively, with normals within 30 degrees in either polarity. No translation is fitted.

Recall counts how much of the photographed structure has a nearby counterpart. Precision checks how much of the rendering is supported. Many boundaries can match a single edge. The harmonic mean is therefore prone to overrating repetitive ornament. We repeat the test after four cyclic displacements of about a fifth of the frame. Subtract their mean F1 from the measured F1 and divide by the remaining possible improvement above this control. A negative value means a view scores worse than the displaced controls. A blank frame is an error.

**How to use it.** Compare iterations of the same pair, narrowing inspection to the details responsible. Keep the raw scores and controls. Inspect the actual scan and obliques when the scales disagree. Reflections, vegetation, exposure, construction equipment and the absence of people affect the score. Even a perfect match does not validate lighting, scale, concealed geometry, response to motion or workmanship. The bronze uses a separate subject mask, boundary distances, joint locations and withheld cameras. Independent technical and aesthetic ratings remain mandatory.

## Initial comparison

The first run used the published [M7](https://github.com/simonlast/paris-exposition/commit/5f24c6b9cac2) pairs and local [M8](https://github.com/simonlast/paris-exposition/commit/69fc6cc69884) pairs. Values are percentages on the two corrected scales. Last two columns show why an unadjusted F1 can be misleading.

| Plate | M7 coarse | M8 coarse | M7 fine | M8 fine | M8 raw fine | M8 displaced fine |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 751 | 42.4 | 39.8 | 56.2 | 57.2 | 81.5 | 56.8 |
| A47195 | 50.1 | 59.6 | 59.0 | 68.7 | 83.9 | 48.8 |
| A45530 | 47.6 | 47.7 | 57.5 | 57.5 | 79.3 | 51.2 |
| A47154 | 44.6 | 44.6 | 53.3 | 53.3 | 74.4 | 45.2 |
| A73764X | 34.6 | 34.9 | 42.8 | 42.8 | 73.8 | 54.2 |
| A47102S | 44.3 | 44.0 | 51.6 | 51.4 | 76.2 | 51.0 |
| A47152S | 52.0 | 53.2 | 64.1 | 68.0 | 83.6 | 48.8 |
| A45587S | 58.3 | 59.9 | 59.2 | 60.7 | 75.3 | 37.3 |
| A45534 | 52.6 | 66.7 | 60.3 | 73.8 | 85.7 | 45.5 |
| A45536 | 50.7 | 54.9 | 51.4 | 58.3 | 78.7 | 49.0 |

Acropole, Pomone entrance and the two Britain views improved at both scales. The quay lost 2.6 points at the coarser scale even as the new arch matched more local detail. Inspect the wide shot and the landing before revising the local stonework again. Pont des Invalides has the weakest registration. Do not compensate for that with extra noise in the water.

## Reading a detail independently

Capture with `npm run compare -- --details` and measure with `node tools/outlines.mjs --details`. The output `details.json` uses the same two widths, directions, control displacements and radii as the full plates. Both scripts share [the scan rectangles](../tools/crops.mjs). The 16-pixel outer frame, gutter and title are excluded. Compare successive captures of the **same rectangle**. At 512 pixels across a small sign, a four-pixel tolerance is much stricter in world units than at 512 pixels across the entire street.

For example, between 69fc6cc and 58e2dcb the Lina Mouton sign's fine precision went from 71.5% to 79.4% and recall from 47.0% to 61.0%. The control-corrected sign score rose from 17.1 to 42.5. The complete A47154 view moved from 53.3 to 52.2. Much of the improved panel lies inside the border excluded from the full-view measure. The neighbouring bays and distant pylon are still poor matches. Neither the full view nor the close-up is sufficient on its own.
