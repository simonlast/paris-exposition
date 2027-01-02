# No more mirror than there is water

28 December 2026 · thread "Make trees and walking faster"

**Question.** The river's mirror takes up to 15 of the card's 36 ms while one rises over Moser's garden, 9.8 for drawing and 5.9 for the corners of its shapes. Since [one lens](2026-12-28-one-lens-while-one-rises.md) it comes in far fewer pictures, but each of those is as slow. Why does it cost so much?

**Answer.** It was drawn for the whole view and a third more. From 15 to 117 m the river fills 4 to 15 % of the view over Moser's garden and 11 to 33 % over the main gate. Nobody looks at the rest of the mirror.

**Change.** `waterPart` finds which part of the mirror's picture the water in the view gives back, and only that is drawn, with as many dots as it had before. So shapes that nobody would see in the water are not even chosen. Waves turn what a dot gives back aside, so there is room round the water: a fifth of half the view beside it and three tenths over and under it. The part takes one of seven sizes each way, as a target of another size has to be made anew.

**Checked.** On four spots, at three angles and from five heights, all water in the view lies in the cut-out picture, at the same dot as in the whole one, and with that room round it. Of the whole mirror a fifth to three fifths is left over the main gate and over Moser's garden.

A73764X, the river from the quay, drawn before and after: 0.6 % of the dots differ by more than 8 of 255, all in single waves, and the two can't be told apart by eye.

**Still open.** Times on the Mac mini, and how the change of size looks in a film.
