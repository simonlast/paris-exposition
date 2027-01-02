# One lens while one rises

28 December 2026 · thread "Make trees and walking faster"

**Question.** With the wheel from the ground at the main gate to 117 m and back, 16 to 30 pictures a second show, and the page's own work holds them up. What does it do there that it doesn't do on the ground?

**Answer.** It draws the river's mirror, a second whole scene, in nearly every picture: 26 of 88 ms going up and 20 of 71 coming down (in a container, where all takes 4 to 5 times as long as on a Mac). A mirror should serve for several pictures. But the near side of the view moves out with the height, so above 12 m each picture has a lens of its own, and what is kept for one lens served nobody: the river's mirror, and the choice of shapes that serves for two pictures.

**Change.** The near side goes in steps of a quarter, never farther off than before (`src/app/near.ts`). Between the ground and 120 m there are now under 20 lenses. The river's mirror no longer asks for it at all, as it begins at the water (`riverMirrorLasts`). How far a mirror may be from the eye it serves is as before.

**Checked.** The same zoom with the steps put into the live page: the mirror takes 18 ms going up and 9 coming down, the page's whole work a picture 82 and 60. A rise of 180 pictures in the tests asks for 20 mirrors or fewer, where nearly every picture above 12 m asked for one.

**Still open.** Times on the Mac mini. Going up, new shapes and their lists of commands are the largest part left, and at Moser's garden the card, not the page.
