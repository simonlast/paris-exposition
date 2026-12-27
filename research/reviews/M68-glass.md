# M68 · Pomone glass at the east jamb

The [M67 review](M67-wall.md#detail-views) found a dark gap between the spray on the entrance glass and the wall. In [A47152S](../../public/photos/full/A47152S.jpg) inspect x1380–1540, y925–1190. [A47153S](../photographs/full/A47153S.jpg) shows the same stepped edge and inclined highlights. Both October exposures informed the drawing. They share nearly the same viewpoint and provide little independent evidence for depth.

## Drawing the return

On the [534 × 435 cm chart](../pomone-transom.md#two-plate-shape-checks), measure right and down from the upper left. The long diagonal stops on the rising rail near (515,265). A second branch runs from (493,280) toward the jamb at (534,306). Below it a shallow line from (480,318) to (534,307.5) and a stepped edge near (510.5,312)–(520,359) separate small groups of flutes. The previous crossed diagonals ran through these groups. The [new leading and glass](../../src/places/pomone/pomoneLights.ts) follow the fork and the visible ends of the ridges. The lighting, materials, frame and lettering stay fixed.

The first reconstruction crowded the lower row and made its two triangular highlights too large. On each scan, sample a 12 cm square around each point at 0.1 cm intervals. Use the area connected to the centre through horizontal and vertical neighbours above the midpoint between local grey percentiles 20 and 99. This interpolation estimates the extent of a bright patch. The glass footprint depends on the assumed bevel and on how much of it catches light.

| Centre in cm | A47152S, cm² | A47153S, cm² | Both scans, 40–60% thresholds |
| --- | ---: | ---: | ---: |
| (506,331) | 22.5 | 23.4 | 18.8–27.9 |
| (512,353) | 24.6 | 25.3 | 20.4–30.5 |

Trial B reduced the radii of the two 42.2 cm² shapes to 74% and 77%, giving 23.1 and 25.0 cm², and narrowed the fine lower cuts by 18%. Trial C retained that spacing, added the pale inset under the fork and restored fourteen short ridge ends and a small triangular accent near (488,239) in the open field above it. The [pane generator](../../tools/pomone.py) keeps 120 panes. Of these, 109 retain identical outlines. The hall gained 292 triangles, reaching 44,029 in this study, with no additional draw.

## Local agreement

The [measurement script](../pomone-glass.py) uses the same four fixed corners for each image as [the full transom study](../pomone-score.py). It rectifies the common upper 400 cm at 1 px/cm before filtering. Subtract the image blurred at 3σ from the one blurred at σ and report signed Pearson correlation in each fixed window. The rows give results against A47152S / A47153S, without fitting shifts to the render. The lower cup lies within the jamb. The control sits to its left outside the altered artwork.

| Region, σ in cm | M67 | B | C |
| --- | ---: | ---: | ---: |
| Jamb, 1.1 | .216 / .204 | .650 / .650 | .692 / .691 |
| Jamb, 2.5 | .303 / .296 | .760 / .760 | .793 / .793 |
| Lower cup, 2.5 | .332 / .337 | .771 / .783 | .771 / .783 |
| Upper hook, 1.1 | −.200 / −.154 | −.202 / −.155 | .020 / .054 |
| Upper hook, 2.5 | −.024 / −.023 | −.049 / −.035 | .125 / .152 |
| Upper hook, 4 | .180 / .160 | .207 / .191 | .350 / .380 |
| Left control, 2.5 | .556 / .561 | .556 / .561 | .556 / .561 |

C recovers the broad sweep above the fork. Its fine hook remains weak even though the two scans agree at .945 there at σ 1.1. Some ridges are still bright and evenly spaced. Three oblique tips show near the last E, but their continuation behind the frame and all the bevel depths are estimates. The chart comparison also removes a roughly 8 px horizontal and 10 px vertical mismatch near the jamb in the native frame. This study does not establish the extent of the garden wall decoration.

The separate whole-transom check at σ 1.4, 3.2 and 7 cm rose from .271/.420/.543 to .288/.442/.569. The earlier excess contrast on the spray and shoulder outside this edit persists. The [assembly test](../../tests/pomoneGlazing.test.mjs) casts rays from the archive camera to six points on the leading, ten exposed glass details and one opening below the teeth.

## Reproduction

Use Python with NumPy, Pillow and SciPy. Running the script without images checks the two original scans. Pass any number of lossless 1280 × 950 transom images in order. The [raw crop](../../tools/crops.mjs) starts at (900,690) in the native frame and uses 2× sampling. For a baseline repeat the capture on M67 (`9ce1feb`) in a separate directory. B was an intermediate study.

```sh
node --test tests/pomoneGlazing.test.mjs
COMPARE_IDS=A47152S npm run compare -- --raw
python3 research/pomone-glass.py .test/comparisons/A47152S-transom.png
python3 research/pomone-score.py --layers .test/comparisons/A47152S-transom.png
```

## Independent review of the stair windows and cases

I preferred the F8 window trial (3.15/4 technical, 3.0/4 visual). The dark nested folds read more clearly than the original bright needles. F5 and F6 looked harsh in sunlight. In F8 the new dark jambs close the pale strips at the posts. The upper tiers are still quieter than the lower one at a grazing angle. The length of the short central uprights remains uncertain.

For this check crop the west and east windows at (520,960), 95 × 190 px, and (1620,910), 112 × 210 px in A47152S. Add (−9,+6) and (−7,+4) for A47153S, or subtract (380,505) for the raw walls render. Subtract greyscale blurred at σ 4 px from σ 0.85 px within each crop. The resulting standard deviations west/east were 5.0/4.0 and 7.7/6.3 on the plates, 6.2/5.0 in F7 and 5.2/4.1 in both F8 and F9. **Similar contrast masks poor registration.** At zero shift F8's correlations against the two scans were −.027/+.033 west and −.082/−.101 east. F9 fell to −.248/−.249 west. Counting from the left in F8, peaks two through four line up with the first three clear peaks on the west. Check the entire bay before moving individual bars.

Cases2 (3.3/4 technical, 3.05/4 visual) replaces the small fans with overlapping pointed folds. The east silhouette supports two heights. The back row's exact depth and the less legible west profile remain estimates. Relative to mean grey on the adjacent wall (1655,1248)–(1765,1274), the centre front fold (1689,1313)–(1711,1344) measured .80 against .85/.87 in the photographs. The case body (1686,1380)–(1723,1431) was pale at .82 against .72/.67. The first trial was closer there at .74. These readings describe separate design trials before assembly.
