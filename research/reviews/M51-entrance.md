# British entrance canopy · June 1925

Two photographs constrain the top edge of the projecting canopy. In [A45534](../../public/photos/full/A45534.jpg) the lip runs from about (1008,1056) over (1162,1022) to (1320,1053) in the 2560 × 1900 scan. The lip rises roughly a tenth of its span. In [A45536](../../public/photos/full/A45536.jpg) the right tip ends near (2000,1057). The foreshortened tip comes down over a narrow dark collar. The earlier reconstruction placed it about 39 px too far right, although the frontal width was credible. [A45535](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Pavillon_de_la_Grande-Bretagne_-_A45535.jpg) repeats the scallops. Its near-identical viewpoint adds little depth information.

| Model | A45534 lip height RMS, px | A45536 lip height RMS, px | A45536 right tip x |
|---|---:|---:|---:|
| M50 | 7.06 | 17.87 | 2038.8 |
| C2 profile | 1.50 | 5.66 | 2003.2 |
| C5 and C6 profile and folds | 1.58 | 5.41 | 2003.0 |

The 3.48 m span and both camera transforms stay fixed. C6 raises the centre 0.323 m above the ends and bows the front 0.314 m toward the avenue. The original rise was 0.202 m. The ends now sit about 0.41 m farther back. These are fitted dimensions. The side image helps separate the depth of the ends from the width of the door, but does not uniquely determine the central bow. The reported errors use the same marks as the fit.

Two shaded notches on each shoulder are particularly legible near x1870–1960 y1000–1050 on A45536. Three folded ridges follow the profile. They cast their own shadows. The photos do not establish open holes, the exact alloy or the section of each fold. The lowest tooth of the sunburst and its edge now meet the jamb ornament behind the end of the cap. The shortened support shafts enter the underside below the trim.

Ten filled lobes flank a central notch. The count and materials are estimates. A first trial let these faces cross the dark support and broke the lower edge into dots. The revised lobes sit forward, embedded at the edges in their own rolled rims and lower rail. The C5 trial still looked too deep. At a 788 px comparison width and about 35–39 px pitch the two central scallops in C5 measured about 26 px to the bottom of the shelf. The original shows a bright line about 15–18 px below the peaks. C6 reduces the central rise from 117 mm to 70 mm and lifts the spring in the middle. The visible line now starts 13–15 px below the peaks. A second reviewer preferred C6 at the entrance and obliquely, with reservations about the bright rail thickness and weak dark grooves on the shoulder. The shape near the end posts remains less certain than the centre.

Run `node --test tests/portal.test.mjs`. The profile check takes the highest vertices in 17 sections and interpolates the projected heights at 12 frontal and 10 oblique marks. It also casts eight upward rays per collar. All four tests passed with 52,539 portal triangles in 11 batches, 308 triangles and 32,640 bytes over M50. The doorway floor and casework are independent of this change.

## B08 · Floor flicker

Run `npm run test:britain-floor` with local Chrome. The [motion check](../../tests/britainFloor.mjs) saves frames and statistics in `.test/britain-floor`. The [geometry test](../../tests/portal.test.mjs) probes the landing at 1 mm either side of its joints, checks material identity and verifies the support underneath.

Use the normal WebGL world, canvas 1056×660, static time 0, six entrance-relative cameras. Compare each open patch at the reference pose, after a 0.5 mm sideways or inward shift, on exact return and on a 24.17 mm forward or lateral shift (one walking frame at 60 Hz). Only street is a valid pedestrian location. Other cameras are inspections 1.62 m above the upper landing, including reverse and oblique views. The test checks frame stability on the plain floor. Furniture edges, door stiles and threshold boundaries are excluded. It does not measure frame cadence. CPU geometry coverage is still needed to exclude loss of the floor itself.

The original dark floor at y = 1 m overlapped the top stair and both foundations. Removing it or temporarily lifting it 6 mm in isolated diagnostic copies both eliminated the repeating stripes. The integrated cut leaves its top at 1 m and removes the overlapping backing. No change in camera near plane or shader is needed.

Percentage of pixels with any RGB channel changing by over 20 levels, stock before cutting. Identical repeats yielded zero in all cases.

| Camera | Side 0.5 mm | In 0.5 mm | Step |
|---|---:|---:|---:|
| Street | 0.00 | 0.00 | 100.00 |
| Front | 16.65 | 78.62 | 46.09 |
| Door | 84.47 | 88.02 | 55.95 |
| Inner | 27.57 | 80.57 | 47.00 |
| Oblique | 69.16 | 48.22 | 65.80 |
| Reverse | 0.00 | 11.68 | 88.32 |

After the cut every entry is 0%. Measured p99 maximum absolute channel change is 1 at 0.5 mm, 0 on exact return and 1–2 on the walking step. Acceptance limits are 6 levels and <0.1% large changes for 0.5 mm, 1 and zero on return, and 14 levels and <0.5% for the step. This separates perspective and quantisation from the 63–82 levels observed in failing movement samples. The additional lateral walking step on the finished model also measured zero large changes on all six patches. No test here establishes the condition of the rest of the district.
