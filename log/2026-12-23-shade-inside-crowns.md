# Crowns lie in the traced shade, and trunks are dark

## Worked

- Walls and ground take their shade from the traced light volume, but leaves still used the older sky light, which never knew that a grove shades itself. So crowns glowed before dark fronts. Leaves now read the same volume, 2.5 m outside their crown, because the probes stand inside the crown too (`lightAround` in `src/renderer/bounce.ts`, `src/renderer/shelter.ts`).
- Median brightness of the crowns against the stone beside them, plate, before, now: Monaco (A45403) .16, .64, .16 at the left and .09, .54, .14 at the right. Limoges (A45563S) .10, .20, .10. Alsace (A48013) .08, .10, .08. Main gate (A46137S) .20, .10, .10.
- Shaded leaves are two fifths greyer. In A45691 green over blue is 1.17 in the plate and was 2.5 in ours.
- Leaves seen from below let the sky through. Under a grove they now do so only as far as the sky is open there.
- A photograph with a very strong fill for its stone, 4.6 to 5.7 times the sky of the walk and more, no longer fills up its leaves and trunks. Only about fifteen photographs reach that.
- Bark is a little over half as bright. It was .059 against .022 in the plate of A48000.
- The cost is one more read of a small 3D picture for each pixel of a leaf.
- Clusters: `int(bunchAt+.5)` rounded up from tree 2048 on, and a leaf read from past the end drew two wedges across the sky at (0, -300) and (0, -140). It is `int(bunchAt)` now, and more than 4096 trees of one form stop with an error.

## Did not work

- Reading the light at the leaf itself: trees in the open turned black, to their tops.
- Reducing the light by the photograph's fill step by step from the walk's strength: ordinary photographs have 2 to 4.6 times the sky of the walk, and the gate, Alsace and Limoges came out at less than half their plates.

## Open

- The main gate (A46137S) is still half as bright as its plate.
- The toy village lies outside the traced volume. Its leaves take the old light at 0.6 of its strength.
- Frame time on the Mac mini.
