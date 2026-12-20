# Southwest glass and bronze, independent still-frame review

**Select C7 for motion and depth checks.** It restores the narrow dark trace inside the paired uprights in Rol and reveals cage depth at walking distance. Among the earlier versions C5 comes closest. C7 overstates the far ribs at some angles.

Marks apply to the lamp assembly including the unchanged lower bronze. The scale is 0 absent or contradictory, 1 coarse, 2 partial, 3 close, 4 indistinguishable at the available resolution. Technical marks judge framing, lens pattern, transmission and multi-view consistency. Aesthetic marks judge lighting, material, edge quality and credibility at walking distance. Each is an independent visual judgment. Differences under a quarter point indicate a preference between near peers.

| Round · trial | Technical /4 | Aesthetic /4 | Decisive check or failure |
| --- | ---: | ---: | --- |
| 1 · Opal | 2.60 | 2.35 | Lighter bronze reveals faces. Shops read almost undistorted through the broad glass. The lower basket appears closed. |
| 2 · Prism | 2.85 | 2.65 | Radial glints return and pane brightness is close. The embossed centre is small and the supporting metal still blocks the patch of sky below the rim. |
| 3 · C1 | 3.00 | 2.70 | Open basket and folded cap register well. The skirt and plain corner turn grey. A square highlight and sharply legible far windows dominate the diagonal. |
| 3 · C4 | 3.20 | 2.95 | Better boss diameter, ray lengths and cap silhouette. The fluted bowls are light and even. Thin horizontal lines cross the radial pattern in the near frontal view. |
| 3 · C5 | 3.25 | 3.00 | Better balance in the backlit cluster and clear corners. The partly open rim and large pressed boss remain readable. The horizontal lines persist. |
| 4 · C7 | 3.35 | 3.10 | Best rear-bar contrast in the archive and open cage from the walk. Hard chevrons form in frontal glass and the dots on some oblique ribs need a motion check. |

## What the photographs establish

Coordinates start at the upper left of each original. [Rol 751](../../public/photos/full/751.jpg), x6894–7119 y1330–1510, shows the narrow light between two metal uprights, a strong dark trace inside it, a bright skirt and light below the ring. The ordinary standard at x6136–6290 y2064–2095 repeats the bright vertical strip. [Rol 753](../../public/photos/full/753.jpg), x5725–5850 y1710–1880, independently supports the flared lower glass and open cage. Neither resolves the exact ribs or glass tint.

