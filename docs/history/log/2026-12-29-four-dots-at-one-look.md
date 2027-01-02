# Four dots at one look

29 December 2026 · Make trees and walking faster

On the Mac mini the step that smooths the contact shade and looks for small far shadows takes .5 to .75 ms of a picture in motion, as much as adding five times as many dots to the earlier pictures. It looked at single dots, up to 59 times for each dot of the scene. The card can hand over four that lie together at one look (`textureGather`), as the sun's shadow does already, so it is up to 24 now (`contactShade`, `calming` and `farSun` in `src/renderer/contact.ts`).

What it finds is the same: in the test garden shade, sun and depth agree on average within .04 of 255, and .1 percent of the dots, where a limit is met or just missed, differ by more than 8. Card time: open, only the Mac mini can tell. Fewer looks have been slower before.
