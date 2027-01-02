# One pass for many steps

29 December 2026 · Make trees and walking faster

The card chooses what is drawn in small steps of computing, and each was a pass of its own: six for the first choice, eight for the second go, six for the triangles that show. A pass ends with a pause. Steps that follow each other now share one pass (`src/marquetry/onePass.ts`), so there are 3 for 20. What one step writes the next still reads, since the card waits between any two steps where it has to.

- `renderProbe.apart = true` gave each step its own pass again (see the end), on an open page, so both can be timed in one visit. The names of the single steps are only told that way.
- The passes themselves add up to the same. What is won, if anything, is the time between them, so time a picture from the first to the last.

In the test garden the picture is the same. Card time: open, only the Mac mini can tell.

Measured on the Mac mini at 11:40 UTC, first to last, in one visit: walking at Moser's garden 22.4 ms a picture shared and 20.6 with a pass for each step; turning there and walking on the bridge the same within half a millisecond. The gaps did not get shorter. So each step has its own pass again, and `renderProbe.shared = true` shares them.
