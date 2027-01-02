# What sharpens is kept apart in the recording

27 December 2026 · Make trees and walking faster

Simon, 27 December 2026: "buttery smooth as well as looking extremely high quality and with no loading jitter".

## Found

On the Mac mini the page works 16 ms on each picture for some fourteen seconds after a jump, and 10 later on. One part of that is the recording that repeats most draws (`src/marquetry/again.ts`). It is kept in 64 pieces. A surface picture that arrives sharpens gently, a little in every frame for a quarter of a second or more (`sharpen` in `src/renderer/keep.ts`), and each step is another picture to the card. So each piece with a draw that shows it was written down again in every frame, with everything else in it.

## Changed

A draw that gets another picture moves to one of eight small pieces of its own. When nothing has changed for 60 frames it goes back. The gentle sharpening is as it was.

Live page of 55.30 with this put in, the first 400 pictures after a jump to the bridge, in a container:

|                                 | before | now |
| ------------------------------- | ------ | --- |
| draws written down in a picture | 130    | 58  |
| orders to the card for that     | 517    | 232 |

A new test sharpens ten of 600 draws in every frame. At most 30 are written down then, and none once they are done.

## Open

- The times on the Mac mini. This is only a part of the 6 ms: in the container everything in the page is slower at once while files arrive.

## Later that day: only what changes twice in a row

The Mac mini drew four to five times as many single draws between one and four seconds after a jump. Whatever got a single new picture moved to the eight parts, and after a jump that is half of all things. With hundreds in so few parts, one change had all of them written down again. Now a draw moves only when it changes twice within three frames, and it goes back after 20 quiet frames instead of 60. In the test with things arriving one after the other, fewer than 100 draws are written down in a frame, where it was 249. What sharpens in every frame still costs as little as before.
