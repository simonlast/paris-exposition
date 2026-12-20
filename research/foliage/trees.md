### Tree silhouette checks

The four control crops measure sky seen through foliage, separately from crown height and the horizon. In each crop soften the blue channel with a 1.45 native pixel Gaussian. Count pixels over 64% of the interval from the local dark body (15th percentile) to median open sky. Cross-check at 77%. This reduces sensitivity to exposure and plate grain, but sky, a bright building and a pale leaf can still coincide.

| Body sky fraction | Photograph | Before | T10 |
|---|---:|---:|---:|
| A47102S entrance | 7.66% | 0.09% | 9.57% |
| A45587S garden | 14.62% | 3.90% | 9.12% |
| A47102S beside dome | 1.27% | 4.81% | 2.35% |
| A73764X Seine | 5.19% | 20.16% | 13.07% |

T10 varies the inclination and density of the branch forks while retaining the seeded sequence, trunk seats, atlas and tip flex. Close tips contract to the permanent skeleton with distance. Two distant trees have adjusted width and angle and one taller upper spread. Visible clump borders and a still-open distant skyline remain. Garden upper-edge RMS grew from 14.2 to 16.7 px, so the body result is only a partial improvement. The potted standards and absent distant pavilion in A47152S need separate evidence. Neither is a canopy diagnosis. Run `node --test tests/{foliage,gardenCanopy,quayTrees,primavera}.test.mjs` for geometry checks.

From the project root use `python research/foliage/light.py .test/comparisons` after `npm run compare -- --details`. Additional directories give additional versions. After the transmission shader change the body values in table order are 9.59%, 9.17%, 2.35%, 13.07%. A high-contrast leaf edge can bias this metric. Look at the diagonal silhouette above the garden eave as well.

### B11 · branch contact

Intersecting a whole card near the branch left some visible stems floating by up to 4 cm. Seat the base of the alpha silhouette and bend the sheet in two directions, rotating normals with the tangent. The [test](../../tests/foliage.test.mjs) checks contact through the fade. Check the same four crops in table order. B11 body readings are 9.98%, 16.27%, 0.28% and 11.49%. The four-region mean absolute error falls from 4.09 to 2.82 percentage points. The garden skyline improves from 16.7 to 15.5 px RMS. The entrance and dome still lose some perimeter agreement. The Seine is too open, and isolated clumps still read as round.
