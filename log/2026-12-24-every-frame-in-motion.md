# A test that judges the new renderer in every frame of a walk

24 December 2026 · Marquetry

Simon saw polygons stick out of tree trunks, and a skyline that was wrong for a moment after a turn high up. Every test so far had waited until the picture came to rest.

## Worked

- `npm run check:motion` moves through the example valley in twelve ways. Files come after a number of frames, unevenly and in the wrong order. Each frame is held against the same view drawn by three.js alone. Time is counted in frames, so a seed plays a failure again: the same 21 frames were wrong in two runs.
- It shows what Simon described. As the page opens, trunks are thin and end in spikes, and roof tiles stand out like blades, in all 111 frames of a walk up to a tree and all 91 of a turn high up. The simplest version of a shape is drawn close by until finer ones come. In the whole fair the renderer thread found the same.
- With all files at hand nothing is wrong in turns, leaps and a turn high up, although the page runs three frames ahead of the card. So choosing pieces was not at fault there.
- It found a second fault, live since the first release. After the window changes its size, sun and shade fell in the wrong place on some walls, roofs and trunks, up to two seconds long, in most runs but not in all. Draws that are repeated keep their numbers until somebody notices that one changes, and `dotView`, the size of the picture, was not among the names known to change. It is now (`withCamera` in joined.ts): no wrong frame in three runs, against 1 to 27 of 81 before. **A new number that all draws share and that follows the window or the camera belongs in that list.**

## Open

- With a store that is too small (24 MB in the valley, where all has to be up to four times coarser), more than half of the frames of a walk are wrong, 143 and 157 of 261 in two runs. How fast the card answers plays a part there. A house in plain view stays at its simplest for about ten frames while nothing is on its way.
- It runs in software. Faults that only a real card has need the film from the Mac mini.
