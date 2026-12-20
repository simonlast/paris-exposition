# The northwest return and GIMEL

Use the full [Agence Rol 751 photograph](../../public/photos/full/751.jpg) and [Auguste Léon A45530](../../public/photos/full/A45530.jpg). Run `.venv/bin/python research/bridge-survey/north-gallery.py` from the repository root with NumPy and SciPy. All pixels are measured from the upper left of the native scans.

## Which pier?

The four raised crowns beyond the central portal in 751 have centres near (3353,2058), (3086,2234), (2859,2366), (2679,2474). Intersect the existing 751 rays with X = −14 m. Z is −6.97, −17.15, −27.49, −37.12 m, and absolute Y is 10.30, 9.18, 8.27, 7.38 m. Moving the assumed face half a metre changes Z by 1.5–1.9 m but Y by at most 0.15 m. The approximately ten-metre cadence and the fall in height are more robust than the absolute station.

A45530 shows the ends of one transverse roof at x199 and 449, with the next rear crown near x603. The first pair's far window, before Z−17.50, would put GIMEL outside the scan. In contrast the second pair, immediately before Z−27.65, places the three crests at x266, 540 and 627, and puts the shop on the correct side of the leading pier. This identifies the pair better than it identifies individual window positions. The older A45530 camera would place these same caps at x341, 597 and 686. Neither fit proves the alignment between the two gallery rows.

## Opening and contacts

At the northwest portal 751 gives outer tips near (2482,2478) and (2556,2456), and flat soffit breaks near (2494,2595) and (2553,2582). Testing the southern section's 0.54 m westward return plus its 0.138 m lip gives half-runs about 2.35 m and 1.9 m, absolute heights near 7.9 m and 6.1 m. The eastern hypothesis gives half-runs 1.50 and 1.16 m with a crest more than a metre too high. Reuse the measured southern section at Z−44.92 m. Returns 3 m long join the crowns at Z−37.72 and −52.12. The nine model controls in `tests/westShops.test.mjs` are within 18 native pixels, including the less certain fifth crown at (2422,2530). A possible further termination near (2295,2613) is unresolved. The end block retains the current limit at 61.5 m and a provisional opening.

The reusable profile has the same relief geometry as the southern opening. Its pole position is independent. `tests/model.test.mjs` checks the unobstructed passage and solid piers. `node tools/geometry.mjs` verifies the roof slopes and the first hit on each projecting jamb at four heights. The northern opening on the opposite side keeps its previous dimensions.

## Camera and remaining deviations

The solver protects the existing projected scale of sixteen close points around DELZA and four jamb corners. Those are model priors. The actual east return controls are the A45530 transoms, arch and two horizontal levels. The candidate also uses the distant western roof and the eastern crowns, with the latter's heights inferred from the western fall for this trial. The eastern building itself is unchanged. The printed residuals against the existing full-height eastern crowns are a separate check.

The trial without rail-side glazing constraints fails the east return check. Keeping these constraints gives a walking eye 1.444 m above grade. The 32 DELZA door and hem checks stay within 3.35 pixels. Check the actual geometry with `node --test tests/{matches,westShops,eastShops,model,arcade,jamb,awning}.test.mjs`. Keep the shoulder, tassels, folded jamb, physical lettering and canopy tests independent of the lens optimizer.

At GIMEL the left neighbour's right edge and both opening edges are near x194, 223 and 399. Use the proportions of the jamb and opening together. The geometry projects to x293.7, 322.8 and 497.9. The 29.1 px jamb and 175.1 px aperture are close. The residual of about +99 px remains real. The header, physical letters, door, curtain, folded panel and jambs belong to the same bay. Translating the sign alone would detach it from the opening. The next canvas is physically in the following pair. Its painted-glass and fabric detail, rear building outlines and the terminal block remain provisional.

The leading canvas edge in A45530 runs approximately (522,1360) to (570,1438). It projects from (577,1375) to (626,1447). Translating the western gallery outwards 1.6 m would bring the GIMEL aperture to within about 15 pixels but carry that canvas too far left and disrupt the 751 cap fit. Translating the east gallery and its attached camera 2.27 m north would also overcorrect the canvas. These sensitivity checks argue against a local shop adjustment. The permanent Grand Palais shoulder supplies a further distant control that does not depend on this shop.

The [subsequent DELZA registration](delza-depth.md) reports both the original pose and the revised camera used from M37 onward.
