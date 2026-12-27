# Brick by brick at Roubaix, and the window of fans

23 December 2026 · south esplanade · materials

Third round on A45557S. The marble before it is in [its own note](2026-12-23-waxed-marble.md).

## Worked

- **Brick without a picture.** `src/renderer/brick.ts` draws each brick from its place in the world: a colour from the kiln, grain from the stone scan, a slight tilt, joints that lie back in the shade of the brick above. It closes to one tone from afar, and a wall needs one rectangle where it had many. `courses` in `src/south/lifts.ts` gives it to Roubaix. Any wall whose picture holds only brick can take it with `brickMaterial`.
- The white courses of Roubaix have slow grey stretches (`weathered`).
- **The window beside the first court.** A46158S shows inlaid fans of fine lines, small arcs, a chevron and two mottled panels where the scene repeated the flower mosaic of another window. Traced as shares of the panel and built as thin strips, `fanLines` in `src/south/galleryWall.ts`. The slabs beside it are pale and quiet there, no longer the eyed onyx.
- **Plinth and frieze are the stone of the pillars** (A46158S).
- **A red breccia with many tones.** `breccia` in `src/south/galleryPolish.ts` lays three sizes of the marble scan over each other: a dark ground from black to red brown, pieces from brown to cream with a paler heart, white threads, thick in one place and thin in the next. On the pillars the picture lifted from the plates still decides where the pieces lie. A third blind judge preferred it at the pillar (85 %) and at the wall (90 %).

## Did not work

- One threshold between dark and pale, however fine its edge: two judges in a row called it a camouflage print. Stone needs tones within each piece.
- The same cut on both faces of a post: chevrons folded round the corner. The faces are taken from different places now.
- The plinth from the pillars' picture laid on its side: long drops, all running the same way.
- Its pale pieces from one threshold at the middle of the scan: a net of worms. The scan's fleck channel is bright nearly everywhere, so the threshold sits low and the grit shifts it.
- White marble inside the fans: paper umbrellas. In the plate they are hardly paler than the ground.
- Dark bricks one in seven with strong contrast: a patchwork. The plates show close tones.
- One blur for both directions of the wall. Seen from the side its joints went first and the bricks ran into long planks; a blind judge preferred the old picture. The blur is taken along and across the courses apart now.
- Dark mortar and warm brick, the same judge: orange laminate. A46211S has grey tan brick with paler joints.
- Choosing brick by its place in the picture without a margin: white threads at the seams between sheets.

## Judged

Three fresh blind judges against da73d8a3b. First: brick worse than before, plinth better. Second: ahead in the photograph's view and at the chairs. Third (f16df26c0, with the light of release 35): ahead on foot in all four views, behind in A45557S, 2.5 against 2, because the floor under the roof went nearly black. All still say "plainly a render"; they hesitated only over the near gravel, the lower pillar with its paving, and the inlaid lady.

## Inferred

- Each brick's own tone, the grime on the white courses, and the left third of the window of fans, which the frame hides in part and which repeats the right.

## Open

- Named most by all three: nothing polished reflects anything clearly, things barely touch the ground, white pavilions look like plaster models.
- Not timed: the brick reads the scan twice a pixel, the breccia three times.
- The first pillar of A46160 is blurred from close by.

## Also

- Place Clichy: the fine scratches over the corner window were the plaster grain of the dark board behind the glass. It is a plain dull sheet now (`src/clichy.ts`). When glass looks scratched, look at what stands behind it first.
- The white nude on the lawn can't be the figure mirrored in that window in A45499S: from the photographer's place the pane, turned 45°, looks west along z 195 to 199, and the nude stands at z 205.

## After release 36: carved steps, slates and the sheen of the wall

- A fourth blind judge preferred the new version at the pillar (75 %) and the wall (80 %), but the old one in A45557S (gap 2.5 against 2). Black squiggles on Roubaix's steps and rings on the slate roof behind it were to blame.
- The steps of Roubaix (`tulips.ts`): the forms stand out 0.62 times as far, and their hollows are pale. In A45557S and A46211S they are a fine drawing on a white stone. Close up they were right before; from 25 m each hollow had run into a black stroke. Look at a carving at the size it has in the photograph, too.
- Slates laid one by one (`coursed` in `kit.ts` and `paintedStone.ts`): where a course is finer than a pixel, its paint melts into the mean. The tail of a slate is lit as its face. Any shape whose name begins `coursed` gets this.
- The polished wall (`galleryPolish.ts`) threw the sunlit brick back as a flat sandy band. A45557S shows a dark wall with a dull sheen, so at a glancing angle it now mirrors 0.4 of a clean polish, with a softer edge. The posts keep theirs.
- Open: the road farther off is 0.09 where the plate has 0.26 (light). A polished stone with a clear reflection is still missed by judges on foot.

## The colour of shade, and pillars from afar

- Measuring red over blue in linear light, place by place, found what no judge had named: in the sun we agreed with A45557S, in the shade ours was brown (back wall 2.67 against 0.94, ceiling 1.98 against 1.06). The light thread made the traced light cooler. The marble of the wall was too brown as well and is now nearly grey.
- `breccia` gives back the spread that averaging takes away, so the pillars keep pale specks from any distance. The first try, white on black, was right in A45557S and far too hard in A46158S. Check a stone against both a dark and a bright plate.
- The roof edge has its string of lamps (galleries thread), and the roof behind it is lower.
- The uneven lie of the gravel is held at rest, because it took 117 ms a frame at the avenue's end.
- Sixth blind judge: the new version ahead in all five views (photograph 80 %, pillar 80, wall 75, chair 70, out 60), gap 2 against 2.5. Still a render at a second look. Named first: stone without a clear polish, stamped carving on the gable, a blank kiosk with a ragged edge, white pavilions like plaster models, a road smoother than the gravel of the plate.

## A true polish

- The street worked out for the polished stone (`galleryPolish.ts`) was never seen clearly, because the traced light of the porch multiplied it afterwards: dim, and the colour of sand. It is now added last (`streetSeen`). The pavilions stand silvery in the wall and along the pillars, under the dark line of the eave, as in A45594S and A45595S.
- A strip of pale sky stands between the fronts and the eave. The fronts help themselves to less skylight when the sun is on them, so A45557S keeps a dull sheen.
- The mirror follows the flat face more than the waves of the polish. At a glance the waves tore the far picture into black specks.
- The seventh judge found a cool film over the pillars of A46158S: too much polish where one looks straight at the stone. Base shine is now that of real stone (about 4 %).
- Eighth blind judge, against 641225a05: ahead in A45594S (95 %) and A45557S (75 %, gap 2 against 2.5), level at the pillar and the wall on foot, just behind in A46158S (60 %, both 2.5), where wall and ceiling are now a little cold.
- Still named: the reflection is an even veil without the statue or anything one can recognise, the marble pictures are soft, bench and fence of A46158S are dark where the plate has them pale.
- Not faults: the "ragged kiosk" beside the chairs is Nancy's corner cut by the frame, and the steps of Roubaix do alternate between two carvings (A46211S).
