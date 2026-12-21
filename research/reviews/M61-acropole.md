# M61 · L’Acropole from the street

Compare to [M60](M60-doors-and-trees.md), revision 7cebaff675d3. These are **component reviews**. No scene clears the three whole-scene rounds and two final 3.5/4 judgments yet. Scores below give technical accuracy first, appearance second.

## A47195

1. Inspect [the original](../../public/photos/full/A47195.jpg) and trace the nine overhead letters. The initial fit improved spacing but the broad R and P, top shadow, low E bar and straight leads still failed at the edges. Two readers scored the second trial 3.50/3.20 and 3.45/3.15. Check the lower feet from the pavement as well as in the photograph.
2. Compare C, D and E. Retain D, 3.45/3.20. E floats very slightly over the lip. D fixes the A bar, C tips, O openings and high middle arm of E. [Word-level measurements](../acropole.md#cut-metal-above-the-doors) improve at all three thresholds. The mesh checks sample both metal and air. Both leads contact the upper tube, finials and clamps and clear the lip. The camera still has a residual slope difference.
3. Read the two **door** inscriptions from the street. A case upright overlapped the second O. Restore the narrow cheek, broad left face and dark vessel from the [two views](../acropole.md#lacropole--returns-and-the-right-rear-display). On a wider shot two feet merge with the lower rail. Compare [W13 with W14](../acropole.md#door-lettering-w13) at the individual doors, middle position and opposite pavement. Independent judgments on W13 were 3.35/3.20 and 3.20/3.00. One reviewer preferred W14. The other saw a hooked f. The shaded initial, simple objects and reflection strength remain concerns.

[Painted glass](../acropole-panels.md) went through its own review. The first panels cropped the rosettes. Correcting the opening improved this but left a 13 px residual. Fitting the projected facets eliminated most misregistration, then an independent margin check rejected streaks in P8 despite a .990 interior correlation. P10 scores 3.45/3.20. Five of six interiors prefer zero translation. The left one prefers 2 px. The 120,594-byte atlas replaces a 929,855-byte source image in the shop material. The complete archival scan remains available. The original cannot resolve fine brushwork or completely separate glare.

## Garden and skyline

1. The [garden](../../public/photos/full/A45587S.jpg) had one large opening. A branch reaching across it without adequate support was implausible from below. Split the top into two tapered laterals on the leader. Check the attachments, profile and stem placement mechanically, then inspect the forks from below. Retain the 700-triangle permanent core.
2. Measure [the distribution of openings](../foliage/gaps.py) at three thresholds. At .64, sky area moved from 18.35% to 12.04% versus 14.62% in the plate. The largest connected patch dropped from 94.08% to 49.65% of visible sky against 48.07%. The number of openings rose from 7 to 16 against 27. The fraction of the window within 3 pixels of a branch on the sky side fell from 8.08% to 7.57% versus 10.42%. The smaller breaks still need work. V3b received 3.15/2.95 and 3.20/2.85. A flat band crosses the middle of the group.
3. The first [Primavera](../../public/photos/full/A47102S.jpg) revision spoiled the Seine. Reject a reduction from 18.65% sky in the saddle to 8.02% against 21.98% on A73764X. Retain the smaller change to one tree's pose. Height stays fixed. The 12 cm shift, .04 radian turn and width adjustment are placement hypotheses. Across the full candidate at .64, the saddle holds at 18.65%. The dome first-hit RMS drops from 27.67 to 20.04 px. The first fan rises from 45.93% to 61.38% against 82.93%, but the second shoulder falls from 55.91% to 49.15% against 69.51%. The pose scores 3.10/2.80 at the plate and 3.25/3.00 in the walk.

## Integration

Across ten fixed cameras the outline score rose 1.255 points at L’Acropole, .056 in the garden, .026 at Primavera and .023 at Britain front. Britain return lost .021. The remaining five changed by less than .001 each. The score does not establish realism. Reproduce with `node tools/compare.mjs --fixed` and `node tools/outlines.mjs --fixed` using separate COMPARE_DIR and BASELINE_DIR. Pass both canopy output directories to `research/foliage/gaps.py`, `dome.py` and `skyline.py`.

All 400 tests in the local check passed along with desktop and touch. Verified the six-painting atlas, daylight, crown exposure, shelter and shop probes. Canopy, mirror, distance sweep, plate order, gilding, west, visibility, showroom, moving glass, Britain floor, depth and court motion passed. All sixteen selected snapshots opened locally.

Independent combined review rates the complete shop 3.10/2.85 and foliage 3.15/2.90. The reviewer could read both doors in the new middle view. The crest above the shop, sparse dark cases, reflections and the horizontal branch at Pomone are still prominent.

## M5 timing

Nine shipping routes on this machine in Chrome completed at 59.72–59.87 fps with zero late animation callbacks and zero missed frames. Whole-frame median GPU time on the DELZA walk was 12.79 ms at 59.86 completed fps. The river whole-frame median was 12.45 ms. Movement, downstream appearance, reduced motion and static A73764X passed.

**The split GPU budgets still fail.** Scene, contact and pass-sum medians were 9.48, 7.14 and 19.60 ms against 8, 5 and 16.7 ms. On the river, the first split run overran the 10 ms scene ceiling at 10.34 ms. A repeat exceeded the sum at 17.56 ms. Retain both results.

Follow-up control on the DELZA walk at 1440 × 900. Use `node tests/performance.mjs` with `--isolate=scene`, `--isolate=contact`, contact again, scene again, `--whole` and finally no option. The isolated medians were 10.39, 6.18, 6.33 and 10.02 ms. The first five traces had matching median workloads of 429 calls and 1,982,825 triangles. The whole-frame median was 12.57 ms. The final split medians were 8.29 scene, 6.09 contact and 16.52 combined. Even with only one stage timed, both components remained above their targets. This rules out the number of timer queries as the sole explanation. Do not infer isolated costs by subtracting overlapping measurements. Test a cheaper contact pass against fixed output and in motion.
