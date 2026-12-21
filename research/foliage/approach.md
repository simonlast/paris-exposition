# Crown stability during approach and retreat

An earlier test bounded the exchange of covered samples every 25 cm. That allowed small changes to accumulate across an entire approach. With no wind and a fixed orthographic view, the maximum endpoint exchange across three forms and four azimuths reached 15.932% in 2–21 m and 12.030% in 21–51 m. The distant change included a whole layer retiring around 48 m. The original CPU test required that loss. It now checks the exact positions retained through 465 m and disallows off-screen submissions.

## Trials

* T fixed coverage on the existing branches and kept the closest blades at 86% scale, still retiring individual groups within 10 or 16 m. Peak endpoint exchange fell to 5.010% near and 0% far. Decreasing leaf size further reached 3.664% but failed the 1 cm walking test. Keeping the fully articulated branches on every tree would add 8.86 million triangles in one river view.
* P permanently assigned the complete blade meshes to the ten planted trees beside Pomone, Primavera and Britain. The other 500 trees kept their two permanent spray layers. The low fork of a quay tree looked conspicuously bare in this trial.
* Q and Y selected a few individual shoots for low trees. This recovered one or two joints close to the viewer but added about 160,000 extra triangles on the river and left other branches thin.
* Z keeps P's garden treatment and gives each massed tree fixed, folded sprays below the main canopy. Place the base on a low woody joint or partway along the actual terminal pin. Let the strands droop and turn in different planes. These lateral sprays take four triangles each. The angle, width and density are visual estimates. The plates constrain crown mass and some openings. Individual leaves are estimates. The group uses the ordinary prefix of the existing instance buffer. Frustum checks include the entire spray and a wind margin. New geometry does not enter mirrored passes or the shadow map. Established cutout casters and mirror coverage remain in place.

## Checks

Run from the project root.

```sh
node --test tests/{foliage,gardenCanopy,quayTrees,treeLeader,treeShoots,upperSprays}.test.mjs
node tools/geometry.mjs
QA_DIR=.test/trees/stability node tests/treeStability.mjs
QA_DIR=.test/trees/crops node tests/canopy.mjs
node tests/treeMirror.mjs
python3 research/foliage/light.py .test/trees/crops
python3 research/foliage/islands.py .test/trees/crops
```

Z yielded zero changes in all 48 fixed-projection sweeps. The control with real perspective had peak exchanges of 15.73–27.46% near and 0.49–0.85% far. Comparing that moving camera with its distance input frozen isolated zero additional exchange. The 131-sample retreat showed a maximum 1.059 percentage point change over 10 cm across the aperture, 1.629 in any quarter. All eight local jitter and wind checks passed. Both mirror repeats retained identical coverage. The CPU census located 602 detailed shoots on the ten garden trees within 0.1 mm of their measured geometry roots. The offline memory check reported 62,820,546 bytes retained, 61,846,446 bytes uploaded, 15,566,070 intermediate bytes on this assembly.

The four plate comparisons still show a closed left shoulder near the gallery. At the middle threshold the garden core shows 6.53% sky vs 14.62% photographed, Primavera entrance 7.22 vs 7.66%, dome 4.47 vs 1.27%, river 4.73 vs 5.19%. Weakening all low leaves failed walking checks without materially improving the plate. Preserve the measured silhouette and target upper lateral shapes separately. Ordinary foreground sprays can read flatter and less individually articulated than T very close to the viewer, especially where viewed edge-on. The temporal improvement does not establish identical appearance in changing wind, lighting or perspective.

## Cost

Using 17 untimed camera samples per route at 672 × 430, Z over T added up to 7 selected foliage draws. Maximum additional selected triangles were 418,840 on avenue, 351,032 on Britain, 82,132 on the river, 49,696 at Primavera, 24,256 at Pomone, 19,312 crossing the bridge and 15,180 in the garden. These differences measure submitted foliage layers in the primary eye, not complete frame counts. Retest the full frame and moving workload with the production build. Historical exposure and the spacing of leaves beneath the crowns remain uncertain.

## Close review

I made this study. The following four-point grades apply only to tree behaviour and visible foliage in the sampled views.

| Variant | Stability and support | Appearance | Limiting view |
|---|---:|---:|---|
| Original moving layers | 1.6 | 2.6 | Detailed close leaves, conspicuous losses on retreat |
| T | 2.9 | 3.05 | Strongest individual blade edges on the quay, some fine clusters still vanish |
| P | 3.4 | 2.55 | Excellent garden continuity, ordinary branches too bare below the crown |
| Z | 3.7 | 2.95 | Convincing lower clusters on approach, a few dark overlapping edges on the north bank |

Wind, filtered atlas coverage, perspective and day lighting can still change the image. No distance or screen-size rule now replaces or removes any twig. The only per-frame geometry decision is whether a padded bound intersects the eye frustum. Mirror passes use the permanent layer, so additional low twigs in the direct view will not have one-for-one reflections or shadows. That asymmetry was present before Z. The mirror control checks repeatability before and after viewing a tree, not physical parity between a direct view and a reflection.

Next check the alignment of the low secondary sprays with the splayed arm above the quay. Keep their roots fixed, stagger direction and shorten repeated diagonal edges where a glancing camera exposes the folded planes. Recheck overhead and river views before changing overall density. Preserve the two different real planting groups and rerun the mixed-site prefix check whenever sorting instance matrices changes.

The measurements here are from Z before consolidating the two identical detailed-leaf programs. The follow-up changes a CPU test tag from a shader define to a mesh name and shares one leaf material. For timings of the integrated version see [M64](../reviews/M64-pomone.md).
