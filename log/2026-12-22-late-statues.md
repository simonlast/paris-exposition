# Statues take their full shape after opening

22 December 2026 · Loading

## Worked

- Every statue has a light shape for the distance and a full one with its own surface pictures. All 61 were loaded before the site opened. A build now puts the light shapes in one file of 1.5 MB (`tools/statues.mjs`). The site opens with those, and with the full shape of the twelve statues that stand near enough to the main gate. The other 49 follow, nearest to the visitor first (`lateStatues` in `src/sculpture.ts`).
- A statue changes beyond the distance at which its light shape is drawn anyway, out of the picture, or while the visitor moves fast. Someone who stands before one gets it after two seconds, in view. That can only happen in the first moments after opening.
- Main gate and eight statues from 5 m, against the version before: at most 5 pixels of 324,000 differ by more than 8 of 255.

| Before the first picture, from the main gate | Before | Now |
|---|---|---|
| Statue files downloaded | 33.3 MB | 9.1 MB |
| Pictures sent to the card | 2,782 MB | 2,548 MB |
| Shapes sent to the card | 1,146 MB | 1,124 MB |
| Shader programs | 165 | 165 |

## Did not work

- A shape that joins the scene without its bounding box stops the drawing with an error. `lateStatues` works it out first.

## Open

- The opening time on a Mac. Hosted Macs were not to be had this evening.
- Goods in the bridge shops are the next large part that the main gate does not show.
