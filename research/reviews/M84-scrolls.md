# West key · the two open scrolls

The [frontal c10 by Chabe01](https://commons.wikimedia.org/wiki/File:Nymphes_Seine_Pont_Alexandre_III_Paris_1.jpg) shows two dark rolls descending well below the hook that turns into each eye. [Artonthefly’s b2](https://commons.wikimedia.org/wiki/File:Sculptures_on_Pont_Alexandre-III_2,_Paris_2012.jpg) separates the south roll's bright double ridge, suspended drop and outer spur against the sky. See the [survey and image credits](../bridge-survey/cartouche/README.md). The old model closed much of the inner eye with one upward kink and stopped the outer roll 30–46 native pixels too high in the frontal photograph.

The new casting has a continuous fluted rim, lower opening, upturned spur and a small bud embedded beneath the arch. The southern turn has the strongest depth evidence. With the existing [cameras](../bridge-survey/cartouche/poses.csv), I minimized the four image-coordinate residuals at each pair below. Image coordinates start at the top left of each original. The last column gives metres south, up and west beyond X = −20 m.

| Mark | c10 | b2 | Z, Y, W |
| --- | --- | --- | --- |
| Upper roll | 3013,715 | 2809,1125 | 3.549, 3.022, .069 |
| Drop | 3009,786 | 2812,1217 | 3.535, 2.806, .071 |
| Tip of spur | 3107,791 | 2916,1238 | 3.834, 2.783, .079 |
| Lower turn | 3007,868 | 2819,1313 | 3.525, 2.571, .085 |

These are approximate correspondences. The largest individual residual here was 9.1 pixels. Different views expose different surfaces of a roll. The model shares a profile between the two ends with separately placed centres at Z .838 and 3.540, Y 2.843 and 2.885. The north depth, bud lobes, underside and section widths are estimates. The oblique still shows a larger patch of sky below the inner hook than the photograph and the outer ridge is visibly faceted up close. The lower left turn has less modelling than the actual curled leaf.

In [Rol 751](../../public/photos/full/751.jpg) the southern drop projects near (3140,2726), the turned spur near (3149,2727). The staff, hair and distant buildings make small holes unreliable here. Neither 1925 plate establishes the fluting, its finish or possible later restoration. The [period height check](../bridge-survey/cartouche/crest.md) remains independent. In a CPU silhouette comparison of the casting the 125 × 159 region starting at (3015,2530) on 751 was unchanged. No modern tall lighting was added.

## Compare

Run these from the project root with the updated access values. To compare a revision before the shape change, use the same keyFan test and record the contour residuals before applying the opening assertions.

```sh
node --test tests/bridgeKey.test.mjs tests/key*.test.mjs
node tools/keyViews.mjs --check
node tools/keyAccess.mjs --check
```

The new test casts the isolated bronze and gilt mesh through the frozen lenses. It checks eight clear and ten occupied samples and the upper and lower boundaries in 33 columns. The oblique uses only the upper boundary because the figure overlaps the lower turn. These are fit diagnostics. The registration of distant cameras is less precise than several of the residuals.

| Vertical RMS in native pixels | Previous | Dense trial | Chosen |
| --- | ---: | ---: | ---: |
| c10 north, eight samples | 24.12 | 2.76 | 1.32 |
| c10 south, fifteen samples | 31.59 | 3.63 | 3.92 |
| b2 south, ten samples | 18.50 | 10.75 | 9.39 |

For the optional b2 render, shift the diagnostic crop 44 px left to (1712,704), 1360 × 1900. The [shell comparison](../bridge-survey/cartouche/shell.md) at native (2036,824) in that version starts at (324,120). Its former (280,120) offset applies only to the earlier crop. The lens, image scale and all native samples stay fixed. The 23 wider reprojection checks give 9.60 px RMS for c10 and 5.79 for b2. The other modern angles remain weak controls at 78.71 px for c17 and 22.23 for the single mark on b3.

## Cost and support

The trial with the rounded ten-sided section, extra stations and more pendant facets reached 16,842 triangles and 8,753 vertices. It exceeded the 16,000 ceiling. The final 15,986 triangles and 8,325 vertices retain one casting draw and add eight triangles and twelve vertices over the original. Eight section points put the two ridges on the visible surface with a plain reverse. Removing one intermediate bevel from the smaller leaf profile saved 440 faces. In isolation the silhouette change from this simplification covered zero pixels at (1950,516) 1240 × 615 on c10, three at (1640,860) 1340 × 620 on b2 and three at (3015,2530) 125 × 240 on 751. Two shorter paired lip sections saved another 68. A trial that reduced the shoulder under the hand changed finger occlusion and was discarded.

All 16 key tests passed including closed castings, positive volumes, no self-crossings and physical intersections joining every part. The scratch BVH check counted 435 full and 352 reduced triangle pairs touching the two figures, matching the original, with no new contacts above Y 2.4. Recomputing visibility against the revised metal changed 38 of 18,508 samples on the figures by a maximum of 5/255. Rebuild with `node tools/keyAccess.mjs` and `node tools/gilding.mjs` after further changes. Small silhouette differences can hide larger shading changes at the hand.
