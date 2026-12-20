# Pomone upper folds and broad panes

**Prefer K5b with S1. Maker assessment 3.2/4 technical, 2.95/4 aesthetic for this transom.** The short groups around the upper U are now legible. The broad glass fields have gentler changes in reflected sky. The doorway still looks unnaturally pale from directly below. Fine detail and the bright edges have much higher contrast than the plates in several groups.

## Shape from two scans

Auguste Léon’s [A47152S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d0) and [A47153S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d1) show a short U turning from (284.5,44) through (301.5,55.5) near the high bow. Three nearly horizontal ridges oppose a group of four below. Coordinates are centimetres from the upper left of the 534 × 435 cm chart in `research/pomone-score.py`. Both plates informed the tracing. They are too close in viewpoint to establish depth independently.

K1 and K2 replaced three intersecting sprays but placed several crests in dark troughs. K3 refitted the ridges. K4 added shoulders to the lower groups. K5 turned the three left shoulders and moved the fine seam to follow the dark trace from (254,56) to (249,84.6). Averaged along this line, the grayscale range over ±2.5 cm is 17/19 in the two scans, versus 7/7 on the old (258,58)–(261,84) seam. Blur the chart by 0.48 cm before sampling.

In K5 the outer skirt of the adjacent upper fan intersected the seam. K5b removes one terminal tooth and shifts a neighbouring small cut. The assembled seam clears the fan by 1.25 mm at (249.83,75.92), in the buried skirt. A 1 mm clearance check rejects K5. All 144 sightlines to nine equal-interval midpoints on each of the 16 new ridges clear the leading from A47152S. Fifteen ridges resolve as brighter than both flanks averaged together in each photo. Sample the middle 80% within ±0.3 cm of each crest versus 1.5–2.4 cm either side. The last tip near (310.5,52) is weak. Its modelled centre is darker in the scans by 13/7 levels. The exact end under the diagonal is uncertain. The left fan now stops a little short of the observed bright edge near (250,69).

## Rolled surface

The upper part of pane 77 under the right C was brighter than the lower part. Both scans show the reverse. With material and lighting fixed, the sky contribution calculated from the original normals on that pane ran from saturation to zero. S1 bounds the added normal variation separately for each span L. A parabolic bow of sag h has slope ±4h/L at the edges. The 2 mm limit is an estimate for shading, not a measurement of physical deflection. S1 scales the added tilt by the same factor and preserves actual positions, plane tilt, tint, the centre and wedge presets and the live reflected direction. Small axes retain their former roll. S2 retained the full random tilt and lost much of the improvement at the right C.

For an isolated K5 versus K5 + S1 check, project the nearest glass and lead triangles from A47152S to the chart plane at local z = 7.034, sampling centimetre cell centres. Keep exposed substrate only. In each pane subtract median grayscale of the top quarter from that of the bottom quarter by visible sample count, including ties in y. These are 8-bit image levels, not calibrated luminance.

| Pane | A47152S / A47153S | K5 | K5 + S1 |
|---|---:|---:|---:|
| 77 below right C | +18 / +27 | −40 | −17 |
| 83 behind right C | −1 / −5 | −36.5 | −25 |
| 102 nested folds | 0 / −5 | −33 | −22 |
| 11 under bow | +9 / +7 | −31 | −33 |
| 96 high right | −2 / −2 | −18 | −25 |
| 42 small | −19.5 / −20 | −13 | −13 |
| 60 small | −16 / −29.5 | −8 | −8 |
| 61 small | −3.5 / 0 | +3 | +3 |

Across 58 panes with a span ≥60 cm, mean absolute error against A47152S fell from 33.0 to 23.7 levels. Eight small panes retained their response. S1 still reverses the slope in pane 77. The dark inner field of the right C, x455–465 y145–160, is covered by the raised ornament itself. Further adjusting pane colour cannot correct that field. In three straight approaches linking walk, near and across, maximum change of the analytic sky factor per 2 cm at pane vertices was .0126 before and .0115 after. This checks continuity of the angular response only.

## Registered comparison

Use an unscaled 1280 × 950 capture of x900 y690 w640 h475 on the archive camera. Run `python3 research/pomone-score.py --layers old.png new.png` and `python3 research/pomone-score.py --against old.png new.png`. Triplets are agreement at 1.4, 3.2 and 7 cm.

| Area | M44 | K5 | K5 + S2 | K5b + S1 |
|---|---:|---:|---:|---:|
| Whole | .197/.328/.409 | .204/.330/.407 | .206/.333/.423 | .209/.338/.446 |
| Right C | .209/.217/.028 | .209/.217/.028 | .266/.390/.280 | .298/.518/.582 |
| Left of heart | .315/.483/.440 | .315/.483/.440 | .324/.477/.407 | .343/.560/.635 |
| High right | .084/.365/.810 | .095/.382/.802 | .071/.241/.722 | .089/.329/.780 |

Losses remain on scales (.629→.610) and upper cup (.594→.580). The local x244–320 y29–85 fine correlation rises .239→.380 but broad correlation falls .193→.122. For this pair rectify A47152S and the render to 2 pixels/cm with bicubic sampling, subtract Gaussian blurs at 1.4 and 5.6 cm, then at 3.2 and 12.8 cm, and correlate inside the fixed window. The left group alone x250–288 y56–82 rises from .150/.091 to .506/.464. No window shift or exposure fitting.

Regenerate with `python3 tools/pomone.py` then run `node --test tests/pomoneGlazing.test.mjs`. All 19 tests pass. Four outlines change (11, 13, 96, 97), all 121 IDs persist. Substrate area 18.6007 m². Pomone uses 49,977 triangles, up 93. No new material, draw or shader work.
