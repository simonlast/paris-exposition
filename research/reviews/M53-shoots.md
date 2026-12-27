# Looking up through the summer canopy · M53

[Open issue F01](../../docs/feedback.md) · [Previous study and CC0 sources](M52-trees.md) · [Shoots](../../src/treeShoots.ts) · [Packing](../../src/plants/treeGeometry.ts) · [Selection](../../src/plants/foliage.ts)

The low view looking back across Pomone exposed flat, disconnected-looking fans against the sky. A high-resolution leaf texture could still turn into a line when seen from below. The objective here is physical separation at the bottom of the crown while retaining the skyline measured in M52.

## Evidence and limits

The four photographic regions in [the canopy study](../foliage/light.py) constrain massing, contrast and holes. None resolves the order of leaves on a single twig. The three shoot shapes, spacing, leaf colours and orientation are inferred summer growth. The source of the nine blade masks is [ambientCG Leaf Set 024](https://ambientcg.com/view?id=LeafSet024). Regenerate both textures with the same checked archive and command as M52. The extra 512² PNG is 48,129 bytes. It adds about 1.33 MiB decoded with RGBA mip levels.

A shoot has a tapered central stem, 13 laterals, 39 small offshoots and curved, individually angled leaves. Each blade is fixed at the petiole. The source sprays shrink about their own stalks, with area changing gradually. The detailed branches keep their form to 9.4 m, then shrink to zero at 16 m. The tree remains at its original world transform for shadows and reflections. Each camera without the near layer sees the full permanent sprays even immediately after a close camera pass. These coarser shadows and reflections do not reproduce the outline of every individual leaf.

Three dynamic instance batches share geometry across the district. A census found 15,788 attachment points and a maximum lateral reach of 5.897 m. Covering every possible eye by a 2 m lattice and inflating the query radius by √2 m bounds the three counts at 102, 101 and 100. Capacity is 128 each. Keep testing this against the actual scene when adding trees.

## Adversarial checks

- The initial versions exposed a few cards with small gaps at the stalk and let the full crown contract in mirrors missing the detailed layer. Repositioned the scanned blade bases, checked each wood segment and tested the mirror before and after the main eye. With wind frozen or moving, both mirror masks match the full-crown control exactly. Deliberately contracting without the detailed layer changes over 30,000 pixels in each case.
- With hard cutouts a 0.6 mm strafe changed 0.392% of the overhead crop by over 22 green levels. Mapping blade alpha to sample coverage brought it down to 0.356%. The M52 mean was 0.273%. Increased edge activity remains a cost. An identical pose and wind time reproduced every channel on all 18 samples.
- Two reviewers independently picked out residual sheets below the leader, most visible toward the bottom right of the close views. Other issues include the sharp exposed elbows, an umbrella-like pendant and stretched bark grain. Close-view technical / aesthetic judgements were 3.0 / 2.75 and 3.25 / 3.0. These are component reviews. All ten scene gates remain open.
- The four crop measurements match M52 at reported precision. The rendered halves of all ten pairs were unchanged. The benefit is close to the trees. Distant clumping, excess blue sky inside the river trees, the Primavera crown interior and clipped standards still need independent work.

## Reproduction

From the repository root on the M5, run timing commands with the GPU idle. The two new routes use normal keyboard input for 4.2 s and a 1.62 m eye.

```sh
npm run check
npm run test:canopy
.venv/bin/python research/foliage/light.py .test/canopy
npm run test:visibility
node tests/plateDepth.mjs
PYTHON=.venv/bin/python node tools/probe.mjs --check
npm run perf:m5 -- canopy
npm run perf:m5
```

## Visibility work

On the first M5 sweep the diagonal departure from DELZA missed its motion limit with 14 late callbacks. A whole fixed batch outside a mirror was still reaching sorting and submission before the existing last-instance test could skip it. Conservative union boxes now exclude these fixed objects separately for each camera and restore their visibility even after a failed draw. A pending shadow pass bypasses this early step. Deforming leaves and wire are excluded. The visibility suite compared the guarded and unguarded render over 96 views and sun passes with zero mismatches.

The first pass with this change in the main eye and shop glass saved 230 p95 calls on the diagonal (837 to 607) and 198 on the avenue (846 to 648). Both close walks completed at 59.8 fps with zero late callbacks before and after the change. The avenue and river still missed their pacing gates. City construction took 104.5 and 100.4 ms in the two bundled trials. Added the same early test for the reflection in the Seine including the existing deck occlusion proof.

Final sweep, Chrome 159 on the M5 with a 1925 × 1246 drawing buffer. Each row is a single 4.2 s stress route. The routes use independent browser pages.

| Route | Completed fps | Late callbacks | GPU p95 ms | Calls p95 |
|---|---:|---:|---:|---:|
| Under Pomone | 59.82 | 0 | 13.97 | 24 |
| Past Primavera | 59.84 | 0 | 12.56 | 33 |
| DELZA backwards | 59.78 | 0 | 15.13 | 467 |
| DELZA diagonal | 59.81 | 0 | 14.04 | 570 |
| Avenue | 58.63 | 5 | 14.75 | 648 |
| Crossing | 59.79 | 0 | 13.27 | 618 |
| River | 57.73 | 7 | 18.18 | 889 |
| Garden | 59.59 | 1 | 13.38 | 246 |

The avenue and river missed the two-late-callback gate. The river also missed the 16.67 ms GPU target. City construction took 100.7 ms and 101.3 ms with iron wait in the separate startup test. Both exceed 100 ms. Keep the performance review open.
