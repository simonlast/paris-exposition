# Ronde des Amours at the southwest corner

## Which object

[Agence Rol 751](../public/photos/full/751.jpg) records the group in 1925. The sculpture occupies roughly 500 pixels vertically in the 8470 × 6167 scan. The crop begins at (6710, 2010). A raised hand with a diagonal rod, a figure leaning out and a third head are visible. Fine finger positions and the hidden side need other views.

Both [Jean-Pol Grandmont](https://commons.wikimedia.org/wiki/File:0_Lampadaire_du_Pont_Alexandre_III_-_Ronde_des_amours.JPG) (A, 2011, 2420 × 3833, CC BY-SA 3.0) and [Jebulon](https://commons.wikimedia.org/wiki/File:Lampadaire_ronde_des_Amours_Gauqui%C3%A9_Pont_Alexandre_III_Paris.jpg) (B, 2011, 2412 × 3510, CC0) explicitly locate their photographs on the south, downstream corner. [Coyau](https://commons.wikimedia.org/wiki/File:Pont_Alexandre_III_Paris_09.jpg) (C, 2007, 2304 × 3456, CC BY-SA 3.0) shows the matching cast, the Grand Palais, the two railings and the foot of the plinth. A and B have the same padlocks attached to the crab. C predates the locks. Leave these modern additions out.

## What the photographs support

In A and B the figure on the left bends an arm up to the mouth and steps across. The opposite figure lifts a knee above the fish, turning its head away. The garland drops below the hand between them. A fish projects obliquely from near the corner, a crab occupies the flatter side and folds of drapery turn around the shaft. Differences in the hands, weight distribution and foot contact rule out simply rotating one pose around the column.

The three modern cameras see the group from nearly the same side. The hidden figures and the exact correspondence to the left and centre of Rol remain open. A matching lamp on a different corner is useful for comparison only. Its rotation, damage and gestures must be checked first.

## Measurement

A local pinhole model uses a square bronze footprint of 1.683 m with its underside at 2.034 m above the deck. Both are working dimensions from the prototype. The centre of that square defines the horizontal origin. Positive x points right along the front edge seen in B, positive z out from that edge and positive y upward from the deck. These are provisional metres. Absolute scale requires an independent surveyed length.

Fit three cameras to the lower bronze corners, the shaft collar, the side globes, main globe and finial. Include the foot of the plinth in C. Use the recorded focal lengths of 24, 40 and 27 mm as starting values and allow optical centre shifts for cropped photographs. Refine the relative poses using epipolar residuals on SIFT matches after robust fundamental matrix estimation. On a common 830-pixel image height, 157 of 166 initial A–B matches and 328 of 337 A–C matches end within 0.55 px of the fitted epipolar constraint. B–C is the narrowest baseline and was omitted from this fit. The approximate azimuths relative to the front normal are 36°, 20° and 25°.

Triangulate 35 hand-picked features in A and B. Check each against a separate manual pick in C. The C camera was already calibrated from the structure and feature matches, so this checks the picked landmarks and does not constitute an independent camera test. Reject points with an A–B epipolar residual of 3 px or more, a C reprojection error of 4 px or more, or a shift of 0.16 m or more under a second fit including B–C with stronger feature weighting. These exploratory cutoffs leave 24 points. Their median C error is 1.77 px at 830 px height. For all 35 points it is 2.14 px. The median displacement under the alternate fit is 0.085 m among the accepted points. Depth remains weakly constrained even where the image agreement looks strong.

The table lists surface points, including folds and ornament. Image coordinates are scaled uniformly by 830 divided by each original height. Labels refer to the A and B view. Coordinates are rounded for comparison and do not imply centimetre accuracy.

| Visible point | A (u, v) | B (u, v) | C check (u, v) | Local (x, y, z) m | C error px |
| --- | --- | --- | --- | --- | ---: |
| Left hair | 176.7, 457.0 | 227.2, 522.8 | 228.5, 356.5 | -0.25, 4.29, 0.61 | 1.4 |
| Left left eye | 169.7, 499.0 | 226.0, 560.2 | 226.2, 385.5 | -0.22, 3.95, 0.71 | 0.6 |
| Left right eye | 191.3, 502.0 | 239.5, 563.5 | 237.5, 389.0 | -0.15, 3.94, 0.58 | 0.8 |
| Left nose | 177.3, 509.7 | 230.2, 567.0 | 230.5, 391.0 | -0.21, 3.90, 0.64 | 0.9 |
| Left mouth | 174.0, 514.3 | 229.5, 572.0 | 227.8, 395.8 | -0.20, 3.85, 0.69 | 1.2 |
| Left finger | 159.0, 515.3 | 224.0, 573.8 | 223.5, 396.8 | -0.19, 3.81, 0.83 | 0.9 |
| Left elbow | 188.0, 542.7 | 244.0, 601.8 | 241.8, 417.8 | -0.04, 3.59, 0.74 | 2.0 |
| Left navel | 130.0, 592.3 | 200.0, 634.0 | 207.0, 445.2 | -0.38, 3.30, 0.89 | 2.5 |
| Left crossed knee | 191.7, 684.7 | 242.5, 701.2 | 240.0, 495.0 | -0.10, 2.76, 0.60 | 2.0 |
| Left crossed ankle | 227.3, 747.0 | 269.5, 751.2 | 265.8, 534.5 | 0.13, 2.35, 0.54 | 2.5 |
| Left toe | 243.0, 769.7 | 285.0, 764.8 | 276.5, 545.5 | 0.28, 2.23, 0.59 | 1.6 |
| Right hair | 386.0, 479.0 | 390.2, 560.5 | 358.8, 381.8 | 1.04, 3.99, 0.03 | 1.0 |
| Right chin | 359.7, 512.0 | 370.5, 583.5 | 343.0, 402.5 | 0.89, 3.78, 0.12 | 1.8 |
| Right sleeve | 278.7, 498.7 | 314.0, 568.0 | 296.5, 389.8 | 0.47, 3.89, 0.42 | 0.7 |
| Right chest | 332.7, 542.0 | 350.5, 607.2 | 326.5, 419.2 | 0.75, 3.57, 0.25 | 0.5 |
| Right fist | 293.7, 560.0 | 330.2, 622.0 | 311.8, 430.0 | 0.67, 3.41, 0.57 | 3.7 |
| Right knee | 377.7, 606.3 | 380.8, 659.0 | 349.0, 459.8 | 1.00, 3.13, 0.18 | 2.1 |
| Right toe | 412.7, 678.7 | 403.5, 713.0 | 369.5, 503.8 | 1.20, 2.67, 0.19 | 2.4 |
| Right fifth toe | 396.3, 695.7 | 390.8, 721.8 | 362.2, 509.8 | 1.08, 2.60, 0.17 | 2.5 |
| Garland | 234.7, 602.0 | 284.0, 648.8 | 272.8, 454.8 | 0.30, 3.18, 0.68 | 1.8 |
| Drape | 245.0, 718.3 | 286.0, 731.0 | 277.5, 519.0 | 0.28, 2.51, 0.56 | 2.1 |
| Drape turn | 257.3, 642.7 | 293.2, 677.5 | 283.0, 475.2 | 0.31, 2.96, 0.47 | 2.2 |
| Fish lip | 348.0, 763.0 | 362.2, 763.8 | 337.8, 544.0 | 0.92, 2.24, 0.48 | 2.0 |
| Tail | 429.7, 736.7 | 399.8, 747.0 | 369.5, 529.2 | 0.99, 2.42, -0.39 | 0.9 |

## Independent historical check

The Rol camera was outside the calibration. Placing the uncorrected local frame at the current southwest lamp centre and deck height projects the bronze underside near y = 2597–2609 on the full plate, roughly 55–70 px below the photographed edge. The fitted finial reaches y ≈ 1329 against about 1180 in the photograph. A uniform vertical offset cannot reconcile both. Retain the matched plate camera and keep those discrepancies visible while checking footprint, height and orientation separately.

A two-view depth sweep recovered disconnected patches on textured edges. It did not recover a complete sculpted surface. A second southwest oblique with clear feet, shaft and full square cap would help identify the missing poses. A surveyed cap width would separate model scale from camera distance.

### Scale check from the two bridge cameras

Project all four lower corners at the southwest lamp location using the deck height, camera shift and orientation from each matched photograph. In Rol the current 1.683 m square spans 521 px. The photographed edge near y = 2560 runs approximately from x = 6818 to 7300. The width ratio suggests a **1.56 m** side. In [A73764X](../public/photos/full/A73764X.jpg) the projected width is 44.8 px and the apparent base near y = 930 spans roughly 35 ± 5 px, giving 1.31 ± 0.19 m before camera uncertainty. Haze and the overlapping dark roof make the latter a weak measurement. In C a width of about 187 px at 830 px image height gives about 1.55 m in the fitted camera. C helped calibrate the frame, so that agreement is partly circular. Use 1.56 m as a trial value only.

## Additional views and reproducibility

| ID | Wikimedia Commons photograph | Original | Comparison image | Use |
| --- | --- | --- | --- | --- |
| D | [Делфина, 2013](https://commons.wikimedia.org/wiki/File:Le_pont_Alexandre_III,_Alexander_III_bridge_Paris_5.JPG), CC BY-SA 4.0 | 3240 × 4320 | 622 × 830 | Validation. The contour was inspected during iteration. |
| F | [108thbow, 2011](https://commons.wikimedia.org/wiki/File:Statue_Pont_Alexandre_III.jpg), CC BY-SA 3.0 | 2592 × 3872 | 556 × 830 | Withheld from pose fitting. The Grand Palais and the gesture pair agree with the southwest view. |
| E | [bynyalcin, 2013](https://commons.wikimedia.org/wiki/File:Street_lights_on_Pont_Alexandre-III_\(19\).jpg), CC BY 3.0 | 1936 × 2592 | 620 × 830 | Exploratory upstream angle. The exact corner is uncertain and the base is partly clipped. |

The three photographs are linked at source. To repeat the comparison, orient each original according to EXIF, then resize the **entire** image to the listed comparison dimensions. Pixel coordinates start in the upper left with y down. Identify visible centres of the heads, shoulders, wrists or hands, knees and ankles. Use the same labelled physical cross sections in each mesh. The landmarks are manual estimates, especially at an occlusion. A changed limb assignment can produce a large error without moving the visible contour.

For each additional camera, use the base corners, lamp centres and shaft collars for pose estimation. Omit obscured controls. Keep these cameras fixed across versions. The pose measurements were excluded from camera fitting. The projection matrices include the common trial alignment between the physical mesh and the A–C study frame. It maps the trial underside at 2.29 m to 2.034 m and compresses the vertical distances from it by a factor of 1.075, estimated from the bronze underside and finial in Rol. Horizontal coordinates are unchanged. The calibration therefore depends on Rol even when the new photograph has been withheld.

Average the actual ring vertices of each labelled cross section **before** perspective division. In deck-local metres, multiply the column vector `[x, y, z, 1]` by the listed 3 × 4 matrix. Divide its first and second outputs by the third to obtain the pixel point. The matrix already includes the alignment. No further transformation or cropping is needed. Measure Euclidean distance from the picked point. The modern tolerance is 12 pixels at 830 pixels high. A useful separate diagnostic subtracts the median x and y displacements from every error vector before computing their median length. This reduces sensitivity to the assumed vertical registration without concealing errors in the absolute comparison.

F tests a related viewing direction. It cannot validate the opposite side. E shows a different side and remains much less certain. A good landmark result does not establish finger shape, facial anatomy, the depth of the drapery, physical contact, historical colour or complete agreement around the object.
