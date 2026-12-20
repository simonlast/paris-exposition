# Southwest return · shadow and shelf checks

From the project root, use the project environment with Python 3.11+, NumPy, SciPy and Pillow.

```sh
npm run compare -- --west
python research/bridge-survey/portal/stripes.py .test/comparisons/mouth.jpg
python research/bridge-survey/portal/judge.py .test/comparisons/751-stone.png
```

[The shadow check](stripes.py) accepts one or more file paths. It reports every input and exits nonzero for any invalid or failing frame. Use an unscaled 1440 × 900 **mouth** frame from the walk lighting at the comparison pose. The dimensions and contrast checks reject blank and several unrelated captures. They cannot establish the correct camera by themselves.

## Repeated dark lines inside the vault

In the first walk trials the smooth right wall had a fine dark comb at grazing incidence. Changing the indirect fill made the defect easier to see. The local shadow texels predicted its spacing. The sun projects a 15.2 m wide field onto 1024 columns. Its horizontal image axis has absolute world X component 0.14173. A texel along the wall is therefore about 104.73 mm. An independent frequency sweep of the first two affected images found a peak within 0.3 mm of this period. The larger district map produced no comparable signal at its expected frequency. Increasing the normal offset for grazing light removed the comb.

The test intersects pixel centres with the return plane at Z 66.475 m. The walk camera is at (−33, −3.7, 63.45), yaw 91°, pitch 9°, vertical field 55°. Keep the 3,566 samples in columns 850–940 with −22.05 < X < −18 and −5.77 < Y < −4.88. This avoids the horizontal seam, foot and turned front. Subtract a 2.1 px Gaussian blur from encoded 8-bit luma. Fit sine and cosine only at the predicted light-space frequency. Report the standard deviation of this fitted signal and its fraction of the residual standard deviation. The limits of 0.40 luma and 0.30 fraction leave room for texture and compression variation while separating these captures. A change to camera, solar direction or shadow extent needs a fresh calibration. The check detects this specific spatial artifact. It does not grade the overall brightness or temporal stability.

| Trial | Stripe RMS | Fraction | Fan contrast relative to Rol | Light RMS |
| --- | ---: | ---: | ---: | ---: |
| W8 | 1.677 | 0.804 | 1.60 | 0.060 |
| L1 | 2.048 | 0.789 | 1.53 | 0.064 |
| L3 | 0.074 | 0.066 | 1.49 | 0.056 |
| L6 | 0.034 | 0.030 | 1.22 | 0.032 |
| L8 | 0.034 | 0.030 | 1.22 | 0.022 |

## Southwest shelf

The high sidewall at Z 58.16 is seen nearly edge-on in [Léon](../leon/README.md). An approximately 4.4 m transverse strip at walking height projects across only ten pixels at x1714–1723. In [Rol](../rol/README.md) the stone return and sign hide the same surface. The transverse steel X, sloping pipe and couplings seen between the preceding columns do not establish their continuation over this wall. The existing district shadow volume already reduces the indirect multiplier from 0.605 to 0.267 across the recess at Y −1.72. There is no separate darkening pass here.

A more reliable contact is low behind the last steel shoe. Downward rays in the prior assembly at transverse u −20.05 and stations b 53.95, 54.50 and 55 reached open water. In the [modern IGN survey frame](../axes/README.md), four returns at u −20.178 to −19.911 and b 53.933–54.499 lie at Y −5.88 to −5.85. Two more at (u, b) = (−20.014, 54.813) and (−20.165, 55.251) lie at −5.63 and −5.57 m. The samples span flight strips 39–41. A deeper return at (−20.410, 54.492) reaches −7.11 m. The narrow model stops short of that position. The slope connecting the two levels, hidden width, submerged depth and continuity back to 1925 remain estimates.

The shelf adds 28 triangles to the existing masonry draw. Its initial texture projected nearly edge-on across the slope. The UV area determinant measured on the built triangles changed from −0.570 on the two flats to +0.00147 on the ramp. A common XZ chart gives +0.99931 on all three faces. Inspect the junction at x573–720, y814–899 of the **oblique** frame and the more distant return in **west**. L6 removes the visible stretching without changing the shelf outline. The shelf lies behind the stone in Rol. The measured improvement in Rol’s intrados and fan comes from separate work on the vault.

## Independent review

Round one preferred L3 at 3.50 technical and 3.25 aesthetic on the four-point scale. Round two preferred L6 at 3.55 and 3.35. These ratings apply to the integrated southwest passage. In L6 all seventeen intrados controls register with 4.2 px RMS. Of the 34 fan probes, 33 register with 4.7 px RMS. The foot is still bright at 0.97 of the lit face against 0.90. The centre and inner right are 0.15 and 0.18 against 0.14 and 0.21 in Rol. The line along the inner wall at about Y −4.82 is strong in the reverse view and the illuminated floor has a conspicuously crisp edge. Check these in motion before further changes to the local bias.

Round three preferred L8 at 3.60 technical and 3.40 aesthetic. Against L6, the shelf keeps its contacts and continuous top texture. Both pass the stripe test. The line below the right wall is less severe, the foot moves from 0.97 to 0.92 of lit stone, and the right recess from 0.18 to 0.19. The centre moves slightly farther from the source at 0.16. The brighter support collar is easier to distinguish. The visible end of the support still has a stark, rectangular outline. The lower reveal moves from 0.93 to 0.91 against 0.95 and the horizontal bed at the foot has only 0.83 of the measured contrast. The intrados and fan positions are unchanged. Retain L8 and the existing grazing offset. The two plate crops and enlarged stills do not establish stability in motion.

Subsequent checks on the illuminated plinth caught an additional pattern on a surface less oblique to the sun. The [filter footprint adjustment](lighting.md) supersedes the angular offset from L8. Keep both tests for future changes.
