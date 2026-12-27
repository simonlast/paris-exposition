# M65 · Pomone above the cornice and at the entrance stair

[Photo evidence and attribution](../atlas/pomone.md#outer-wall-decoration) · [M64 surface drawing](../pomone-walls.md) · [Open findings](../../docs/feedback.md)

## Camera controls

The two June exposures of the garden are nearly coincident. An affine correction over fourteen 240 px patches leaves 0.32 px RMS and 0.52 px maximum displacement. A tree patch left out of the fit shifts by (+13.36, −9.57) px against (+13.46, −9.75) predicted. Count these as one viewpoint. Use both to distinguish decoration from grain. The two October front exposures also share a sight line. Both groups informed the fit, so measurements here describe reconstruction error on known views.

### What failed

1. The first trial repeated the gold field above the high windows. Its regular octagon still gave the chamfers far too much width. We measured the lip, window opening and upper cap in both views without moving either camera. Each visible corner contributes once.
2. Four long faces and four short ones gave a much better fit. The forward face of the coping lies 5.30 m from the hall centre. The principal faces span 5.90 m and the chamfers 3.32 m. The surround sits 12 cm inside the lip. The window head is at 11.53 m, eave 12.20 m and cap 12.84 m. The cap uses a slightly smaller copy of the same footprint. The earlier apparent blackening of the upper storey came from sampling the old sky field inside the old wall. Rebaking it restored the light.
3. The second storey above the projecting salons still continued the full 8.4 m width below. The end returns in both June exposures place the coping edges roughly 1.33 m inward on each side. Seven corner errors dropped from 88.9 to 6.33 px RMS. The unobserved flank repeats that geometry. The shallow end returns meet the main body along the wall. A separate check found 20 coplanar patches where the trims overlapped. Matching their endpoints cleared all 20.

| Upper hall controls | Count | M64 radial RMS in px | M65 radial RMS in px |
| --- | ---: | ---: | ---: |
| October front | 14 | 76.78 | 13.31 |
| June garden | 10 | 81.11 | 27.78 |
| Both | 24 | 78.61 | 20.62 |

Combined vertical RMS went from 33.62 to 5.67 px. The worst remaining horizontal error is at the left edge of the June eave, about 58 px. A rib may be mistaken for the corner. Avoid tuning the cameras to remove it.

## Painted surface, glass and beads

The fan centres near (1080,425) and (1321,407) in A47152S imply a 2.425 m horizontal period on the revised façade. The June side marks near (318,372) and (522,336) suggest 2.66 m. The initial 2.35 m estimate depended on the old plane. The upper fields use the same traced marks at separate scales. The corner fan follows A45588S. The nearby stepped slash still starts about 20 px left and below the photographed mark. Other corners and concealed surfaces remain inferred.

Dark material gave the wrong sign to the short marks in all three readable views. The positive tail of a band of detail in the front header was +7.03 levels in A47152S, with a negative tail of −4.26. The first dark marking produced +4.24 and −7.80. A paler, less metallic treatment restored the direction of the contrast. The June return shows the same effect. Grain affects this measurement. The shading describes how the ornament reads in the light. It cannot establish whether the maker used paint, leaf or another technique.

A45588S shows 29–30 round elements over each 2.94 m side course. On a lower strip the pitch is 8.36 px, versus 8.28 px in the other exposure. The long upper course also appears under the main parapet. All 19 strips have modeled thickness. Their 1,073 individual round marks use filtered surface normals and colour. Their exact depth is unknown. The initial contrast was too strong. It was reduced most on the long exposed upper runs, retaining average brightness in the distance.

Both October exposures show a 27, 27 and 28 px period in the three upper window lights. The broad openings get sixteen paired chevrons across 4.436 m, confined to the upper 18 cm and filtered under the glass reflection. The remaining height and short corner panes have no reliable repeat. The spacing is more certain than the exact chevron shapes. The main panes still look flat, especially from the garden.

## Entrance stair

The bottom flares, the middle runs almost parallel and the top tapers. Check each of the nine risers separately. Closing the sides of the inlays exposed a second problem. The former upper tread and landing overlapped by 132 mm. A later side inspection found another 13.5 mm at each top pier. Both joins now meet.

The stair test samples a strip 6–14 pixels below the photographed nosing, measures the central seven repeats and evaluates the last 90 pixels at each end separately. A five-pixel translation of the control produced about 40 mm of phase error. Removing both ends left the middle score essentially unchanged. Keep all three measurements.

| Front plate | Central correlation before | After | Left end after | Right end after |
| --- | ---: | ---: | ---: | ---: |
| A47152S | .586 | .718 | .219 | .457 |
| A47153S | .550 | .692 | .262 | .382 |

Mean phase errors are 4.9 and 4.4 mm. The projected period in both photographs averages 809 mm against 800 mm modeled. The apparent spacing changes with height and the upper left plinth still disagrees. Recheck the geometry and projection before varying individual intervals.

## Reproduce

From the repository root, with Node and the Python environment containing Pillow, SciPy and NumPy, run the following.

```sh
.venv/bin/python research/pomone-twins.py
.venv/bin/python research/pomone-roof.py
COMPARE_IDS=A47152S,A45587S COMPARE_DIR=.test/pomone node tools/compare.mjs --raw
.venv/bin/python research/pomone-stairs.py -v .test/pomone/A47152S-stairs.png
node --test tests/pomone*.test.mjs
npm run test:court-motion
npm run test:canopy
npm run test:tree-stability
```

## Integrated review

The fixed front alignment score moves from 89.94 to 90.66 and the garden from 88.98 to 90.15. The other eight scores agree to two decimal places. These are alignment checks. The following visual scores are separate four-point component reviews.

| Check | Technical | Aesthetic | Main reservation |
| --- | ---: | ---: | --- |
| Upper room returns | 3.50 | 3.15 | Left eave and pane brightness in June |
| Upper octagon | 3.25–3.35 | 3.00–3.10 | Extreme left corner and stepped slash |
| Wall pattern | 3.20 | 3.00 | Lower garden panels read too regularly |
| Trim and window markings | 3.15 | 2.95 | Softness and depth of the upper glazing |
| Stair | 3.30 | 3.05 | Fit of the left side and upper landing |
| Upper panes below the marking | 2.70 | 2.65 | Uniform response and relative brightness of principal and diagonal panes |

These are component checks of the integrated candidate before final contact cleanup and a modest reduction in window-mark contrast. Geometry review traced three unobstructed samples per bead and retested the corrected strip ends. No whole scene is accepted. Resolve the differing response of broad and short windows before regrading.

### Garden movement

Rebaking the new geometry pushed the low branch check to 16.026% changed samples over 1 cm, against a 16% ceiling. Four fixed crown placements tested a small change in horizontal scale and orientation at the same trunk. Independent depth adjustment yielded 9.96% open sky within the crown but failed the bark movement limit. The selected version retains the original depth rule and uses width .80 and yaw 3.95 radians. It measures 9.25% open sky versus 6.53% in M64 and 14.62% in the photograph. The upper right is too sparse even though the middle remains dense.

The final low branch and bark results are 15.925% and 15.628%. The 48 fixed-view sweeps passed. The tree never switches placement or changes density during approach. Perspective and leaf movement remain active. The assembled geometry upload is 61,907,196 bytes compared with 61,915,884 in M64.

## Local release checks

The 21 local stages passed, including 419 unit tests, 13 snapshot links, gallery motion, both controls, the archive and tour. The three garden walks at 1925 × 1246 held 59.81–59.83 completed fps, with zero missed frames and GPU p95 no higher than 13.86 ms. All nine routes held 59.18–59.83 fps with no missed frames in this series. The avenue and crossing still exceeded the GPU p95 ceiling of 16.67 ms at 24.55 and 28.64 ms.

At 1440 × 900 DELZA and Seine passed the whole-frame checks at 59.65 and 59.73 fps, GPU p95 14.73 and 14.44 ms. DELZA p95 triangles were 3,695,194. The separate split run failed city startup at 143.6 ms against 100. Seine missed CPU submission p95 and the summed pass median reached 18.78 ms against 16.7. Retain those failures alongside the completed-frame measurements.
