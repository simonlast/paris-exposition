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
- Only two leaves in three of our crowded crowns shade each other in the trace, and light that came through a leaf is greener. Crowns seen from below are a deep green now instead of nearly black (A46147S, A46201, A46192S).
- Dots that are half dark glass and half the curtain before it stood as black strokes in two panes of A45553. They take three fifths of the light beside them now (`rims`). A hair between two walls, through which a dot saw the dark inside, takes the walls' distance (`cracks`).
- Old leaded glass spreads the sun by some four degrees and keeps a fifth of it. The patch on the painting of the Polish hall (A45684S) then lies as in the photograph. Sharp sun had drawn the net of the bars and burnt it white.
- Hairs between slabs of the Dutch paving showed the night below as black dashes. They take the light beside them (`seams`).
- Grain in rooms and covered walks: every dot is traced twice with rays of its own, and the difference tells how much of it is chance. Neighbours that differ by no more than that count as alike, so grain goes and shade stays. A covered walk gets twice the rays, a room four times.
- Statues, the city's houses and the trees at the edges of the fair now throw shade in the trace. The export had left them out (`tools/exportBounce.js`, found by the walking light thread).
- One rule more in the shared exposure (`print` in `src/look.ts`): a photograph without sky is printed until its palest eighth is pale. The painted court (A46179S, A47131S) and the Lalique hall (A46182S) had come out like dusk. In the eleven such photographs of the first 97 the middle tone goes from .37 of white to .55, against .56 in the plates, and the palest eighth from .52 to .71, against .74.
- Dots that a stretch of kerb or a joint closes in from behind by less than half a metre got no light at all and stood as black strips (753). They start again from outside that surface.
- The bridge's four pylons came out ready lit and kept the old light: a local `smoke` in the soot of `src/pylon.ts` hid the shared `smoke` that asks for bare paint. A finish must not name anything of its own `smoke`.
- A hosted Mac now and then hands out an empty drawing (6 of some 280). The tool throws it away and `--missing` draws it again.
- Haze lies low: the haze of a photograph is now its mean on the way from the lens to the ground, thinned to a third 250 m up. Taken from 660 m with the haze of the street, D-117_0035 was a blue veil.
- One Mac had drawn its 23 photographs before the scene was whole: bare trees, no walls on Italy's pavilion. The light of such a drawing is useless. Those were drawn again in a container. Look at every sheet of drawings before tracing.
- The red that marks a shallow basin in `src/south/pondWater.ts` came out as paint, and the fountain of A46722S looked full of earth. Water now hands out a dark paint, and the picture shows the drawn water there.
- Parasols are cloth and let light through. As solid shapes they had black blotches below (A47095). In the scene of 24 December they were marked by hand; `tools/exportBounce.js` now goes by the name of the shape, which no export has tried yet.
- Italy's hall (A47910) keeps the light of `src/italy/hallLight.ts`: its painted windows shine by themselves there, and in the trace they are walls.
- Measured over 67 photographs with leaves: walls and ground have the same middle tone as in the plates (.56 and .57), leaves are darker than there (.20 against .37), as haze and faded plates lift them. So leaves need no darkening.
- The scene for the trace holds beds and hedges as the coarse copies the page draws from afar. In A45406S one fan of five coarse leaves hung a hand above the rim of the basin, where the page draws nothing, and threw five green triangles on it. `shown_through` in `trace.py` drops coarse leaves that stand where the picture sees something further off. 28 photographs have such leaves close by; in the other 27 no loose shade was to be seen, but all get lighter plants at the next trace.
- Leaves are made smaller from the point where their triangles meet, so the shade of one leaf looks like a leaf and not like loose triangles.
- The mist of A45406S (`mist` in `src/parisLight.ts`) had been lost with its own light. It is part of the weather now.
- Skies measured beside 136 plates: 18 of 255 too dark, except under full cloud, where they fit. The sheet lifts them. Ground and walls had the tone of the plates (124 against 130).
- Batch E gave the Japanese house new shapes: A45712S, A46150S, A47063S, A47136S and CNAM-II-82 are drawn and traced again on them. The others follow.
- City houses with detailed fronts were only roofs in the scene of the trace, and the sun shone through them. The fronts are in it now, so all photographs are traced again.

## Did not work

- Drawing the photographs in software on GitHub's machines: half an hour for each, where a container here takes 4 to 10 minutes. Hosted Macs draw them now.
- Lifting leaves further, by half again for the light on their backs: beside the ground of A46201 the crowns came out five times brighter than in the photograph.
- Directions from the exported shapes (live for half an hour in release 43): the frieze in A46160 went flat, black strokes stood in the panes and shutters of A45553, and the gable's edge was a dark stair. The export ends a hand earlier than the drawing there, and the ray went on into the house.
- Guessing what is ready lit from dots as bright as their paint: white specks ran over the walls wherever the light happened to be 1.
- Weighing neighbours against each dot's own first light while taking out the grain: a dot that no ray lit took nobody in and stayed black. Weigh against a first mean.
- Light traced from the shapes of a study branch, laid on the shapes of the live site: trees and climbers that stand elsewhere show as ghosts. Trace from what is live.
- Keeping one finished light instead of sky and sun apart: every change of the look would have meant packing all photographs again.
- The same print rule for every photograph: streets with sky, such as A48000, burnt out. The sky and patches of sun hold it down.

## Open

- The exposure rule for the walk is in `contact.ts` but off (`looked`), until the stored light of the walk reads the same look.

The two photographs taken back after release 43 (A45553, A46160) have mended light and are in the list again. Whoever joins branches: a removal on one side wins silently over a mend on the other, so look at `src/lightPlates.json` after joining.
