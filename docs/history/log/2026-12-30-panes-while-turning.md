# Panes while turning, 30 December

Whoever only turns sees the same thing in a window: nothing in a mirror changes until one takes a step. Still each large window in view was drawn anew every 7 degrees, and whenever the number of dots of the picture changed. In the painted hall of the Polish pavilion a mirror came with every second picture of a turn, and the Mac mini drew the hall with 1,798 by 1,167 dots instead of 2,288 by 1,486.

What a turn does change is how many dots an angle has: more toward the edge of the screen. So a window is now drawn again once its picture has less than 0.85 of the dots, along one way, that it would get now (`sharpIn` in `src/renderer/glass.ts`), which is about what the 7 degrees allowed at the edge. Small ones may go down to 0.7. A change of the dots counts the same way. At rest all is made sharp as before. It goes by the angle and the lens alone, so it holds for any window anywhere.

A window that crosses the view in a second is drawn 3 times instead of 7 (test in `tests/glass.test.mjs`).

That alone changed nothing in the hall: 71 of 240 pictures drew a mirror, 62 of 243 before. The larger cause was another. Any picture with the same eye as the one before counted as rest, and at rest every window in view is drawn as sharp as it gets. A mouse moves less often than pictures are drawn, so a turn is full of such pictures. With each eye shown twice, a full turn between the two glass doors of the hall drew them in 134 of 720 pictures, in both versions. Now the eye is at rest after 8 pictures in one place (`settles`), and the same turn draws them in 11. The Mac mini has not timed it yet.
