# Pomone garden light · 22 June 1925

## Decision

Choose garden illumination for **A45587S only**. Keep the existing survey, paint, camera and shadow map. A sun at day 173, 8.88 UTC, strength 2.05, haze .55, sky 1.12 and environment .92 explains two differently oriented shadow boundaries with two different casters. The diffuse return described below reduces the remaining contrast error on this and other plaster faces. This estimates a plausible direction near 09 UTC from the model and photographs, without identifying an exposure time to the minute.

Roger Dumas, Musée départemental Albert-Kahn, [A45587S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a3b6) and [A45588S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-pavillon-du-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a3b7). Both exposures have the same station to good approximation. Use the registered native 87 coordinates and the 14-patch affine transform from research/pomone-salons.py for 88.

## Physical check

From the fixed camera, cast rays to the assembled pavilion, then from the first hit toward the corresponding sun. In hall coordinates the old 11 UTC direction (+.113,+.888,−.446) cannot meet the salon from the bright wall at z=−7, x>4.2. At 8.88 UTC the vector is (−.339,+.728,−.597). The right shadow is from the existing 6 m coping at x=4.20, z=−7 to −10, then its projecting bead course near the foot. At a drop of 3.66 m, the projection runs out of the coping's 3 m depth. The edge turns down near y1300 as expected. On the left, the corner x=7, z=−7 casts a near-vertical boundary onto the independently oriented salon side z=−4.2 at x≈8.59. The model already contains both receivers and both casters. No missing wall, invented decoration or painted shadow is required.

The right edge suggested about 09 UTC. The second surface narrowed that estimate toward 8.88 and was used to choose the final setting. Both influenced the fit. The CPU estimate ignores foliage transparency, shadow bias and PCF. Measured renders exercise those features. The light trials were captured outside this CPU study.

## Actual registered results

Strongest falling edge per row after smoothing (σy 7, σx 4), ten rows y980–1330. Report median absolute x error versus 87/88. With no projected boundary the maximum can instead be a corner, painted line or blemish. As a cross-check, integrate the falling gradient along every candidate line including vertical in the right patch.

|Trial|Right error px|Left error px|Right line x at y1155|dx/dy|Left shade/lit|Right shade/lit|
|---|---:|---:|---:|---:|---:|---:|
|87 / 88|—|—|1027 / 1025|−.215 / −.225|.93 / .80|.91 / .82|
|11 UTC|46 / 56.5|35 / 35.5|1083|+.005|.98|.92|
|9 UTC|4.5 / 6|10 / 13|1031|−.230|.73|.64|
|8.88 UTC|3.5 / 2|1 / 3.5|1026|−.245|.73|.63|
|8.88 cloud|10.5 / 4.5|1 / 2.5|1025|−.250|.84|.73|
|8.88 mix|4 / 2|1 / 3|1025|−.245|.79|.69|

Cloud uses strength 1.5, sky 1.24 and environment 1.0. The strong vertical recess near x1076 defeats the local diagonal on four rows. Mix keeps the diagonal distinct and reduces the large luminance jump of the unadjusted solar trial. The mix line gradient is 3.28 vs 1.16 / 2.71, so excess contrast remains. This is most obvious at x1070 where mix Y153 trails Y208 / 177. The paired autochromes do not calibrate physical intensity. Film, shade bounce and tone mapping remain distinct uncertainties.

Using the separate 1024-wide full shot, the two pale urns and dark end urn measure 176, 189 and 116 against 182/189/111 and 168/194/138. Arcade scrolls at 119 and pavement at 221 fall within the corresponding ranges 116–135 and 218–227. Sky at 248 remains brighter than 239 / 235. The hedge behind the upper coping and straight verticals of the arcade remain visually over-regular.

## Diffuse return from pale plaster

The direction fit explains where the shadows fall. A separate problem is how dark they become in the corner. The two autochromes have considerably different contrast. Both show less separation than a sheltered wall lit only by the general sky model. Reducing sunshine and lifting the whole sky helped the right wall but lost the edge under the vertical recess and altered the rest of the garden.

Use the existing sky exposure E, including its general fill floor. On the Pomone plaster material, add 0.315 × (1 − E) × (1 − nᵧ²) to the indirect diffuse exposure, where nᵧ is the world up component of the unit normal. The estimate assumes a neighbouring wall with about 0.63 linear reflectance receiving about half open illumination. A horizontal surface or fully exposed wall gets zero extra. Exposure stays within [0,1]. This leaves the direct shadow, specular reflection and material occlusion intact, with no extra texture read or camera dependence.

Check the scale with `node research/pomone-transfer.mjs` at repository root. At each of 48 visible wall points from the fixed A45587S camera, cast 512 cosine-weighted rays into the outward hemisphere. For the first vertical plaster hit in that batch, multiply its linear tint luminance by its local exposure. Count misses and horizontal hits as zero. Sample the same trilinear shelter field 37 cm into air on both surfaces. The observed mean fraction of open diffuse light returned was .1204 versus .1196 predicted, mean absolute discrepancy .0165 and correlation .883. The least-squares coefficients through zero were .276 left, .326 right and .308 combined. Doubling to 1024 directions (`node research/pomone-transfer.mjs . 1024`) gave .310 combined.

This bounds a plausible scale, without uniquely determining the missing energy. Both calculations use the same shelter field. Its .235 floor already approximates some fill. The ray study omits texture modulation, other batches as intervening blockers, sun bounced from the facade, and higher orders. It cannot distinguish historical film contrast from ambient light. The same finish is used around the whole pavilion.

| Registered June control | A45587S | A45588S | Sun and sky fit | With return |
|---|---:|---:|---:|---:|
| Left shade / lit | .93 | .80 | .79 | .82 |
| Right shade / lit | .91 | .82 | .69 | .76 |
| Shade across corner / lit | .91 | .83 | .69 | .75 |
| Right diagonal x at y1155 | 1027 | 1025 | 1025 | 1025 |
| Right diagonal gradient | 1.16 | 2.71 | 3.28 | 2.82 |

These are displayed greys, not radiometric measurements. The two June shots still show a lighter corner. Median right-edge error with return was 3.5 / 2 pixels. The central and upper shaded areas gained 12 and 8 grey levels. Three urn readings, arcade scrolls, rear background, pavement and sky retained their medians. Whole-frame coarse/fine moved 76.2/85.5 to 76.7/85.7 in June. October moved 75.8/86.2 to 75.6/86.2 in the same trial, which also changed the east painting.

## Reproduction

Run these commands at the repository root. Repeat the two capture commands in separate output folders for each comparison revision, then pass the folders in order to the measurements. Each raw folder must contain the 1293×865 A45587S-salons.png crop. Missing values in the ray table mean that the search interval has no interior shadow boundary.

```sh
D=.test/garden
mkdir -p "$D"
COMPARE_IDS=A45587S COMPARE_DIR="$D" node tools/compare.mjs --raw
COMPARE_IDS=A45587S COMPARE_DIR="$D" node tools/compare.mjs --fixed
node research/pomone-casters.mjs > "$D/prediction.json"
.venv/bin/python research/pomone-shadow.py "$D" --prediction "$D/prediction.json"
.venv/bin/python research/pomone-holdouts.py "$D"
node research/pomone-transfer.mjs
```
