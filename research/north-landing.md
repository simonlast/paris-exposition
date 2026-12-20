# North landing at Pont Alexandre III

The riverside footprint of no. 76 neighbours the stair. [Auguste Léon, A45687](../public/photos/A45687.jpg), 8 July 1925, shows one open level beneath the awning. In the 960 px image at x 875–925, the edge of the terrace lies near y 400–412, the lower quay near 575–596 and the eaves near 250–261. A roughly 6 m descent suggests about 5 m from terrace to eaves. The provisional 5.5 m volume allows for the roof behind the awning. The full ridge height and the state of construction when Rol photographed the opposite bank remain uncertain. This estimate applies only to the secondary volume at the quay.

[Agence Rol 100132](../public/photos/full/751.jpg), x 230–2150, y 2700–3510, shows a covered urn, a two-stage stair rail descending to the ball, the skewed landing and a smaller vaulted entrance. The narrow right opening below the grille is partly obscured by a cart. The entrance beneath the bridge runs east from x −23.387, z −58.707. Its reflected western section locates the lamp bed at z −54.317, based on the [modern survey](bridge-survey/axes/README.md). The smaller opening faces diagonally across the river. Treating the two as scaled copies would leave the wrong clearance at the iron gate.

## Survey checks

Use the [IGN LiDAR HD bounds, attribution and transformation](bridge-survey/axes/README.md). For the stair, take b = z + 0.106x. At −77.15 < b < −74.9, medians in 0.48 m strips centred on x −33.5, −37.5 and −43 were approximately −0.09, −1.82 and −3.86 m. The earlier stairs descended to −6.98 m by the ball. A separate lower descent continues west beyond it. The model estimates the number of treads and the treatment below the ball. The upper walk and surveyed stair edge lie near b −77.7 and −74.3. The urn cluster sits around x −32.3, b −74.3. The large torch axis and the upper corner of the pylon constrain the return toward the bridge.

[Registration controls in the native Rol frame](../tests/northQuay.test.mjs) include the ball around (445,3185), stair breaks near (1057,2975), (828,3111) and (754,3111), the urn tip near (1120,2837), arch crown (1240,3119) and the peak of the grille near (1266,3171). The difference between the last two constrains the depth and direction of the splay. A 50° diagonal across the surveyed corner, 4.34 m opening and 0.67 m recess yield the observed offset with a centred grille. One view leaves the exact dimensions uncertain. The [intersection tests](../tests/northReveal.test.mjs) check that the iron meets the opening on both sides and at the head, and that the right half remains clear. The passage is truncated beyond the photographed ironwork.

## Depth of the rolled courses

In Rol at x1151–1242 y3119–3272 the dressing turns the corner and continues toward the grille. The former profile flattened the frontal and radial projection together. The revised profile turns the frontal relief into the reveal before tapering to the seat. At a depth of 45 cm, six samples give a radial change of 33–43 mm, previously 10–14 mm. No existing vertex moves more than 38 mm. The exterior, grille plane and number of triangles stay fixed.

Run `node --test tests/northReveal.test.mjs`. After `COMPARE_DIR=.test/gate npm run compare -- --west`, run `python research/bridge-survey/gate.py .test/gate` with Pillow, NumPy and SciPy. Project ten angular intervals of the nominal arch at five depths into the same 900 px panels. Within each interval divide the difference between percentiles 90 and 10 by mean luminance and report the median of the ten values. These are correlated samples. Light, viewpoint, grain and foreground objects affect the result.

| Depth in metres | .05 | .20 | .30 | .40 | .50 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Rol | .346 | .258 | .236 | .214 | .146 |
| Earlier | .338 | .244 | .190 | .088 | .078 |
| Revised | .344 | .296 | .240 | .139 | .156 |

The five-depth RMS difference fell from .067 to .038. The ridge at 20 cm now has excess contrast and the return at 40 cm still lacks it.
