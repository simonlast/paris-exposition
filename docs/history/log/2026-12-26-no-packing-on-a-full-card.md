# No packing beside a walk where the card is full

26 December 2026 · thread "Prove the new renderer is better"

**Question.** Where do the 3 to 5 ms of "computing" come from that come and go in the card's times at Moser's garden?

**Answer.** The card packs the pictures of the fair in blocks, a slice beside each drawn picture (`src/renderer/packAway.ts`). It was still at it over a minute after the page had opened. A picture counted as late only against the usual time at the same place, so where 33 ms are usual nothing ever was late, and packing went on through a walk.

**Change.** On a walk where even the quicker pictures take more than 20 ms, nothing is packed. Standing still it goes on as before, and so it does where the card has time to spare.

**Still open.** Frame times of a walk at Moser's garden in the first minutes, before and after, on the Mac mini. Whether what is packed later is felt anywhere.
