# M59 · Low branches and the northwest group

Against 2eaae95d0bee. Feature reviews only. No new scene acceptances.

## Under the crowns

Four shoots sharing a single pivot made a conspicuous star against the sky. The terminal pair now emerges at different points along the last straight length of the limb. The setback is bounded so neither branch crosses the height threshold for fine detail. Both resolutions meet the same wood. The shaft gets another bend by reallocating one ring from a short lateral. The blade normals turn away from the midrib. Template triangle counts are unchanged.

The first narrower leaf experiment failed the centimetre test and produced a 460-pixel isolated cluster. Discarded it. All 84 attachment points in the new templates hit wood. The district contains 15,786 permanent and 14,232 terminal joints. Conservative peaks for the three permanent forms are 102, 101 and 100 of 128, with 151 of 160 terminal places occupied. The capacity check visits every grid cell touching the core bounds because the tips no longer start exactly on the permanent spray.

A second study preserved 10,851 RGB colours instead of 57 among pixels with alpha above 215 on the same 512² sheet. Lossless WebP added 112,291 bytes. Holding coverage fixed, the mean maximum channel difference on green pixels in close views was only 0.63–0.95 of 255, p95 2. We kept the original indexed scan. Next test the directional response of the leaf surface.

The maker rates the lower junctions **3.3 technical and 3.0 aesthetic** out of four. In the Pomone upward view I can still trace the long angular stock and see abrupt changes in twig diameter. The west Primavera eave has a dark sheet and the distant clipped trees need another pass. The plates do not resolve these individual forks.

## Frémiet on the north landing

The [source study and reproduction commands](../bridge-survey/northwest/README.md) distinguish the installed work from the maquette. Compare the left wing, raised hand, head, lower leg and support separately. Never reshape a 3D volume to close a single highlight hole.

| Check | Eye | River |
| --- | ---: | ---: |
| Triangles | 47,924 | 9,766 |
| Median nearest surface error over 184 survey returns | 7.87 cm | 8.27 cm |
| RMS over the same returns | 13.08 cm | 13.83 cm |
| 751 intersection over union at threshold 203 | .779 | .771 |
| Range over thresholds 191–209 | .655–.829 | .647–.820 |

The generic group scored .421 at 203. The one-way survey residual cannot detect excess material between returns. The new outline diagnostic gives a 3.2 px median and 18.8 px 95th percentile error from the external plate contour to the eye mesh. The hoof has 7.4 px median error and the descending wing 23.4 px p95. Blur and bright metal make these guides for inspection. The head and tucked leg should be checked from the other bank before moving them.

Both index buffers share 26,596 vertices. The combined file grew by 585,520 bytes to 1,009,076 with the southwest section unchanged. An early distance switch flashed 819 and 964 gold pixels in two millimetres across the outward and inward thresholds. The main camera now holds the detailed casting and the mirror uses the reduced one. Check both directions with `npm run test:gilding`.

The maker scored this study **3.1 technical and 2.8 aesthetic**. A second reviewer scored **3.2 and 3.0**. The hand and wing gap hold in the registered detail, but the outer feathers still catch light in regular stripes. The cylindrical foot, simplified rocks and brace, carpus and partly hidden underside read poorly from below. The reverse camera fit is uncertain. Both eastern pylons remain open.

## Leaf surface under direct sun

The same nine Leaf Set 024 samples now supply OpenGL tangent slopes and roughness on the two closest shoot layers. One linear 512² indexed PNG adds 89,772 bytes in transit, approximately 1.33 MiB for RGBA8 with mipmaps, one lookup and no extra draw. Coverage still comes from the original colour atlas. The offline builder uses matching cutout order, edge dilation, blade size and stem pivot. Rebuilding from the verified CC0 archive reproduced all three textures byte for byte.

The measured roughness median is about .37. At the scale of these leaves the untreated scan produced distracting hard highlights and one variant failed the 1 cm test. The selected response raises roughness by .34 and uses .9 of the scanned slopes. The reverse follows the same physical midrib and remains translucent. This is an appearance choice, not a historical claim about species or leaf moisture.

With a fixed directional light the production shader changed 4,780 green-channel pixels by more than one code relative to a flat constant sample. No alpha pixels changed. The two reflection checks returned exactly. All 24 motion samples returned exactly and the 25-view eave path retraced. The largest isolated cluster in the six sampled views was 194 pixels. The independent close review scored 3.35 technical and 3.05 aesthetic. There is clearer venation in the pale tips, yet the upper sheets at Primavera remain obvious. At the measured dome the silhouette overlap is 72.37% and the interior sky fraction is 3.92% against 1.27%. Along the Seine the right opening is 36.46% against 36.94%, but the crown contrast is 48.77 against 38.65. Distant fidelity still needs work.

## Timing experiment

On the previous release, cutting about 95,000 hidden triangles from the reflection preserved pixels on 49 checks but left 16 late callbacks on each side of a four-run comparison. Rejected. The long frames began before the first input. Freezing the map, bypassing timer queries and forcing a flush did not fix the delay. Removing live backdrop blur on the navigation and round buttons did.

Fresh Chrome launches in ABBA BAAB order on the M5, same 4.2 s river turn and 1925 × 1246 render size. Late callbacks with blur were 3, 3, 4 and 2. The tinted version had zero in all four. Median completed frames per second went from 59.11 to 59.74 and GPU p95 from 14.98 to 14.84 ms. The avenue pair went from three late callbacks to zero despite an increase in GPU p95. This is a pacing result. The new tint is slightly denser and sharp background lines can remain visible. Tested controls over bright clouds, river, trees, avenue and a narrow viewport.

## Integrated release checks

387 tests passed. Desktop and touch, the 15 local links, probe reproduction, west sweep, visibility, showcase glass, glass motion, Britain floor, both river runs, depth and court motion passed. The registered panels changed slightly even on the historical side after switching the compositor. The comparison guard correctly skipped mismatched panels. Re-rendered the previous scene with identical controls. Used lossless browser screenshots for the nine pairs whose 512-wide reference planes then matched exactly. Used the matched JPEG pair for DELZA, whose lossless references differed. The largest full-frame change in outline recall was +0.075 percentage points at 751. The largest loss was 0.008 points at A47195. The tighter native Sciences measurement is more informative than the full bridge frame. Neither statistic establishes a visual pass.

All nine M5 routes at 1925 × 1246 completed 59.75–59.87 frames per second with zero late callbacks, shader compiles or link checks. The separate whole-frame GPU timer passed at median 11.43 ms and p95 14.28 ms. Component timings are **open**. First DELZA split medians were scene 7.03, contact 6.11 and sum 15.08 ms, failing contact's 5 ms limit. Repeat medians were windows 3.80, scene 8.47, contact 5.77 and sum 18.48 ms. All four exceeded their limits. Keep the existing thresholds. The river split passed with a 14.53 ms median sum on the isolated run.
