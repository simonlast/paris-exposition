# Pomone · shape and hierarchy

The material and sun are fixed at M40 settings. The working scene combines H3's individually traced returns, C12's blade groups and the B7 inscription. The final combined trial is called all3 in the notes below. The critics saw the October plate and four controlled views. Only the registered view matches the photograph. The three trials improve local details and do not amount to three passes of the complete scene.

1. Extending every hollow group to the centre gave the same pointed fan over and over. Against M40, detail agreement decreased by .034 on the scales, .044 on the upper cup and .031 on the twins. Reject.
2. Fitted the two flanks separately. At the right arch the teeth point towards the stem of an open C. Below it a smaller cup turns the other way. Several broad runs terminate at lead. Retain clipped partials. A single normal around each channel made the main arch look tubular. The first lettering study also let adjacent letters touch.
3. Split face, side and end normals, closed the rim and restored five tight mitres. Deepened the paired name bands and inserted smaller crosspieces where repeated transitions are visible. Traced the interleaved blades above the lower name rather than copying a regular row. At constant material, central spray correlation rose .234→.350, lower field .095→.185 and paired cups .263→.366. The side shoulder is still weak at .093. Scores are correlations of local contrast, not percentages of completion.

The previous area sum counted relief over its backing twice. The assembled chart contains 18.425 m² of pane faces and 5.403 m² of superposed detail. At 2.5 mm sampling the union spans about 19.16 m². Check both layers, the bounding box and their physical seating. The hall uses eight original batches plus one shared metal batch. It holds the letter profiles and continuous leading. Its addition costs one draw per submitted pass. The old 50,000 triangle cap remains in force. Total is 49,896. The district upload rose by 169,071 bytes to 60,168,514 bytes.

The 1280 × 950 study crop stops short of the bottom of the grille. Use the complete paired entrance crop for the baseline of the lower inscription. Never score zero padding.

## Pomone transom, lettering and material

Use [Auguste Léon, 5 October 1925, A47152S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d0), CC0. [A47153S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d1) confirms the hierarchy from nearly the same position. It supplies little additional information on depth. Rectify A47152S at (940,741), (1503,709), (1498,1190), (940,1197) to a 534 × 435 cm chart from top left.

### Shape

The small rectangle spans approximately x168–365 y323–383, with its inner rule at y366. The AU BON MARCHE frame spans x17–516 y390–423. Retain the registered frames within 2–3 cm. The paired outlines of P and both taller Os read more clearly at the sides than across the dense spray. The P bowl descends almost to the foot. ATELIER D'ART is narrow and lighter. In the bottom band, the broad stems near x135, 216, 285 and 372 have about five regular variations at 5–6 cm intervals. A 3 cm vertical sampling strip about x216 has troughs near y393,399,404,409,414,419. The O has radial interruptions, but the exact count is unclear. A centred ring at x189 y407 changes its strongest signal between about 15 and 19 periods with centring.

Model the broader strokes as 5.9 cm channels and upper ones as 3.5 cm. Rounded outlines, recessed centres and crosspieces approximate the observed bands. Whether the marks were fittings, apertures or glints remains unresolved. Avoid lit bulbs or drilled holes. In the built B7 trial the two upper Os clear adjacent letters by at least 16 mm and the BON gaps exceed 50 mm. Each divider contacts the supporting ribbon at both ends. The stroke sections are closed, with positive volume, and each reaches its frame directly or through an intersecting stroke.

At the registered angle, the isolated lettering trial improves signed detail correlation across x17–515 y391–423 from .107 to .199, and brings relative detail contrast from 1.17 to .98. B increases from .255 to .393. O alone drops from .567 to .400 and the POMONE interior is too dark before adding the missing motifs behind it. These are local diagnostics on a fit exposure. The exact outline of every letter remains uncertain.

### Material

