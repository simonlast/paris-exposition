# Hidden bunches of leaves are no longer drawn, not even bare

24 December 2026 · Renderer, trees · no pull request yet

## Worked

- **Two goes in one picture** (`sifting` in [shows.ts](../src/marquetry/shows.ts)). A mesh with copies can say which ball each copy stays in: `staysIn(mesh, balls)`. The card first draws bare the copies that would have shown in the last picture. Then it measures how far one sees past what stands there by now, holds all other copies against that, and draws those of which anything could show. So what is left out is hidden in this very picture, also after a leap or a turn, and nothing comes a frame late. No second depth picture is made: the one for the next frame serves.
- **Trees use it for their bunches of 16 leaves.** Each bunch now knows where it stands once its tree is bent. The test in `check:webgpu` leaps round a corner and compares the very first picture, dot by dot, with one where all copies are drawn.
- **Found on the way:** a bend moves leaves by up to 3.2 m, but bunches beside the picture were left out by where they stood before the bend, with 0.7 m to spare. So leaves at the edge of the picture could be missing within 12 m. Now the bent place counts, and a test holds every leaf against its ball.

## Did not work

- The first test passed although the second go never ran: its copies stayed behind the wall from both places. It now fails if nothing was drawn in the second go.
