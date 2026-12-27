# Pieces that stand mirrored are repeated too

27 December 2026 · Make trees and walking faster

Simon, 27 December 2026: "let's be ambitious and get things buttery smooth". On the Mac mini the page's own work took 15 to 16 ms in each picture at the entrance, and 14 to 19 while a place arrived, but 9 to 10 on the bridge and the avenue later on.

## Found

Most of the scene is repeated from a recording (`src/marquetry/again.ts`). For each number that the camera changes, two draws are watched, and the others take over what those two say. But some 94 pieces stand mirrored, so the camera's matrix has another value for them. Nobody watched one of those. They were taken for things that move by themselves, and drawn one by one for the next 600 pictures, about ten seconds, and then again.

The same happened to nearly all 791 pieces if only one of several values changed, as when somebody walks straight on after a jump.

## Changed

- Each value that more than three draws have for a number is watched, by two draws each, for up to six values.
- A value that stays while another changes is left alone.
- What drops out is tried again after 8 pictures, then 64, then 600.

Live page of 55.30 with this put in, in a container:

|                                                    | before    | now |
| -------------------------------------------------- | --------- | --- |
| pieces of the recording drawn one by one, entrance | 70 to 147 | 20  |
| the same on the bridge                             | 35        | 20  |

A new test has a sixth of 600 draws mirrored. With the earlier way 6,139 draws in 370 pictures had a wrong value there, now none.

The container's times say little: single runs of the same version differ by a third.

## Open

- The times and a film for flicker on the Mac mini.
