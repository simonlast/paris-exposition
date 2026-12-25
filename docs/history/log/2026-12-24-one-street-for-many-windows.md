# Distant shop windows share pictures of the street

24 December 2026 · Interface thread, renderer

On the fast walk the Mac spent 4.0 ms a frame on shop windows' mirrors, and frames with one took 37 ms instead of 21.

## Worked

- **Counting before building.** The last 2.2 km of that walk, replayed in a page without drawing: 1.2 windows drawn anew a frame, up to 19 in one. Three quarters were small, half of those over 150 m away and some 20 pixels wide. A mirror costs a whole pass through the fair however small it is.
- `src/renderer/opposite.ts`: every 12 m of front the street is drawn once to the left and once to the right, 128 by 80 pixels with distances. A window narrower than 36 pixels follows its mirrored ray into these from wherever it is seen, and from 36 to 72 it changes over to a mirror of its own. A place without a picture yet is dim, as before.
- Now 0.36 passes a frame, none in 70 % of frames instead of 39 %, at most 4 in one. 0.08 of them are for the street.
- Clear glass seen head-on sends back a sixteenth of the light, and a fault in it is as faint. So a large clear window may lag further than a silvered one (`faint`).
- Same picture: 24 windows in three places beside true mirrors, and the bridge with all glass silvered. Walking past a made-up row of windows, root mean square against true mirrors, of 255: clear 0.07 to 0.19 (before 0.04 to 0.19), silvered 0.39 to 1.06 (before 0.39 to 0.65). WebGPU draws it as WebGL does (`tests/marquetry/windows.js`).

## Did not work

- Two large mirrors a frame, the nearest first: the third in view was never drawn. Now three, the one that is farthest off first.
- A window just too small for "large" stayed dim while large ones beside it were drawn in every frame. It gets its first picture at once now.

## Open

- The time on the Mac mini.
- Pools: a side in 6 % of frames, so left alone.
