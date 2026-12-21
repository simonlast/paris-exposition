# Pomone · plaster return behind the open grille

### Placement

The [Roux-Spitz plan and cutaway, figures 26–27 reproduced by Napolitano](https://www.chartes.psl.eu/sites/default/files/public/media/document/2026-02/08-napolitano_cjm2020-23-02-2026.pdf#page=14) show the inside of the stair tower bounded by a continuous wall. In the 1234 × 648 figure the two walls occupy x226–230 and x377–381 between y487 and 534. The plan gives about 6 m between them. Treads turn up behind each wall. Adding a side entrance would cut through this flight. The cutaway places a framed leaf between the entrance and the stair return, with decoration on the wall above. It does not settle whether the leaf was glazed.

[Auguste Léon’s two 5 October views](../atlas/pomone.md#pale-strokes-and-the-gate) have almost no independent parallax. On A47152S, follow the top rail from (837,1187) to (943,1209). A47153S uses (−9,+5) locally. Compare medians after a 1 px Gaussian, 10–22 pixels below the rail divided by 10–22 pixels above. At x900–923 both photographs show an abrupt darkening, .706/.674 vs .962 in M84. At x790–808 outside the leaf both scans read about 1.0. Neither changing plaster just under the rail nor adding a dark backing follows from that difference.

I cast rays through the model at x842–926 and rows 1236, 1250, 1268, 1290, 1320, 1353, 1378, 1390, 1411, 1422, 1437. Among the 645 first hits on plaster, 391 meet the side wall at x−3.115, 254 the short rear return at z7. The return starts near image x895. [M84](M84-gate.md) accounted for the former. Its spot checks at the rear had also indicated that the coarse diffuse field overestimated indirect light there. Use x781–799 y1260–1437 as the stable exposed-plaster reference. Wider ranges include part of the shaded wall.

### Intervention and limits

The two lower plaster faces previously ended at y4.22. The full upper facing started at y4.171 with the same depth, but a different pigment weight. In the former 49 mm overlap all 24 sampled normal rays at x±2.80, 2.88, 3.02 and 3.10 and y4.172, 4.19 and 4.219 met both faces at the same depth. End each lower tile at the head of the joint. Keep the upper tile and both paint assignments. The exposed west strip projects near x896–929 y1190–1196. Test both sides again after the joint change.

Fit only indirect diffuse on the two short outward-facing returns. The existing attribute selects the receiving face. The coefficient reaches one at the new joint for continuity. For fractional height t and measured local-to-grid ratio r, the fitted foot is 1 − Σ[(1−t)(1−r)] / Σ[(1−t)²]. The 24 points on the two returns yield .5673, rounded to .57. On 32 withheld positions the error in transfer ratio falls from .247 to .078 RMS. This checks a physical approximation against an offline light transport estimate, not photographic brightness or historic finish. There are no new draws, textures, material passes or vertices. Gate position, open spaces, upper light, solar illumination and the exit remain unchanged.

The result should improve the lower hinge area. It cannot explain the full dark transition under the rail. A simple lossless pane at the actual ray angles with assumed index 1.52 transmits about 77–79% of incident light through its two surfaces before adding nearby reflections. The physical gate would also affect the light falling on the plaster. The scans cannot determine absorption or gloss. A narrower recess or a deeper metal section also fails to explain the broad change. Do not add a second entry, force an opaque sheet, or paint shadows onto the wall.

### Reproduce

Run the commands from the repository root.

```sh
node research/pomone-gate.mjs --rear
node research/pomone-gate.mjs
node --test tests/pomoneGlazing.test.mjs tests/pomone.test.mjs
```

The unchanged side check gives .260→.043 RMS. A reincorporated overlap fails the new single-hit test at x−2.78 y4.19. Verify the low rear strip, daylight between the ribs, head joint and opposite gate on fresh captures before accepting the appearance.

### First integrated capture

On the same [October samples as M84](M84-gate.md), the median in the upper opening changes 108.7 → 104.0 vs 73/91, the lower bend 103.5 → 94.8 vs 66/74.6, and x880–917 y1436–1475 90.8 → 80.9 vs 65.9/72.5. The stable, slightly narrower exposed-plaster sample is 132.9 vs 108.6/140.0. The upper opening-to-plaster ratio thus changes .82 → .78 against .67/.65. In the lower bend, the standard deviation of the difference between 1 and 6 px Gaussian blurs increases 7.2 → 10.0 vs 5.7/8.6. Individual blades can look too sharp despite residual brightness behind them. The exit stays at Y48 and the free stile at 142.7. No visible break in the painted wall or new gap at either end of the joint in the static walking poses. The single-hit test and stills cannot certify motion stability. I favour this limited correction over an unsupported change to the grille. Technical 3.25 and appearance 2.95 out of four.
