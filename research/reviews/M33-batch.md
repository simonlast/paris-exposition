# Independent ten-view review

First look at the contact sheet in `.test/comparisons/survey.jpg`, then the full pairs in `.test/m32/registered/`. This judges the photographic impression from each station. A passing outline score can coexist with a conspicuously artificial image.

**The most repeatable problem is material separation.** Each detailed object can look convincing alone but its surroundings read as a different world. The clearest example is the yellow-brown apron at four pavilions. A viewer crosses the river and changes season and sees almost exactly the same coarse tan field under unlike walls. It flattens the foot of the building and makes pots and seats look set down on a tabletop. The photographs have some very warm plaster and cool skies, yet the paving is consistently less warm than adjacent plaster. Reverse that material bias before trying to deepen all shadows. The independent shop street is a useful control.

| View | Geometry and registration /4 | Photographic impression /4 | Main visible cue |
|---|---:|---:|---|
| A47195 L’Acropole | 3 | 2.5 | Accurate fan of cases, but chalky shallow crest, glass and pale plinths read separately. The plate has broad street reflections right through the lower storey. |
| A45530 DELZA | 2.5 | 2.5 | Disc and jambs read at first glance. The entire right street quickly turns into identical opaque openings. Black and ochre overhead panels are unusually uniform. |
| A47154 Lina | 2.5 | 2 | Strong projecting coffer shadows and bright cloud break on a muted October plate. The shifted, occluded horse and partly empty neighbours are structural issues. |
| 751 Rol | 3 | 2.5 | Convincing abutment at distance. Bright outlines, dark balustrade and depth of the shade under the span still separate differently. Empty foreground and incomplete far shopfronts are conspicuous. |
| A73764X Invalides | 2 | 2 | The broad quiet river in the photo reads as broken dark ripples in the model. Far buildings and open river under the arch differ considerably. |
| A47102S Primavera | 3 | 2.5 | Cap reads very well. Foreground is a yellow mat of similar value across the width. Granite-coloured walls and the bright neutral ground are more separated in the source. |
| A47152S Pomone | 3 | 2.5 | Strong relief registration, dark patterned steps and grey-brown forecourt. The source grille flashes against dark glazing and its outer stairs blend more into the court. |
| A45587S Pomone garden | 3 | 2 | Bright right urn merges with bright tread and wall. In the plate it is a dark silhouette against the terrace. This needs a local light or material experiment. |
| A45534 Britain | 3 | 2.5 | Carefully registered caster shadow. Yellow paving under a luminous wall, simplified seats and missing distant context weaken the illusion. |
| A45536 Britain side | 3 | 2.5 | Convincing curves, lettering and mast placement. Pavement to plaster relationship reverses again. Thin shadows and simplified structures behind the right shoulder remain visible. |

These are provisional visual scores. Geometry includes viewpoint and completeness. Appearance means credible light and material relationships at the paired size. Four would be indistinguishable at this scale. The bridge pair predates the latest support changes.

## Falsifiable shared change

For a full pair resized to 900 × 344, subtract the adjacent wall median R−B from that of open foreground paving in each half. At Britain front, side, Primavera and Pomone front this gives about −5, −11, −13 and −1 codes on the plates vs +19, +21, +18 and +20 on screen. The same comparison at Lina gives −10 vs −8. The sign reversal is robust to normalising by each patch's green level. Britain is one site, so give each of its views half a vote. Absolute RGB or contrast of an aged autochrome cannot establish stone colour.

The engine already has the needed variation and contact lighting. `groundBox` supplies a strongly warm instance multiplier 0xd8c6a8 to an already warm 0xdad2c0 mineral bank in `renderer/mineral.ts`. The product in linear light encodes as sRGB 184/163/125. Neutralise the redundant tint while preserving luminance. Test the two isolated `landscape.ts` variants and measurement procedure in `.test/m34/bank/`. No camera-specific grades, new samples, overlaid dirt, extra draw or shadow update. Preserve the photographed daylight of the British triangular shadow. Recheck the upper approach boundary, the diagonal southeast return and water reflections in motion.

The next separate study would be occlusion of garden ceramics. The right urn against the adjacent upper landing is about −104 luma codes on the plate vs −39 rendered. Test actual shell normals, occlusion and reflected sky there before touching the garden exposure. A shifted mast or changed ground cannot account for this difference. The river needs its own roughness and reflected-sky study. Lifting haze or tinting the entire scene would also undo the Lina control.

## Constraints from the log

The tree-light trials already found that scaling shade across open paving darkened too much of the foreground. The approach must retain the measured pot and trunk contact and bright plaza beyond. The vault light revisions tied paving bounce to a specific lower aperture. Do not change the lower quay albedo or the vault integration. The visibility volume bakes static occluders, whereas plant crowns have their own porous model. Expanding the contact radius to compensate for missing scenery would cost frame time on passes already near budget. The archive pairs are controls for the reconstruction, not an instruction to copy film borders, bloom, plate grain or faded emulsion into the summer walk.
