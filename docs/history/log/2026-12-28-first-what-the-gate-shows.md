# First what the gate shows, then the outlines of the rest

28 December 2026 · Open the scene faster as detail grows

- **Read** in the mini's visit of 55.33 (visit-5533.json): the finer half of the gate's file, 45 MB, came from 9.8 to 14.9 s, and from 11.2 s on it filled the line alone. Until then it shared the line with the first part of the outlines (6.3 MB, 9.2 to 11.1 s) and the light on the leaves (5.5 MB, 9.3 to 11.2 s). The door waits for all three, but from the end of the file to the open door 2.5 s more go by, in which the line had 22 MB for its 31.
- **So** the light on the leaves comes once the file is whole, and the outlines after that (`leavesLit` and `mayOutline` in `world.ts`). Nothing is left out, and the door still waits for the light on the leaves. The outlines are not waited for, as before: whoever leaps in the first moment sees far houses as coarse as they come.
- Anywhere but at the gate nothing changes.
- **Tried** in a container on the live page of 55.43 with these lines swapped in, without a card, at 33 Mbit/s: the shapes of the first view are there after 42.7 s instead of 44.4, the door opens after 47.0 instead of 48.5. With both side by side after the file the door gained nothing, as it then waited for the leaves. The mini's own time is still to come.
