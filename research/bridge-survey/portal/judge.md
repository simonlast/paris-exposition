# Rol 751 west passage · independent image checks

Requires Python 3.11+, Pillow, NumPy and SciPy. From the repository root run

```sh
python3 -B research/bridge-survey/portal/judge.py candidate.jpg
python3 -B research/bridge-survey/portal/check.py
```

The first argument must be the exact 975 × 1020 render, a 1950 × 2040 crop, or the full 8470 × 6167 scan. Default reference is public/photos/full/751.jpg, [Agence Rol, 21 April 1925](https://gallica.bnf.fr/ark:/12148/btv1b53145086f). Use `--source path` for a different local location. Upper-left origin (6520,2960), 1950 × 2040 native pixels, 2:1 Lanczos reduction. Measurements use the smaller coordinates, so each pixel represents two original pixels. All thresholds and positions below were set from the source and synthetic errors before assessing a render. They are proposed review tolerances, independent of performance and release gates.

## Frozen image criteria

Take 8-bit luma with Gaussian sigma 1.25 px. Average seven adjacent columns or rows, locate valleys and signed maximum slopes in the reference ±9 px around the manual marks, then search the candidate within a limited radius. Candidate contrast must be at least 21% of the reference. Reward nearby edges with strength up to the reference value. A missing mark costs the full search radius, four pixels above the grade 1 threshold. No geometric alignment, lens adjustment or per-image control tweaking.

| Criterion    | Evidence                                                                  | Maximum RMS error in px for grades 4 / 3 / 2 / 1 |
| ------------ | ------------------------------------------------------------------------- | ------------------------------------------------ |
| Courses      | 11 seam centres × 5 columns                                               | 2 / 5 / 10 / 17                                  |
| Fan grooves  | 34 picks across 4 heights, following the fanning joints above the opening | 2 / 5 / 9 / 13                                   |
| Intrados     | 17 points on the shadow boundary from the left turn to the right curve    | 3 / 7 / 14 / 25                                  |
| Arris        | 11 points on the descending left side of the corner chamfer               | 3 / 6 / 12 / 20                                  |
| Boundaries   | 17 points on the left edge, interior return and underside of upper ledge  | 3 / 7 / 14 / 23                                  |
| Base         | 14 at the lower seam, bevel and return corner                             | 4 / 8 / 15 / 22                                  |
| Camera proxy | Length of the median horizontal and vertical offsets                      | 2 / 5 / 10 / 18                                  |

Each grade requires 95 / 85 / 65 / 35 percent coverage respectively. A lower score is 0. These scores indicate agreement only at observed marks. Treat 3 as close and 4 as strong evidence at the sampled resolution. A repeated coursing pattern can lock to the wrong seam. Read absolute positions, missed count, off-pattern extra valleys and contrast ratios alongside the grade. The registration proxy responds to geometry and occlusion as well as camera error. The camera score uses x and y coverage separately, so a missing adjoining rib or a bright background at the left boundary lowers this score even where median offset is small. A physically correct surface can still miss a shadow mark. In particular, the dark foreground obstruction at right, temporary white post, ground debris, lamp shadows and seams on the far side of the opening are outside the geometry target.

## Source control

A separate JPEG of the full-resolution crop compared against the original yields all eight grades 4, 148/148 marks, at most 0.2 px group RMS, 0.0 px median offsets. At x=184 the eleven dark seams centre at y=176,233,292,349,406,462,518,575,632,686,743. Synthetic blank, translated, blurred and overlit cases are checked in check.py.

For light, divide patch medians by the lit outer face. Grade 4 / 3 / 2 / 1 permits RMS differences of .04 / .09 / .17 / .28 in those seven ratios. The source face reads 170/255. Relative medians are .27 under the ledge, .24 high on the reveal, .64 at the transition, .95 in its sunlit band, .14 in the deep recess, .21 on the right return and .90 on the plinth. The reveal should visibly darken upward. Absolute exposure is reported separately. These ratios describe a historical print, with unknown response curve. They do not establish material reflectance or the sun’s exact position. A misaligned arch can also shift the patches, so prioritize geometry first.