Use the [registered modern photographs](../ronde.md) to inspect the same southwest casting. In [Jebulon B](https://commons.wikimedia.org/wiki/File:Lampadaire_ronde_des_Amours_Gauqui%C3%A9_Pont_Alexandre_III_Paris.jpg) crop (831,418) size 705 × 839. The boss is about 47 px across on a broad pane 195–200 px wide. Around crop centre (305.6,443.9) sample an ellipse x = cx + 95r cos θ, y = cy + 90r (sin θ − 0.10 cos θ). Average grey at 30 equally spaced radii 0.42–0.66, at quarter-degree increments. Subtract a wrapped Gaussian smooth with σ = 3°. Count peaks separated by at least 4°. Vary each centre coordinate by −1, 0 or +1 px, shear over −0.15, −0.10, −0.05 and prominence over 4, 6, 8 grey levels. Of 81 trials, 49 counted 48 peaks and 78 counted between 47 and 49. The eight groups of varying length and roughly 48 ridges are a defensible modern estimate. They do not establish the exact 1925 pressing.

The same image at (1250,1038) size 760 × 720 and [Grandmont A](https://commons.wikimedia.org/wiki/File:0_Lampadaire_du_Pont_Alexandre_III_-_Ronde_des_amours.JPG) at (845,330) size 660 × 776 show bright scalloped side bowls, smaller flutes below the belt, hinges and visible rear bars through the main skirt. The side ribs curl into the lower corners. A [close comparative view](https://commons.wikimedia.org/wiki/File:Pont_Alexandre_III,_Paris_April_2011.jpg) at (1445,173) size 1150 × 1100 resolves a second row of scale-like relief on the smaller lights. Transfer of this precise motif to the southwest in 1925 remains unverified.

## Reproduce the comparisons

Run `npm run compare -- --west` and inspect `751-candelabrum.jpg`. In the 1844 × 1611 pair, use the following half-open rectangles (x, y, width, height) in pixels. Read the median of each 8-bit greyscale crop using Pillow's L conversion. The small manual offsets keep the probes in corresponding panes despite the registration error.

| Sample | Photo crop | Model crop | 751 | Opal | Prism | C1 | C4 | C5 | C7 |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Sky | 285,195,53,30 | 1197,195,53,30 | 211 | 203 | 203 | 203 | 203 | 203 | 203 |
| Broad | 409,288,36,40 | 1324,266,32,42 | 176 | 190 | 175 | 153 | 175 | 170 | 175 |
| Narrow | 465,287,27,42 | 1377,267,19,41 | 193 | 185 | 178 | 145 | 172 | 173 | 175 |
| Skirt | 431,363,28,14 | 1348,348,18,12 | 159 | 163 | 157 | 124 | 155 | 156 | 170 |
| Small | 444,463,29,32 | 1373,443,30,29 | 153 | 170 | 161 | 137 | 165 | 156 | 157 |

These are display tones, sensitive to viewpoint, exposure and the bars behind the glass. The narrow strip's 10th–90th percentile interval is 113–216 in Rol, 161–180 in C5 and 98–183 in C7. The increased spread in C7 is a bigger improvement than the two-point change in median brightness.

### Fourth round, C7

The shader estimates a rear intersection on a circular cross-section after two refractions. It does not trace individual bronze pieces. Its line can read like a third physical upright against the sky. In an upward view the ray may meet the lid first, a limitation of the horizontal intersection. The lower bowl and the small upright tubes remain too smooth.

Inspect the following diagnostic poses at 1440 × 900, time 1.5 s. Tuple order is x, z, y, yaw°, pitch°. The high poses are for inspection only.

* With (−23.08, 58.28, 6.10, 174, 0) inspect C7’s high-contrast chevrons on either side of the boss and the horizontal marks near x750–850 y480–535. A rear surface contributing to screen-space contact through the transparent foreground is one possible cause. Confirm with an isolated contact toggle before changing the glass.
* With (−24.2, 57.55, 6.10, 126, 0) check intermittent dots in the left fan, visible windows and the square glint on the smooth return. With (−24.4, 56.6, 3.6, 156, 34) look for daylight inside the lower cage and occlusion between globes.
* With (−23.7, 57.1, 2.8, 126, 3) inspect diagonal texture streaks across the temple, cap and flank, the abrupt shoulder seam and simplified eyes. These remain visible across the trials. The tonal change does little to correct the pose and hand silhouettes. At (−16.7, 49, 1.72, −20, 22) check the nearest ordinary lamp against the sky and the smaller repeats toward the crossing.

The comparison covers still images. It cannot establish moving stability, transparency ordering during a turn or frame cost. The lamp-section checks in [the ironwork notes](../ironwork.md) and independent motion and frame tests remain separate.

## Integration review

The cap trial exposed an 8.4 mm metal projection where the uprights run into the drip. The bars now terminate inside the lip. Segment probes at both outer limits of a narrow pane verify the actual radius of the metal at that height. Rays across the open basket must meet its eight inclined stays, the seat and the rim and miss the gaps between them. See [the casting tests](../../tests/candelabrum.test.mjs).

The faint lines across the lower-right rays disappeared in both the no-contact diagnostic and the variant with the glass writing depth. The latter retained the depth response of the socket and bronze. Keep that version. Straight transmission remains an estimate. Metal further back in a globe now loses contrast through a pressed facet and disappears when the ray meets a cap before the rear wall. The body profile, ribs and center boss use local dimensions. The shader estimates the second refraction and the rear wall by a circular section. It does not trace every building or cage member through the glass.

In the first assembled study an independent reviewer judged technical accuracy 3.2/4 and appearance 2.8/4 at 1260 × 810. The broad side fan, opening and rear trace read well. Some highlights are still too square, the projecting leaves and clips are angular and the distant facades are simplified. The final bookmark pitches up 1.25 degrees to clear the finial from the navigation. The unchanged optical test keeps the original level camera.

At 1440 × 900 the final frontal sunburst yaw and pitch residuals exceed four levels in 0.64% and 0.31% of the 4×4 tiles. The farther pane under the finial is harder at 4.94% and 2.53%. All 40 patch and axis combinations across the guard and lamp tests return to the same pixels at the starting pose. Use `npm run test:rail` to reproduce these. One test mistakenly labelled roofs and the finial as a lens. The corrected test retains that patch as a control and adds the actual pane at (657,418), size 120 × 88. It checks minimum detail and motion as well as the upper limit on temporal change.
