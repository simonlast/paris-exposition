# Statues take their full shape after opening

22 December 2026 · Loading

## Worked

- Every statue has a light shape for the distance and a full one with its own surface pictures. All 64 were loaded before the site opened. A build now puts the light shapes in one file of 1.5 MB (`tools/statues.mjs`). The site opens with those, and with the full shape of the twelve statues that stand near enough to the main gate. The other 52 follow, nearest to the visitor first (`lateStatues` in `src/sculpture.ts`).
- A statue changes beyond the distance at which its light shape is drawn anyway, out of the picture, or while the visitor moves fast. Someone who stands before one gets it after two seconds, in view. That can only happen in the first moments after opening.
- Main gate and seven statues from 5 m, against the version before: at most 16 pixels of 324,000 differ by more than 8 of 255.

| Before the first picture, from the main gate | Before | Now |
|---|---|---|
| Downloaded, besides ready-made shapes | 133.8 MB | 106.9 MB |
| Pictures sent to the card | 2,782 MB | 2,548 MB |
| Shapes sent to the card | 1,146 MB | 1,124 MB |
| Shader programs | 165 | 165 |

The last three rows were counted before release 26.

## Repaired on the way

- Since release 26 statues were lit as if none of them were turned: the frieze of Belgium was dark in full sun. Shaders that several finishes share come with their includes written out, so the line in `placed` (`src/renderer/joined.ts`) that gives a statue the turn of its own piece found nothing to replace. It now covers both, and `tests/joined.test.mjs` tests a shared shader too. Only a comparison with the release before showed it, so compare a turned statue after changes to shaders.

## Did not work

- A shape that joins the scene without its bounding box stops the drawing with an error. `lateStatues` works it out first.

## Open

- The opening time on a Mac. Hosted Macs were not to be had this evening.
- Goods in the bridge shops are the next large part that the main gate does not show.
