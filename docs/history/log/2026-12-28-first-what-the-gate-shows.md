# First what the gate shows, then the outlines of the rest

28 December 2026 · Open the scene faster as detail grows

- **Read** in the mini's visit of 55.33 (visit-5533.json): the finer half of the gate's file, 45 MB, came from 9.8 to 14.9 s, and from 11.2 s on it filled the line alone. Until then it shared the line with the first part of the outlines (6.3 MB, 9.2 to 11.1 s) and the light on the leaves (5.5 MB, 9.3 to 11.2 s). The door waits for all three, but from the end of the file to the open door 2.5 s more go by, in which the line had 22 MB for its 31.
- **So** both come once the file is whole (`mayOutline` and `loadCrownLight` in `world.ts`). At 100 Mbit/s that is about 1 s less before the first complete picture. Nothing is left out, and the door still waits for the light on the leaves. The outlines are not waited for, as before: whoever leaps in the first moment sees far houses as coarse as they come.
- Anywhere but at the gate nothing changes.
- **Not timed yet.** The numbers are read from the recorded visit, not measured with the change.
