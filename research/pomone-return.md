# Pomone · the stepped sweep above NE

**G6, technical 3.25/4, visual 3.0/4.** The strongest change from the steps is the offset in the broad bow, the cupped teeth below it and the dark panel above it. G4 and G6 are close in a full street frame. G6's broader slivers better separate the two nested fields as the viewer turns. The most important residuals are the dark gaps at the base of each triangular centre, the barely enclosed end cup on the lower right and the missing soft lustre of the cut field between the ridges.

## Evidence and fit

Léon's [A47152S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d0) and [A47153S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d1) support the change independently of lighting. Both photographs informed the fit. Their near-coincident views constrain outlines much better than relief depth. Coordinates in cm from the upper left of the 534 × 435 chart of research/pomone-score.py.

* The low bow meets the diagonal at about (347,206). Its right return starts at about (358,181). The old continuous bow went through (359,210) and (406,238), directly across two photographed groups. A short straight upper link gave the wrong impression of a second rail here.
* A section through y210 finds bright narrow marks near x353,357,360,364,367,371,374. Both exposures resolve the six rightmost. The leftmost tip is partly cut off by the diagonal. The ridges stay almost upright for 5–10 cm. The new sweep clears them, and the second enclosed group at (400,244) has oblique near-parallel fluting. The two old circular fans placed over the dark tall panel are absent from both scans. The faint connecting lines there are estimates.
* In the y210 section on the chart at two samples/cm, Gaussian smoothing σ0.45 cm, prominence six grey levels, the maxima on A47152S are 353.3, 356.8, 360.3, 363.8, 367.3, 370.8, 374.3. G6 gives 353.8, 357.2, 360.3, 363.8, 367.2, 370.7, 373.8. These are internal checks. The photographs have roughly one source pixel per cm. Individual bevels, cut depths and some clipped tips remain inferred.
* The correction preserves the entrance gates, inscription, broad left side, materials and shader. The metal stock and folds use the existing cross sections. The rolled sheet generator now produces 120 panels. Its spatial marks move on the reshaped lights. Global outline simplification also causes small perimeter differences elsewhere, for example a 42.6 cm² symmetric difference on light 56. The measured substrate area changes from 18.6007 to 18.66305 m².

## Comparisons

Use the fixed x900 y690 w640 h475 crop of the 2560 × 1900 A47152S plate at 1280 × 950 output. Run research/pomone-score.py with --layers on the captures and --against on old and final. The new regional diagnostics below are exploratory, using the same signed shape agreement with no registration search. Columns are σ1.4 / 3.2 / 7 cm. The two exposures agree at .938 / .977 / .983 in the return window.

| Version | Whole | Right return x312–469 y174–320 |
|---|---|---|
| Prior | .237 / .367 / .467 | .037 / .081 / .099 |
| G1 stepped bow and seams | .265 / .410 / .511 | .192 / .293 / .327 |
| G4 traced fields and dark pane | .271 / .421 / .544 | .238 / .380 / .561 |
| G6 slightly broader tips | .271 / .420 / .543 | .238 / .374 / .555 |
| G6 shifted ±13 cm | −.005 / −.068 / −.074 | −.023 / −.084 / −.093 |

The turning group x389–416 y225–260 improves from −.036 / .048 / −.190 to .563 / .772 / .708. G6 slanted tips have .867 middle-scale agreement against .835 on G4. Fine-scale contrast structure remains weak specifically at the upright group (.063 to −.001) and lower flutes (.262 to .085). The older single-exposure detail diagnostic also loses .021 on the side arc and .006 on the shoulder, with previous excess contrast warnings on spray and shoulder. The improved spacing of peaks does not resolve the shape of the surrounding facets. Check the end cup and sloping field in motion before treating the glass as finished.

## Checks

Run `python3 tools/pomone.py` twice and compare `src/pomonePanels.json`. Run `node --test tests/pomone*.test.mjs`. In this study 34 tests passed, 49,769 hall triangles against 50,000 and no new batches. Five new leading probes and two samples on each of 14 ridges test the built mesh from the plate eye. With the old substrate allowance, the old model still fails on the leading at (369,186) and the hidden crest at (353.5,206.4). Independent close examination used the steps, across the entrance and looking up. No route timing or motion acceptance is implied.
