# Dots in the air are counted apart

28 December 2026 · thread "Make trees and walking faster"

**Question.** At Moser's garden a zoom with the wheel shows 28 pictures a second at every height, and there the card is behind, not the page. Where the card is behind on foot, the scene is drawn with half of the dots, which took a turn there from 47 to 57 pictures a second. Why not here?

**Answer.** It asks for twice 40 slow pictures in a row, or 20 after a leap. At 28 a second the first is 3 s, as long as the whole rise. And it went by the place on the plan alone, so a slow rise would have taken dots from the walk on the ground below, where there is time for all of them.

**Change.** The air has a count of its own from 15 m over the ground, back below 10 (`stagesAloft` in `dots.ts`). There 8 pictures are enough, if 6 of them took more than 24 ms. Pictures that waited for the page's own work don't count, as fewer dots wouldn't help them. The ground keeps its rules.

**Checked.** Unit tests of the count only.

**Still open.** Whether it brings the zoom at Moser to 60, which only the Mac mini can say, and how the change of dots looks in the middle of a rise.
