# While one moves only those triangles are drawn that showed lately

27 December 2026 · Draw extreme detail everywhere efficiently

> focus on big rocks that get us fundamental wins in perf. let's be ambitious and get things buttery smooth as well as looking extremely high quality and with no loading jitter
>
> Simon, 27 December 2026

At Moser's garden the card works out 6.2 million plant triangles to find the 0.65 million that show ([hidden blocks](2026-12-24-hidden-in-two-goes.md) and `fates.mjs` have the count). Few of the others can be proven hidden first: a hedge has gaps everywhere, and the farthest thing seen through a gap decides. But which ones show changes little from one picture to the next.

## Worked

- **The card remembers which triangles of each piece showed** in the last 12 to 24 pictures ([recalled.ts](../../../src/marquetry/recalled.ts)), a bit for every two. While the eye moves it draws those, and each piece whole once in eight pictures. Whole at once: what was not in the last picture, what stood at its edge, and what the eye passes by more than a tenth of its distance. So a leap or a new step of detail comes whole.
- **Each piece finds its own pace.** Drawn whole, it tells how much showed that nobody remembered. That is just what would have been missing, so it is drawn whole more often where that is much for what it costs, up to every picture, and less where it is little.
- **At rest everything is drawn**, as before. One choice stays for up to 30 pictures there, and wind would bring out leaves that nobody drew.
- Lists name two triangles at a time in place of sixteen, or nothing could be left out one by one.

Moser's garden alone in software, its real plants, 900 x 585, four samples, shapes as fine as at 2.4 million dots. Against the same picture with all triangles:

| | All | Now | Dots off by over 40 of 255 |
|---|---|---|---|
| Walking, 2.4 m/s | 2.72 million | 1.45 | 0.2 % just after setting off, 0.02 to 0.1 % later |
| Turning, 60 degrees a second | 2.39 | 1.02 | 0.12 to 0.17 % |
| Running, 7 m/s, and turning | 2.04 | 1.04 | 0.2 % |

Turning and running were measured before large pieces were left whole, walking after. Two runs of the same version differ by 0.01 to 0.02 %, as shapes come at other moments.

## Did not work

- **One pace for all.** Grass and marigolds further off, finer than a dot, lost much: what such a blade did before tells little.
- **Weighing what was new against what showed.** One new leaf of three made a far plant come whole each time. Weighed against what the piece has to draw it saves twice as much, for the same picture.
- **Testing a small picture with shapes as fine as for a large one** made it look far worse than it is. `height` in `joinParts` has to fit the picture.

- **Remembering walls too.** Walking past a trunk, a large surface behind it came out in patches, up to eight pictures late (`npm run test:renderer -- motion "past a trunk"`). A piece with more than 64 dots to a block is now drawn whole always. It costs little for what one sees of it.
- **Going by that size alone.** In a small window a trunk that came out from behind another one still came in patches (`motion "the window"`, 3 to 8 of 81 pictures, and `motion "a random"`, 6 of 301). So whatever is closed, which is all that is drawn from its front only, is now whole always. Only leaves and blades are left out. Both tests are right then, and Moser's garden saves as much: 2.76 million triangles become 1.45 walking.
- **Going by whether backs are drawn.** A roof of tiles that are seen from both sides still came in patches beside a trunk, for one picture, in about 1 of 6 runs with a slow card (`motion "the window"`, picture 19). Awnings, flags and curtains are such surfaces too. Now only shapes that say they are made of many small loose parts (`geometry.userData.massed`, beds and leaves) are left out by memory. Everything else is always whole.

## Open

- The time on a Mac, in motion. At rest nothing is won, and the longer list may cost a little.
- This makes leaving out hidden blocks one by one (branch `sieve-1`) needless in motion.
