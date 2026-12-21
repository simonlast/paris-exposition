# Summer afternoon · shared materials and light

[Atlas](README.md) · [Sun calculation and material sources](../bridge.md) · [Feedback M01–M03, F01 and H07–H11](../../FEEDBACK.md)

## Evidence and interpretation

Walking uses 18 June 1925 at 18:30 local summer time. The estimated sun is 20.8° high, azimuth 282.1° true. The date comes from [A45530](../../public/photos/full/A45530.jpg). The hour, warmth, visibility and breeze are art direction. Separate archive exposures use other dates and lighting. The autochromes are useful for relative values and silhouettes but cannot supply calibrated albedo. Do not add grain from a plate to the material.

For canopy structure compare [A73764X](../../public/photos/full/A73764X.jpg), [A47102S](../../public/photos/full/A47102S.jpg), [A47152S](../../public/photos/full/A47152S.jpg), [A45587S](../../public/photos/full/A45587S.jpg) and [A45534](../../public/photos/full/A45534.jpg). Distinguish avenue trees, clipped standards, trailing vines, roof baskets and flower beds. A missing building can expose trees that should be hidden. Avoid tuning the canopy to disguise a missing façade.

## In the simulation

[Sky](../../src/renderer/sky.ts) · [Haze](../../src/renderer/air.ts) · [Water](../../src/renderer/river.ts) · [Trees](../../src/foliage.ts) · [Clipped crowns](../../src/clippedCrown.ts) · [Paving](../../src/ground.ts) · [Material response](../../src/renderer/mineral.ts)

### Vegetation experiments

[M52 measurements and reproduction](../reviews/M52-trees.md) · [ambientCG Leaf Set 024](https://ambientcg.com/view?id=LeafSet024) · [Scan preparation](../../tools/leaves.py). The two finer sprays use nine real leaf scans with inferred orientation and spacing. The main silhouette and bark remain procedural. The plate evidence supports varied overlapping fans, without identifying an individual species.

[M53 lower branches](../reviews/M53-shoots.md) use the same nine scans on individual blades. Short shoots beneath the crown are a visual inference from leaf habit. The photos do not identify species or exact twig locations. Judge the silhouette separately from the under-tree view.

[Epic’s Nanite Foliage overview](https://dev.epicgames.com/documentation/unreal-engine/nanite-foliage) describes instanced geometry, distant voxel representations and hierarchical wind. [SpeedTree’s runtime LOD guide](https://docs.unity.com/en-us/speedtree-runtime-sdk/10/level-of-detail) describes distance transitions. These are engineering references. Neither system runs in this WebGL project.

Test separately how the crown branches, how light transmits through individual leaves, and whether distant filtering preserves the projected amount of canopy as the camera moves. Avoid scaling up identical quads to cover holes. Keep stable attachments from wood to stem to leaf. Check overlapping transparent fragments, shadow coverage and actual GPU time before trading geometry for cutouts. Record failed trials even when one view improves.

Use the same sky and crown regions for each trial. Compare bright gaps relative to local sky and canopy after equal blur, then examine the silhouette, clump spacing and near-leaf shape at full resolution. A bright fraction can match despite a repeated triangular gap. Inspect in motion for disappearing edges, synchronized wind and distant shimmer.

### Material condition

For the [fresh finishes study](../../PLAN.md), compare Britain's front with its return before changing the district. The temporary pavilions should read as recently completed. Resolve the material, thickness, grain, joints and edge light first. Do not infer dirt from a dark recess alone. A high-frequency mark repeated at exactly the same scale on every surface is unlikely to be wear. Keep the masonry of the permanent bridge independent. Conditions inferred from a single early colour process have lower confidence than shapes repeated across exposures.

On the Seine, Rol 751 constrains the pattern and brightness of broken reflections. A73764X is a second control for the apparent colour under different light. An olive sediment tint is an artistic interpretation pending those checks.

### Lower crown and Seine skyline

[Upstream trees](../foliage/upstream.md) records the two peaks and local openings visible in [A73764X](../../public/photos/full/A73764X.jpg). Ten existing trees give a plausible alignment. Heights and orientation are fitted estimates. The [M54 near study](../reviews/M54-canopy.md) uses [Bark Brown 02](https://polyhaven.com/a/bark_brown_02) by Rob Tuytel, CC0, for a surface model. The photograph does not resolve species or bark. Check leaf bases, forks in silhouette, backlit colour and the shadow beneath each crown independently of the skyline score.

### Foliage at different distances

[Garden branch survey](../foliage/upperSprays.md) and [underside lighting](../foliage/sky-response.md) compare the same form over Pomone, at the Primavera dome and in the distant Seine view. The garden gives the clearest separation of darker interior and lit fringe. The river is a control for excessive darkening.

[Close growth and clipped courtyard trees](../reviews/M55-growth.md) compares the garden, the two Primavera regions, the upstream skyline and three views of potted trees. Compare crown openness separately from the colour contrast to sky. The historical emulsions and processing make exact RGB values unreliable. Branch arrangements, leaf curvature and cuticle response are inferred. No plate establishes the distribution of individual leaves.

[Lower branches in summer](../reviews/M59-sciences.md) · The canopy outline and distribution of openings can be judged on the plates. At eye height the placement of each fork, leaf fold and vein is inferred. Separate the terminal shoots along their woody support. Preserve the physical junction when the detailed shoots retire. Test the foliage against sky, tile and a shaded wall before changing material response. The Leaf Set 024 colour experiment had little visible effect once the leaves were filtered at walking distance.

The [CC0 Leaf Set 024](https://ambientcg.com/view?id=LeafSet024) 2K PNG package provides colour, opacity, NormalGL and roughness. Run `.venv/bin/python tools/foliage.py path/to/LeafSet024_2K-PNG.zip` from the root. The importer checks the archive hash. The [surface review](../reviews/M59-sciences.md) distinguishes the measured source from response adjustments in the renderer.

### Reading the trees

The original views constrain crown boundaries, gaps and clear trunk height more reliably than species, individual leaves or their green hue. The [M60 walking study](../reviews/M60-doors-and-trees.md) separates changing visibility from true motion. The broadleaf scans provide material detail only. They do not identify the actual 1925 plantings. In A45587S the model leaves one large opening where smaller breaks in overlapping growth are visible. Keep that discrepancy separate from the matched general height and the shadow colour.

The [fork above Pomone](../foliage/leader.md) affects the Primavera silhouette too. In [M63](../reviews/M63-crowns-and-casts.md), movement controls cover both a short step and the accumulated change along the entire approach. The main crown now stays at fixed coverage. Extra near twigs still change with range.

[Approach and retreat](../foliage/approach.md) traces the remaining change to the individual twigs. The ten courtyard trees now keep their full shoots and the other 500 use fixed drooping clusters. The sky openings over the roof and depth of the interior shade are separate issues.
