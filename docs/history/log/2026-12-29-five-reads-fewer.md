# Five reads fewer

29 December 2026 · Make trees and walking faster

The last step of a picture runs for every dot of the screen. In motion it now takes the shade from the four neighbours that the sharpening has read already, not from four reads of its own, and no longer looks up where a dot was in the picture before, which only counts at rest (`src/renderer/contact.ts`).

In the test garden the picture is the same: brightness within .02 of 255, off by .8 on average between two runs, .2 of which is there at rest as well. Card time: open, only the Mac mini can tell.
