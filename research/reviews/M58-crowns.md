# M58 · A walk beneath the trees

Candidate against c0e8f8b5a7eb. Feature review only. The ten scenes still need independent whole-view acceptance. The cleanest improvement is under the clipped trees. At normal plate scale, the biggest whole-image edge recall change across the ten was +0.056 percentage points at Britain return. Invalides dropped 0.027. The close cameras matter here.

## Approach to Primavera

The first hypothesis was a vanishing face at grazing incidence. In the eave view the two faces of the offending spray retained full coverage. A broad folded card at a descending branch tip was visible end on. Two short shoots now occupy the same four triangles. One leaves from the twig end and one from 37% of the way back along the same wood. Changing all upper branches hollowed out the shoulder over the roof. Rotating the lateral alone preserved the rising tips.

The three templates gain twelve vertices and no triangles. Six additional attachment points. On the [128-direction probe](../foliage/fanProbe.mjs) severe one-sided losses fell from 802 to 747 per 9,728 lateral sample pairs. Mean coverage went from 0.782 to 0.778. The apex stays at 1 loss per 2,176. The test models angular coverage before leaf alpha, perspective and overlapping foliage.

At the dome the silhouette error stays 17.50 px at the .64 threshold with 72.37% mask overlap. Body sky is still 3.92% against 1.27%. The entrance is slightly high in contrast at 62.50 vs 61.08. The oblique west promenade still shows a diagonal leaf sheet. The A73764X row stays at 7.17 px vertical RMS with 6.01% open sky vs 5.19%. Pomone garden has 14.83% vs 14.62%, yet too much local contrast above the eave.

## Clipped crowns

[Britain](../atlas/britain.md#clipped-trees-and-forecourt) and [Pomone](../atlas/pomone.md#trees-at-the-entrance) share one growth template. The two October views of Pomone cannot resolve the hidden leaders. Preserve the combined mass while giving the visitor a plausible view from below.

1. Seven long arms rose from almost the same level. Divide the lower leaders on four physical branches, then break up the level edge with small clusters. The first split cut across the lower silhouette. Stagger the emergence of the seven tips on each twig.
2. The interior still looked angular. Soften the primary bend from 68° in the split study to 33°. Insert the upper shaft into the stock and check both open rims inside the opposing wood at all thirteen placements. Remove the soil darkening where the leader meets bark.
3. Shading the interior from the sky alone crushed branches against the foliage. Trace the lower hemisphere too and keep the specular response consistent with the leaf colour. Check measured light variation as well as median brightness.

Native crop measurements from `research/foliage/standards.py`. Values are diagnostic in the original plate's colour space. The last three columns compare local fine detail in the same order as brightness. Film grain and sharpening can raise it even where there is little structure.

| Crown | Plate Y | Prior Y | New Y | Plate fine | Prior fine | New fine |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A45534 far | 71.8 | 106.9 | 106.9 | 9.5 | 8.7 | 9.3 |
| A45534 middle | 93.1 | 105.9 | 105.5 | 11.5 | 9.1 | 10.1 |
| A45534 right | 97.7 | 101.2 | 100.6 | 10.2 | 9.1 | 10.0 |
| A45536 left | 95.4 | 85.6 | 83.6 | 14.3 | 9.5 | 10.3 |
| A45536 right | 88.1 | 75.9 | 76.0 | 12.4 | 7.4 | 8.1 |
| A47152S pair | 48.2 | 48.2 | 46.4 | 2.1 | 4.4 | 5.2 |

The near front tree now has better depth. The return is too dark and still offset about 24 pixels to the right. The front needs work on its distant tree. The two Pomone crowns are a little too dark and grainy. Inspect the collar and the underside in intermediate views before further changes.

## Reproduction

Run `npm run test:canopy` and `node research/foliage/fanProbe.mjs`. Run the Python studies `dome.py`, `islands.py`, `skyline.py`, `standards.py` and `light.py` from research/foliage with the same .test/canopy directory as input. For a human inspection use `node tests/snapshots.mjs pomoneCrown pomoneFork britainCrown primaveraEave` after building.

A 3.36 m traverse follows the tree from 25 walkable positions with advancing wind. Returning with the same timestamps produced identical pixels. The 410 × 300 eave crop changed by more than ten channel levels on 39,421–45,912 pixels per step including parallax. Maximum 10 cm density changes over the 131-position Pomone retreat were 0.613 percentage points overall and 1.796 within a quarter. Both mirror poses repeated exactly. The two extra 25-position clipped-tree studies include a 13° turn. At the closest point a 0.6 mm move changed 1.624% and 1.112% of the crop at Britain and Pomone respectively. Keep checking fine movement at both collars.


Separate integrated feature reviews scored the standards 3.25 technical and 3.05 aesthetic, then 3.2 and 3.0 out of four. The second reviewer found a straight cluster across the centre of the crown and a narrow dark notch over the collar. The same reviewer found the lower British pot at 0.187% change on a small camera step against a 0.20% limit. Avoid increasing contrast without retesting. The Primavera lateral scored 3.15 and 2.95 in its independent geometry trial. These checks are local. They do not count as three complete scene rounds.

## Timing studies

A gallery pier hid the whole following grille on part of the diagonal. A candidate extending opaque rejection agreed with all 186 reference images and saved 198,438 triangles on average during the heavy section. Nevertheless GPU p95 moved from 13.72 to 13.81 ms in the alternating trial medians. One of four candidate runs missed the callback limit while the four controls passed. Keep it out. An earlier attempt to lower transom resolution introduced a reflection edge jump. Algebraic variants of the contact shader showed no repeatable benefit in opposite trial orders. Neither went into the build.

Chrome on Apple M5, 1925 × 1246. One isolated traversal per route on this build. No shader compilation during the walk.

| Route | Completed FPS | Callbacks over 25 ms | GPU p95 ms |
| --- | ---: | ---: | ---: |
| Under Pomone | 59.83 | 0 | 11.02 |
| Past Primavera | 59.80 | 0 | 13.38 |
| Pomone aisle | 59.81 | 0 | 13.57 |
| Backward from DELZA | 59.73 | 0 | 13.68 |
| Diagonal | 59.37 | 2 | 15.62 |
| Avenue | 59.83 | 0 | 13.98 |
| Crossing | 59.54 | 1 | 14.73 |
| River turn | 57.91 | 8 | 17.25 |
| Garden | 59.80 | 0 | 13.22 |

The river turn fails both callback and GPU limits. Seven events were in the first 700 ms and one in the next 700 ms. The earlier shipping trace had four in the opening window. At 1440 × 900 the shop approach with a single GPU query measured 9.78 ms median, 13.04 p95 and 59.67 completed FPS. Measured separately the scene and contact medians were 8.80 and 6.93 ms. Their budgets are 8 and 5. The median total of the pass queries was 17.69 against 16.7 ms. Keep both kinds of measurement. The flight in `npm run test:river` is a separate, straight route. Image, stability, reduced motion and freeze checks passed. The scene median of 10.53 ms missed the 10 ms cap and was still 10.01 on the first isolated replay.

The straight-flight order was prior, new, new, prior. Completion rates were 59.72, 59.79, 59.77 and 59.66 FPS. GPU pass sums were 16.16, 19.64, 18.38 and 17.80 ms. Only the first met all split-query limits. For the full-resolution turn the reverse order gave late callback counts of 3, 2, 3 and 2. Each version passed once out of two with the same settings. Neither result establishes that performance has been fixed. Further work should isolate scene draw and multisample resolve. Do not loosen any of the limits.
