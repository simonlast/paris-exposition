# Where the opening time goes

22 December 2026 · Loading

## Worked

- Two runs on hosted Macs, from the main gate. The first is a branch just before release 21, the second one after release 27. The Macs differed, so only the shape of it counts.

| Seconds, first visit / a later one | Before 21 | After 27 |
|---|---|---|
| Files | 10.2 / 3.3 | 13.1 / 4.3 |
| Unpacking, and shapes from the workers | 2.7 / 1.9 | 4.7 / 4.4 |
| Building the rest | 5.8 / 4.1 | 9.0 / 9.0 |
| Measuring pictures, and joining | 7.8 / 4.0 | 13.2 / 13.5 |
| Shapes to the card | 5.5 / 4.8 | 9.5 / 9.5 |
| Shaders, besides that | 29.9 / 1.3 | 31.3 / 1.6 |
| First frame | 29.5 / 19.5 | 33.1 / 26.8 |
| From Enter until the picture moves | 2.0 / 1.1 | 33.7 / 25.7 |

- In the first frame after 27, about 60% of the time was sending pictures. The small pictures take most of that away, not yet timed.
- Window mirrors went from 0.1 to 9 to 10 s in the first frame. At the gate two small, distant windows each drew the fair once more, and sent the pictures of all that they showed. Small mirrors now wait until the rest of the fair has arrived (`opening` in `src/renderer/glass.ts`). Large ones are drawn at once, so a visitor who comes near misses nothing.
- Every release is now timed by itself on one kind of Mac: `docs/opening-times.md`.
- All signs share one drawing, which had grown to 8,276 dots. Chips that take 8,192, and the software drawing in cloud containers, showed no sign at all. It is now wider and half as long, with the same change as in release 30.

## Open

- Nearly all 147 shaders are compiled before the first picture, because every joined group counts as in view.
- Which release brought the mirrors to the gate view. Release 21 is a guess: it gave the gallery and the pavilions mirroring glass.
