# Each photograph takes the light traced for its own hour

24 December 2026 · Light

## Worked
- One look for the whole fair in `src/look.ts`, accepted by Simon from six views side by side (round 3): sun, sky, exposure rule, film. No tone, paint or wall is corrected for a single scene.
- The light of a photograph is traced ahead for each dot of its picture and laid on the scene's bare paint. The page's own picture of the bridge (A45530) and the river (A45420S) then looks like the traced study.
- Rays start from the dot that the page draws. Rays from the camera into the exported shapes miss the page's leaves and leave a ragged edge round everything near.
- Water, the far city, clipped balls and grass blades come ready lit from the page. The tool draws the paint a second time at half strength: what does not change is ready lit, and the plate carries a mark for it.
- Embree builds its tree at the first ray. With one ray before the workers are forked they share one tree: 4 GB instead of 13 for 85 million triangles, and faster.
- Direction and place of each dot read from the page's own drawing, grain and folds included, and the drawn dots added to the shapes as a mesh. Reliefs, ribbed plaster and lamp balls are modelled by the light again.
- Dividing out what a dot's direction and depth do to its light before the mean over neighbours, and putting it back after: shallow carving in shade stays readable.
- A dark joint one dot wide keeps two fifths of the light beside it. Dark scraps between dots that come ready lit, such as a beam behind a mirroring pane, come ready lit too.
- Blades of grass take the light of the ground they stand on. As leaves they gathered half of it from below the ground, and black specks lay on the lawn of A45551.
- Dots that are half dark glass and half the curtain before it stood as black strokes in two panes of A45553. They take three fifths of the light beside them now. The tracer's own change (85b15eb37) follows with the light of the other photographs.

## Did not work
- Directions from the exported shapes (live for half an hour in release 43): the frieze in A46160 went flat, black strokes stood in the panes and shutters of A45553, and the gable's edge was a dark stair. The export ends a hand earlier than the drawing there, and the ray went on into the house.
- Guessing what is ready lit from dots as bright as their paint: white specks ran over the walls wherever the light happened to be 1.
- Weighing neighbours against each dot's own first light while taking out the grain: a dot that no ray lit took nobody in and stayed black. Weigh against a first mean.
- Light traced from the shapes of a study branch, laid on the shapes of the live site: trees and climbers that stand elsewhere show as ghosts. Trace from what is live.
- Keeping one finished light instead of sky and sun apart: every change of the look would have meant packing all photographs again.

## Open
- The exposure rule for the walk is in `contact.ts` but off (`looked`), until the stored light of the walk reads the same look.

After release 43 two photographs went back to their computed light. Seen on the Mac with the traced light: at the Greek house (A45553) black dots and strokes stood in the panes of both upper windows, and at the foreign gallery (A46160) Bernard's dancers, the subject of the picture, were nearly gone: the light laid on the wall holds no folds of the relief. Their files stay in `public/light/plates` for the next try. Look at reliefs first there. Dark lines along the beams of A45530 are still open.