[Benjamin Couilleaux, 2025, p. 74](https://fliphtml5.com/ppfmd/fhda/75/) identifies the large façade window as a vitrail by Ruhlmann with Pierre Laurent. He describes the engraved glass chandelier separately. The [exhibition dossier, p. 20](https://www.hbdd.fr/files/visites/Expo%201925%2C%20quand%20l%27Art%20D%C3%A9co%20s%C3%A9duit%20le%20monde.pdf#page=20) associates engraved panes with their firm but does not resolve the backing behind this panel.

The photo shows pale clustered teeth at the scales, a dark angular heart subdivided by finer lines, and a bright patch at x328–383 y66–88. At y84, a vertical reflecting plane would direct the camera ray upward with vertical component .22–.23. The estimated upper window behind the grille also projects into that region. Its projected lower edge falls around y120, while the bright patch ends nearer y90. Neither the clipping nor the direct transmission through the hall is demonstrated. Glazing is supported, a clear sightline into the exhibits or a completely opaque backing remains unverified. Preserve modelled relief and varying reflection first.

## Pomone glass · A47152S · measured oblique cuts

I made the leaf sprays. I reviewed the assembled broad leading, fans and name strips separately. Scores below describe the transom only. The study retains the previous pane shading. It makes no claim to reproduce the original fabrication process.

### Evidence and changes

Use the 2560 × 1900 A47152S scan, upper-left pixel origin. Corners (940,741), (1503,709), (1498,1190), (940,1197) map onto a 534 × 435 cm rectangle. The cuts in `src/places/pomone/pomoneLights.ts` use half-centimetres. Rectification removes perspective but leaves parallax between the leading and raised details.

The plate shows opposed rows of pale, curved strokes with broad shoulders below the left-hand arc and long, tilted paired blades under the right-hand cup. The series below the middle diagonal advances in steps. Repeating a straight line of triangular prisms produced regular crossed marks. Each revised blade has a five-point outline seated in the backing, opposite winding for the two hands, and one high facet or a broken pair of ridges. The long runs interpolate the stagger. The turns use measured individual centres and estimated lengths. No continuous stem is evident. The exact facet slope, concealed edge and number of short strokes remain uncertain.

1. **C2** changed the exposed outline and central run. The central spray improved, but keeping both straight flanks left their tips misplaced.
2. **C7** traced the two flanks and lengthened the hanging row. Offsetting the right group a further 5 or 9 cm towards the centre lost the registered silhouette. C7 retained a bad lower-left gap.
3. **C12** replaced 32 cuts with 23 traced positions between x110–186, y225–295 cm. Two near-vertical highlights at x136 and 154 cm reach a distinct lower sweep. The longer, joined middle blade reduced the number of clipped double tips. This last change saved 51 triangles. The final assembly also shortened protruding tips, adjusted the top fans and used its own facet sequence.

### Checks

Run `node --test tests/pomoneGlazing.test.mjs` and `python3 research/pomone-score.py --against previous.png candidate.png`. Use untouched 1280 × 950 renders of the native (900,690,640,475) crop. A paired full grille comparison is also accepted. To repeat the local checks, add the indicated rectangles to the script's controls. These are fitting checks from the same scan. The median uses all nine offsets of ±1 cm, without choosing the best alignment.

| Chart bounds x,y,X,Y (cm) | Baseline P30 detail r | Final all3 r | Final offset median |
|---|---:|---:|---:|
| 42,80,73,112 | .070 | .453 | .396 |
| 422,304,466,350 | .109 | .220 | .217 |
| 85,295,114,325 | −.031 | .283 | .255 |
| 128,245,183,293 | −.082 | .474 | .436 |
| 192,211,241,249 | .234 | .350 | .303 |

The C7 assembly had r .006 in the fourth rectangle. C12 alone returned .482. Whole transom detail moved from .154 to .171 and the larger lower field from .095 to .185. The central heart and upper shoulder lost .004 and .003. The latter remains unresolved at .093.

The assembled front has nine batches and 49,896 triangles. The glazing mesh has 9,983 vertices. Its 2,212 substrate triangles sum to 18.425 m² in frontal projection. The 9,580 raised triangles sum to 5.403 m². Counting unique 2.5 mm samples inside the chart gives 14.232 m² of exposed sheet, 4.192 m² shared by both layers, and 0.735 m² of raised work outside the sheet. The combined footprint is 19.159 m². A 5 mm grid gives 19.157 m². The sweep and stroke layers also overlap themselves. Summing triangle areas overstates coverage. Twelve glazing checks passed on the assembled source with and without the extra six blade controls.

### Critical review of the assembly

**Technical 3.2/4, aesthetic 3.0/4.** The near and oblique views now distinguish the broad flat arch from the thinner rising branches. At walking distance, the three descending rows beneath the diagonal and the nested fan groups remain separate. The extra sloping highlights below the central spray resolve a conspicuous blank area. The name has convincing physical counters and retains room for the finer Atelier line.

The main remaining discrepancy is the intermittent tooth pattern. The source shows narrow combs closely following curved rims. Several rendered cups have broad empty centres or appear as separate pale stars, especially in the upper-left cells and directly above the sign. The stepped upper-right wedge lacks the continuous fine rim. In the close frontal view the pale tips merge against the top-right field, and in the registered view the last letters of Pomone are quite dark. Prioritize continuity and termination of the resolved combs before changing the whole pane's brightness.

## Pomone entrance · integrated review

**Prefer all3 to M40.** The revised paired strokes separate the pavilion name from both the little inscription and the shop banner. Its two round Os read much better at the approach. The largest remaining shortfall in shape is behind the badge. The source packs fine irregular cells, pale teeth and fan edges into nearly every gap. Several of these gaps remain broad empty planes in the model.

I made the lettering trial and reviewed the assembled window against the [Léon plate A47152S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d0) and A47153S. These are two closely related views. The chart uses centimetres from the upper left of the rectified glass. Grades run from 0 to 4, where 4 means indistinguishable at the supported resolution.

| Criterion | Technical | Aesthetic | Evidence |
|---|---:|---:|---|
| Main arches and diagonal | 3.4 | 3.2 | The arch crossings, near tangent over POMONE and hooked right return carry well from close to oblique. The thick flat arch faces still dominate thin subsidiary strokes. |
| Glass pattern and hierarchy | 2.9 | 2.8 | Under the arch, a curling staggered spray replaces isolated wedge marks. The full fans have attached tips. Several central fans now look like complete shells instead of cropped overlaps. The right shoulder and lower dark fields read too empty. |
| Inscription geometry | 3.1 | 3.0 | Open counters, the nested P bowl and repeated narrow breaks in BON separate the decorative name from the finer inscription. The repeated O divisions look mechanically regular. The model lacks fine divisions in the diagonals of the bottom name, and ATELIER loses definition where it crosses the slant. |
| Approach and oblique views | 3.1 | 3.0 | The large and small names separate at the stair and both gate openings remain legible. At the left approach, light strokes disappear into the sunlit base of the large diagonal. The lower spray looks cut off just above P and the right half of the badge has little relief behind it. |

**Whole transom 3.1 technical, 2.95 aesthetic.** I would retain the assembly and work next on the smallest enclosing shapes in the upper word. The empty polygon behind NE should be checked against the dark cells and narrow other diagonal under the E in the original. Then restore the asymmetric band of overlapping teeth behind PO. The original does not warrant a complete repeat of identical fans or slots across every letter.

### Limits and controls

The registered M40 base and all3 crops give field correlation .469 → .485 and detail .154 → .171. The lower field improves .095 → .185 and central spray .234 → .350. At the right shoulder, .096 → .093 loses all nine offsets and the contrast ratio is 1.56. The angular centre still has fewer direct ridge matches than its shifted control, .60 vs .67. Overall scores conceal these local gaps.

At x168–365 y323–367 the name band drops slightly from .225 to .208 in signed detail while the local contrast ratio falls from 1.80 to 1.49. Inside it at x170–363 y328–362, detail falls from .059 to −.032 and mean grey reaches 79 against 95 in the original. This residual includes the underlayer. The registered crop cuts the bottom off the lowest inscription, so the full AU BON MARCHE band should be judged on the lower crop and the walk, never from padded pixels.

All twelve glazing tests pass, including frame contact, separate glyphs and actual intersections near both ends of the turned dividers. I checked every rear channel face against the final vertex normals. No reversed normals, collapsed triangles or non-finite areas were found. One test limitation remains. The old came endpoint test exercises the survey strips and their equivalent boxes. It does not test the precise mating of every mitred endpoint in the rendered merged channels. No obvious open joint in the supplied views. These are still frames and provide no evidence about motion shimmer.

## A47152S · all3 independent review

Retain all3. Technical 3.3/4, visual 3.05/4, against 2.65 and 2.4 for M40 in this crop. Compared base and all3 detail0, near0, across0 and walk0 against the original x900–1540 y690–1165. Only the registered view has a matching historical camera.

- In the registered crop the arches retain their scale and the folded fans below the left arch, inside the right sweep and beside the lower lettering now have coherent shoulders. The former polygonal O forms read as circles. The folded strokes of AU BON MARCHÉ are distinct in the near and oblique views. At the stair the large arcs and lettering remain separated.
- The photo's fine passages remain denser. At chart x438–469 y135–176 and x485–510 y161–211 there should be more visible curved teeth and secondary cups. Several current cuts read as isolated arrowheads. The long spray beneath the main arch resolves into distinct rows, but those rows still have nearly uniform pitch. At the stair POMONE is less distinct across the diagonal than before. Keep the curves and avoid increasing the width of the broad strokes.
- CPU audit of the assembled lead geometry found 138 runs and 490 segments. All 548 cap and 2948 lengthwise triangles wind outward, minimum area 170 mm². The minimum vertex-normal dot against its triangle was 0.1594 on the sides and above 0.99999996 on caps. Maximum miter width error was 0.87 µm. No collapsed faces. All 12 glazing tests passed. Hall total 49,896 triangles in nine draws.
- The rim closes through its first miter and has a back. Projected rectangle intersections show 238 same-color shared-front pairs plus a within-run revisit at chart (283,276). The earlier two-tone intersection at (289,183) now has 1.2 mm separation. No mixed-color overlap at equal front depth. Of 41 rear corner samples outside the pane, five lie beyond other solid boxes in the narrow upper and lower joint, up to 4 mm past the pane. No visible slit in these captures. Open-backed rails cannot be claimed watertight. A continuous close-up from the reverse side was not tested.

Independent checks used actual indexed Float32 triangles, chart tangents and section widths, a separating-axis test on equal-height plan quadrilaterals, and inverse instance matrices of opaque solid boxes. No new GPU capture.
