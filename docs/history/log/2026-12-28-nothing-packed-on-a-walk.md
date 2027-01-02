# Nothing is packed while the eye moves

28 December 2026 · thread "Make trees and walking faster"

**Question.** On the Mac mini 2.4 of the card's 21 ms a picture in flight were the packing of pictures in blocks. In smaller parts beside every picture it took 3.4 ms at the bridge, where it had cost nothing. Why, and does it have to happen there?

**Answer.** It only saves memory, and nothing that shows waits for it. Read in the code, not measured: each part waits for the one before and lasts as long as its hardest block, so many small parts cost more than a few large ones.

**Change.** Nothing is packed while the eye moves (`src/renderer/packAway.ts`). Only where more than 1 GB waits to be packed does the smallest part go beside each picture, so a walk of minutes without a stop can't fill the memory. At rest and before the page shows it goes on as before. Parts are as large again as they were before "packing in small parts".

**Still open.** Times on the Mac mini, and how much waits after some minutes without a stop.
