# Packing waits for a stop where the card misses the beat

28 December 2026 · thread "Make trees and walking faster"

**Question.** On the Mac mini 2.4 of the card's 21 ms a picture in flight are most likely the packing of pictures in blocks, in bursts of up to 8.6 ms. Does it have to happen there?

**Answer.** No. It saves memory, and nothing that shows waits for it. It paused on a walk only where even the quicker pictures took over 20 ms, so a flight at 50 pictures a second still paid for it.

**Change.** Where half the pictures of a walk or flight take over 17.5 ms, nothing is packed until the eye rests (`src/renderer/packAway.ts`). At rest the card is all but idle and gets as much as before. Places that keep sixty a second pack in small parts as they go.

**Still open.** Times on the Mac mini. How much memory stays unpacked after minutes of flight without a stop.
