# The quay below the Amours gangway

The [September Autochrome A47104S](../../public/photos/full/A47104S.jpg) shows eight arch tops, then open water separating the hull from a pale foreground edge. The old straight apron hid that entire face. The revision narrows the quay near the white and red boats. It keeps the September lens, berth, hull, water level and blue landing fixed. See the [dated source register](boats.md) for credits and differences between April, May, June and September.

## Reading the September edge

Use the [survey pose](../../src/archive/surveys/amoursSurvey.ts) and metre coordinates along the bank, `a = (x − 0.1(z − 56))/√1.01` and `d = (z + 0.1x − 56)/√1.01` inland. The lens at (a, y, d) = (−101.447, −3.899, +0.346) stands 2.09 m above the sloping apron. It is 0.20 m riverward of the estimated rail axis. A raised camera or a lean over the rail is possible. The actual stance is unknown.

At the old d = −3.295 m front, all eight arch rays cross y = −5.84 to −5.89 m, below the −5.73 m coping. To match the foreground edge there by changing height alone would put it below −11.5 m, under the model waterline at −8 m. Moving the vessel out 2.785 m would displace a representative point on its river flank by 98 pixels in [A73764X](../../public/photos/full/A73764X.jpg). The three May waterline errors remain 26, 13 and 20 px.

On the 2560 × 1900 scan, take the strongest positive horizontal luminance change near the pale edge in rows 1310–1779, after a 1.6 px Gaussian filter. A robust line gives x = 2349.05 − 0.4931 (y − 1500), median absolute residual 2.90 px. On the retained coping level the endpoints imply d = −0.529 and −0.503 m, at a = −92.08 and −96.29 m. A47105S gives x = 2366.24 at the centre row, a companion angle too similar to provide independent triangulation. Taking the edge as a rail instead gives d ≈ −0.15 m. Alternative arch assignments put the coping 0.61–0.73 m out. The reading establishes a substantial setback more securely than its precise depth.

The [IGN section](../bridge-survey/foreground.md) offers a separate check. In 3 m windows at a = −95 and −100, the first percentiles of d for 2023 returns with −6.35 < y < −5.80 are −0.565 and −0.505 m. At −90, moored objects already contaminate this estimate. These recent levels cannot identify temporary 1925 works.

## One taper, three landing breaks

The model uses a 39 cm wide coping centred at d = −0.315 m near the camera, outer edge −0.510. The [June view A45420S](../../public/photos/full/A45420S.jpg) shows two horizontal bars, individual foot straps and interruptions at the gangways. It argues against an abrupt kink in the rail. Hold the three openings and post count. Compare seven upper rail contacts from x1012 to x1236 using the [June pose](../bridge-survey/june.py). The first twelve nearer posts are unchanged.

| Trial | Median horizontal pitch (px) | Median inclination | Seven-post radial RMS (px) | September near plank end x |
| --- | ---: | ---: | ---: | ---: |
| June marks | 39.5 | 18.2° | — | — |
| Straight old edge | 32.6 | 20.4° | 26.8 | 2301 |
| Taper ending before white gangway | 12.7 | 44.4° | 65.0 | 2677 |
| Taper ending four posts beyond it | 21.1 | 30.3° | 36.1 | 2529 |

The near side of the September gangway continues to about x2500 at the mask. Shortening the first taper to 4.88 m reverses three projected rail intervals in June. Lengthening it to 19.82 m preserves the September water strip and reduces the June error. One more post brings the stone inside the visible strip at x2497. The adopted single transition runs from a = −63.20 to −83.02 m, crossing the white plank at d ≈ −1.376 m. The return from −127 to −140 m joins the distant bank outside the measured section. Both joins are estimates.

The September render follows the 470-row fitted edge within 2.91 px median, 6.22 px maximum after resampling to native size. This measures a fitted region. June remains worse than the original straight rail at x1179 and x1236, about 29 and 44 px high. The far June rail is also too high. Continued uncertainty in the June lens, moorings and season precludes reading the taper literally. The September deck screens, terminal post and loose lines below the gangway remain unresolved.

## Repeat the check

Run from the project root. The Python study uses NumPy, SciPy and Pillow. An optional `--render` takes an uncropped registered view, `--companion` a full A47105S, and `--bank` the array from the IGN query linked above.

```sh
python research/bridge-survey/amours-close.py
python research/bridge-survey/bank-edge.py
node --test tests/quayBoat.test.mjs tests/quay.test.mjs
node tools/geometry.mjs
```

The assembly check requires the white hull to be the first surface at the eight arch readings and 55 px farther down. It checks water and stone 30 px either side of the foreground line, both white post seats across the skew, rail shoes on the fall to the drain, all three gangway openings and the blue landing. The original minimum hull clearance applies even against the widest section. Normal walking boundaries and low-flight limits are unchanged.
