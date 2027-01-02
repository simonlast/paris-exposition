# A pool's mirror leaves the leaves within reach alone

27 December 2026 · Make trees and walking faster

Simon, 27 December 2026: "let's be ambitious and get things buttery smooth". Whoever stops by the pool in Moser's garden gets a true mirror in the water, made over many pictures. On the live page each of them took much longer than a picture while walking.

## Found

A mirror is drawn from the visitor's own image under the water. For it all plants were put out for an eye three metres lower, and then again for the visitor. No leaf is within reach of the image, so all leaves within the visitor's reach were thrown away. For the visitor, who now seemed to have leapt three metres, all 900 were made anew at once and sent to the card. In 9 s by the hedge: 32 mirrors, 28,800 leaves made, none of them new. The sides of the surroundings had been mended on 24 December, the mirrors not (see "Plants set out for two eyes").

## Changed

- `plant` in `src/renderer/around.ts` has to be told which picture it is for, `side` or `mirror`, so it can't be forgotten.
- For a mirror the beds, the lawns and the leaves within reach stay as they are for the visitor. The image is as far from each blade on the ground as the visitor is.
- Trees keep the order for a mirror beside that of the visitor, as they do for a side.

On the live page with the change put in, standing by the hedge, in a container: 28,800 to 0 leaves made, all work of the page 49.5 to 41.4 ms a picture on average, clearing away memory 3.6 to 0.7. The work fell on 32 of the 147 pictures, so each of those is some 37 ms shorter there. A Mac is four to five times as fast.

## Open

- The look of the water at rest, and the times, on the Mac mini.
