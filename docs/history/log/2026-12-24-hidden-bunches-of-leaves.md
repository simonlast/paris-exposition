# Hidden bunches of leaves are no longer drawn, not even bare

24 December 2026 · Renderer, trees · no pull request yet

## Worked

- **Two goes in one picture** (`sifting` in [shows.ts](../../../src/marquetry/shows.ts)). A mesh with copies can say which ball each copy stays in: `staysIn(mesh, balls)`. The card first draws bare the copies that would have shown in the last picture. Then it measures how far one sees past what stands there by now, holds all other copies against that, and draws those of which anything could show. So what is left out is hidden in this very picture, also after a leap or a turn, and nothing comes a frame late. No second depth picture is made: the one for the next frame serves.
- **Trees use it for their bunches of 16 leaves.** Each bunch now knows where it stands once its tree is bent. The test in `check:webgpu` leaps round a corner and compares the very first picture, dot by dot, with one where all copies are drawn.
- **Found on the way:** a bend moves leaves by up to 3.2 m, but bunches beside the picture were left out by where they stood before the bend, with 0.7 m to spare. So leaves at the edge of the picture could be missing within 12 m. Now the bent place counts, and a test holds every leaf against its ball.
- **Rounder bunches.** The crown was cut into slices and bars, so many bunches were long and thin. Now it is halved again and again across its longest side ([treeCrown.ts](../../../src/treeCrown.ts), `clusters`). The balls shrink from 1.29 m to 0.86 m, with the same leaves and as many bunches.
- **Balls as small as the bent leaves allow.** A bend can move two leaves apart by 1.7 times, but nearly none does. So a tree begins with that room to spare, and then 400 of its bunches are measured leaf by leaf in each picture, one tree at a time. Together the balls shrink from 2.3 m to 1 m. Counted for a single tree at 30 to 80 m, with nothing else before it, its own leaves then hide 22 to 33 % of its bunches instead of 2 to 9 %.

## Did not work

- **Far trees in tight bunches as well.** From about 80 m on a tree shows a part of its leaves, larger, and its bunches lie all over the crown. Gathered in tight bunches, none of them would be hidden by the tree itself from 100 m on: too few leaves are left, and they stand too far apart. So they stay as they are.

- The first test passed although the second go never ran: its copies stayed behind the wall from both places. It now fails if nothing was drawn in the second go.
