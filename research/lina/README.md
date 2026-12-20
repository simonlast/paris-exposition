# Measuring LINA MOUTON in A47154

Run the standard detail capture first. From the repository root, run the scripts with Python, Pillow, NumPy and SciPy.

```sh
export COMPARE_DIR=.test/fascia
npm run compare -- --details
python3 research/lina/test_strokes.py "$COMPARE_DIR"/A47154-lina-mouton.jpg
python3 research/lina/strokes.py --check "$COMPARE_DIR"/A47154-lina-mouton.jpg
```

The reference is the full 2560 × 1900 scan in public/photos/full/A47154.jpg. The crop from tools/crops.mjs spans (923,434) to (1141,540) on a 1180 × 876 grid. Each of the paired 900 × 438 views maps to the same rectangle. Use the right pane as rendered, with no added shift or scale fit. The left pane verifies the registration of the capture. All results below are in native scan pixels.

At zero-based rows 1034, 1037 and 1040 measure I, the three strokes of N, both legs of A, and both sides of the first O and U. At row 1071 leave out N where the diagonal meets the stem. These 37 observations share edges. They are repeat measurements of ten features. A Gaussian of σ 0.9 horizontally and 1.15 vertically suppresses scan grain. Interpolate the crossings at half contrast between the 5th and 95th grey percentiles of each row from column 2093 to 2385. Coordinates refer to pixel centres at x + 0.5, y + 0.5. Subtract the scan value from the render value. Positive errors indicate a stroke farther right or wider.

| Trial | Centre RMS | Width RMS | Max centre | Max width | Grey p5–95 |
|---|---:|---:|---:|---:|---:|
| Scan | — | — | — | — | 60–157 |
| Sign 1 | 3.99 | 1.34 | 5.83 | 2.76 | 34–179 |
| Sign 2 | 1.34 | 1.04 | 2.81 | 2.33 | 34–179 |
| Sign 3 | 1.39 | 0.95 | 2.92 | 2.67 | 49–136 |
| Sign 4 | 0.52 | 0.44 | 1.25 | 1.19 | 55–156 |

The optional regression limits are 2 px centre RMS, 1.5 px width RMS, 4 px maximum centre and 3 px maximum width. These limits distinguish improvements from the first trial. They do not certify exact agreement. The median stem width is about 6.7 px. The source pane check reproduces scan centres and widths to within 0.03 px RMS at 45%, 50% and 55% contrast. A deliberate 8 px shift on the panel produces the expected 4.20 px native error. In Sign 3 the 45–55% sweep gives 1.38–1.41 px centre RMS and 0.95–0.96 px width RMS.

Sign 3 retains a thin left leg of A (−2.51 px). The right sides of O and U sit +2.78 and +2.74 px too far right. The median I moves from +5.26 px and +2.64 px excess width in Sign 1 to +0.53 and +0.16 px respectively. The fourth trial widens the left leg and tightens the first O and U. The 45–55% sweep then gives 0.52–0.53 px centre RMS and 0.42–0.48 px width RMS. These are fitting residuals from the same plate. The photograph cannot resolve hidden edges of L, precise metal finish, letter thickness or colour. Light from the canopy, foreshortening, side faces, scan blur and the photographic response can all alter apparent stroke widths. Keep the separate physical letter and reveal checks. Do not use the grey values as albedo or exposure targets.

## A47154 reveal

In the original 2560 × 1900 scan at name height the two sharp vertical breaks left of the sign are near columns 1964 and 2037. The far side of the dark reveal on the right reads near 2435 in the middle and lower rows. The two shop ends use a common cast as a working hypothesis. With the existing camera, the scaled jamb projected those marks to 1963, 2046 and 2423. With the unscaled 0.58 m pitch they project to 1960, 2036 and 2435. Other edges remain unresolved. In particular a high-contrast line at 2061–2064 in the scan still sits left of the nearest stone edge projected at about 2073.

The source foot of the L occupies roughly x137–174 in the enlarged name panel, while the upright is hidden. At row 264 the simulated foot spans x163–177 on S3, x150–177 on S6, and x145–177 on S7. In S6 the perpendicular side wall penetrated the molding. Shortening it and using the same backing setback as at DELZA lets the narrow metal upright cover the L stem alone. Three nearby eye positions see the full letter. No glyph was removed or shifted to restore that occlusion.

The sampled front seam check covers both sides between 1.443 and 1.616 m from the shop axis. Two narrow openings formerly looked into the room behind the ceramic panel edges and below the lower rail. Extending the supports to the lining and deck closes those rays without new triangles. Exact metal thicknesses and recesses are estimates.

## Physical fit and lighting

The initial 43 mm drop followed eight projected top and bottom marks in the 900 × 438 panel. For I, M, T and the last N the source row pairs were 99–275, 114–287, 128–297 and 136–301. They came from columns 180–210, 365–445, 575–635 and 700–760 after smoothing with σ 1.6 and thresholding at 133. The RMS vertical error dropped from 12.64 to 3.14 panel pixels before fitting the letters horizontally. The 11 mm extrusions now contact the supporting surface. A has a triangular opening in a continuous extrusion. The two rows of ceramics have separately measured repeats. The field positions and tone are hypotheses from one image. The scan does not identify the composition of the glazing.

In S9 the horizontal centre and width errors are 0.54 and 0.39 native px RMS, maxima 1.22 and 1.07. Median sampled greys are 58–156. At 512 px, the corrected outline score advanced from 28.6 to 60.8. The median magnitude among confident local offsets went from 14.5 to 2.53 panel px. Accepted locations changed from 16/27 to 18/27. In the full frame the corrected outline score rose less than one point. The surrounding architecture and fabric remain open.

Run `npm run fascia` when changing the lettering, backing, tiles or jambs. The tool traces 64 cosine-weighted rays per texel over the support, counting only blockers within 28 cm. The 1024 × 214 linear map stores ambient visibility for the bronze backing alone. The inscription remains a separate mesh with live illumination. The near field fades into district lighting and the strength allows for scattered light. The map assumes a planar support and static occluders. The cached signature includes the occluding vertices. `npm run check` verifies that signature, the decoded length, the letter support and visibility from two angles. A new front-facing pose opens from `npm run snapshots -- linaWalk` after building. `lina` opens the registered pair.
