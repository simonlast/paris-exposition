# Mirrored rays in fewer steps

27 December 2026 · Make trees and walking faster

Simon, 27 December 2026: "the frame rate on the lalique fountain is really bad". On the Mac mini it fell from 60 to 34 pictures a second at the rim of the basin, only in motion, and stayed at 60 without mirrors.

## Cause

Nothing is drawn anew for the basin. But while one moves, every dot of water searches along its mirrored ray through the picture of the surroundings: 47 strides and 212 short steps on average, up to 970. The card waits for the longest in each small group of dots. At the rim that is over half the screen. At rest a ready mirror takes its place, so the same view is cheap there.

## Built

`poolTraced` in `src/renderer/around.ts`, held against the version before in an empty page with the real pictures of Lalique's basin:

- Seen from where the picture was taken the ray lies on one great circle. Its directions and distances follow from two sines, without roots, and within a stride the places in the picture lie on a line. Same picture, 0.7 of the time in software.
- Eight short steps a stride instead of sixteen, and four among waves. Together 0.3 of the time (404 ms for 1416, 960 by 624, 11 m from the rim).

With four steps the basin looks the same among waves. On a still pool the outlines of trees and walls are the same, and only behind the fountain, where the picture knew nothing before either, the streaks are others.

## Tried and left out

- No search, only closing in on the distance (0.02 of the time): the fountain's own mirror image goes, and the houses stand in the wrong place.
- Two steps a stride: thin posts go. Strides twice as long: no quicker.

Not timed on the Mac mini yet.
