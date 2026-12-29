# Carried over a little sharper

29 December 2026 · Make trees and walking faster

On the Mac mini the entrance kept 61 percent of its fine detail while turning and the grove 75, with the finer pictures and clean edges of the last steps. The pool and Moser's garden kept 95 and 89.

## Changed

- In motion three quarters of each dot come from the picture before, read between its dots, and each reading blurs a little. The curve it is read with is a little sharper now, in motion only (`seen` in `src/renderer/steady.ts`). It costs nothing.

## Measured

Test garden in software, contrast of what is as fine as a dot, against a picture with four times the dots: gravel near by .84 to .95 turning and .92 to 1.01 walking, at middle distance .81 to .93 and .91 to 1.01. Leaves against the same view at rest .93 to 1.04 and .89 to .96. Upright edges jump 1.19 for 1.16.

## Tried and left out

- The scene shifted by a part of a dot in each picture, by its viewport, and taken out again: works, and each part of the fair would follow, but the garden got no more detail from it, and far gravel less.
- A surface's colour counted at the middle of its dot, not where its samples lie: more contrast, not more truth, and upright edges fray again.
- Half as much of each new picture: softer, since each dot is read between dots more often.
- A curve much sharper than this one: gravel gets a third more contrast than at rest, and it would jump on stopping.

## Open

- Far gravel, seen aslant, keeps half (.29 of .63) whatever was tried. A picture at rest looks at each such dot in one place only, so part of its grain is chance, and pictures from several places even it out. Whether that is what the entrance loses has to be seen in the mini's own pictures.
