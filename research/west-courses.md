# Western masonry · registered checks

The two measurements are complementary. The detail crop includes the April stacking on the quay, an upright and the ironwork right at the edge of the frame. We do not reproduce the temporary building stock in summer. Use unaligned crops for the overall comparison and stations on the lamp pier for the level of each course.

The 751 passage crop starts at (6520, 2660) on a scan 8470 × 6167 and covers 1950 × 2270 px. For the saved image the corresponding paper width is 900 px. Along each of x 122, 170 and 222, average eight adjacent columns of the scan. Smooth vertically with a Gaussian of width 1.8 px, then read the ten grooves between eleven convex stone courses. At x170 their ordinates are 301, 354, 408, 461, 513, 565, 616, 670, 722, 772. With a front-plane offset of 0.198 m and the registered camera this gives an apparent pitch of 0.563 m and a spring at −4.358 m. The side samples give 0.563 and 0.566 m. These estimates depend on the registered camera.

The earlier 0.528 m upper and 0.509 m lower pitch made the first groove 18 pixels low and the last 16 pixels high at x170. The upper and lower sections are best measured separately. The spring fitted at all three samples lies close to the existing −4.33 m. The baluster pitch, break on the lamp plinth and central radial stone are assessed separately. Shadows around the reveal, camera approximation and the bright stack of boards in front of the arch limit what one can infer about exact stone dimensions.

## What was built

The upper pitch is 562 mm and the lower pitch 558 mm. The eleven rolls now carry the base down to −6.562 m. The geometry test projects the actual crease vertices, interpolates across the pier, and requires RMS error below 5.5 pixels at each station. Results are 4.8, 3.0 and 1.4 px from left to right. Reproduce with `node --test tests/quay.test.mjs`. The base of the pier is largely obscured on the plate. Its exact height is an inference.

For the arch, the visible radial joints admit several plausible solutions. On fifteen samples the fit errors for 19, 21, 23 and 25 divisions were respectively 13.4, 8.6, 8.3 and 11.7 pixels. The 23-division fit required lowering the spring another 180 mm, inconsistent with the horizontal joints, so the reconstruction uses 21. The 2.24 m returns include the continuing joints in relief. The test checks that the other two openings using this mesh stay clear. They remain provisional pending better evidence from those angles.
