# Packing a little beside every picture

28 December 2026 · thread "Make trees and walking faster"

**Question.** On the Mac mini, packing pictures in blocks ran beside fewer than half of the pictures of a walk and then took up to 10 ms of the card at once. Can it be spread?

**Answer.** The smallest part was a strip of 65,000 dots, and a walk got up to 131,000 at once. The speed noted in the code holds for plain dots. Blocks that have to be tried in many ways take several times longer, so one part could be most of a picture's time. After a late picture packing then paused, which left the work in lumps.

**Change.** Strips are a quarter as large (`src/marquetry/blocks.ts`), and a walk gets 16,000 to 32,000 dots beside each picture (`src/renderer/packAway.ts`). At rest and before the page shows it gets as much as before. Three test pictures packed both ways on a software card are the same to the last byte.

**Still open.** Times on the Mac mini. Whoever walks without ever stopping has all pictures packed later.
