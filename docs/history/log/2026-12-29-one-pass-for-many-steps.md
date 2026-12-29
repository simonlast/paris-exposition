# One pass for many steps

29 December 2026 · Make trees and walking faster

The card chooses what is drawn in small steps of computing, and each was a pass of its own: six for the first choice, eight for the second go, six for the triangles that show. A pass ends with a pause. Steps that follow each other now share one pass (`src/marquetry/onePass.ts`), so there are 3 for 20. What one step writes the next still reads, since the card waits between any two steps where it has to.

- `renderProbe.apart = true` gives each step its own pass again, on an open page, so both can be timed in one visit. The names of the single steps are only told that way.
- The passes themselves add up to the same. What is won, if anything, is the time between them, so time a picture from the first to the last.

In the test garden the picture is the same. Card time: open, only the Mac mini can tell.
