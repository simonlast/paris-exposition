# Shop windows keep how far away everything in them is

24 December 2026 · Open the scene faster as detail grows

- **Asked.** Simon, 24 December: "aggressively hill climb on the renderer, making it amazing quality and very very
  fast". While walking, one tiny window was drawn anew in every frame, a whole pass of the scene each time.
- **Now.** A window's mirror keeps its depth beside its picture. The glass follows each mirrored ray through both until
  it goes behind something, so whoever walks sees everything in it move as it should, near things faster than far ones.
  A picture is drawn again only when too much is missing beside the edges, or it has grown coarse: `lag` in
  `src/renderer/glass.ts`. At rest every window is drawn true, as before, and a photograph always is.

## Worked

- Esplanade in a cloud container, walking, before and after three times in turn on one open page: 0.25 to 0.33 windows
  drawn a frame instead of 1, their share 2.1 to 2.6 ms instead of 7.7 to 9.8, the page's own work 16 instead of 23.
- Made-up street of silvered glass, which shows a mirror ten times as strongly as a window does. How far each is from a
  true mirror, as the root mean square of all colours, today's way and the new one, with the windows drawn a frame:

  | walk                           | today      | now         |
  | ------------------------------ | ---------- | ----------- |
  | past 20 small windows, 62 m    | 4.13, 1.00 | 3.24, 0.33  |
  | towards them                   | 2.82, 1.00 | 2.66, 0.34  |
  | along a wall of large ones     | 1.17, 4.81 | 0.78, 3.96  |
  | past large ones, 40 m          | 0.63, 5.00 | 0.58, 2.48  |
  | towards large ones             | 0.66, 5.00 | 0.66, 4.55  |

- MAX on the bridge, walking past and then at rest, drawn by the real fair: the same picture, no doubled edges.
- Where a ray passes behind an edge and never comes out, the glass takes what shows right beside that edge. Before, a
  second lamp post stood beside the first.

## Did not work

- To follow the ray as the wavy glass bends it. It is truer, but the waves grew with the distance and frayed every
  edge. The bend comes on top now, as before, as if everything stood 14 m away.
- To let large windows miss as much as small ones. They were visibly behind when walking towards them.
- A first trial hid its windows behind a building, and all numbers looked good. Look at the picture first.

## Open

- The time on the Mac mini, also of the graphics card: each window pixel now reads the depth 2 to 32 times.
- Two windows side by side that face the same way could share a picture.
