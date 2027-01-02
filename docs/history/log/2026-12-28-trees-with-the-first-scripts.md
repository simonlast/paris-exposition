# Trees come with the first scripts

28 December 2026 · Open the scene faster as detail grows

- **Read** in the mini's first visit of 55.43 at 100 Mbit/s: from 0.4 to 1.6 s the line carries only half of what it could, as the page has not yet run far enough to ask for more. Later on, everything waits for the line.
- **Now** the head of the page also asks for the trees, 12.3 MB, and the scene takes them from there (`startsWith.mjs`, `early.ts`).
- What comes behind the trees on the line, the heads of all shapes first, no longer waits until the trees are read, 0.4 s on the mini, but only until they are here.
- **Timed** on the live page of 55.43 in a container at 100 Mbit/s, two visits each: trees there at 2.1 s and not 7.8, the scene's script at 1.0 s as before, the finishes 0.2 s later or as before. At 33 Mbit/s the finishes come 1.7 s later, and the trees 8 s sooner.
- **On a slow line** (33 Mbit/s, live 55.44 in a container, one visit each): door after 48.1 s for 49.6.
- Fetching it ahead and asking again would do in a profile on disk, but in a private window the browser keeps no file of that size, and it came twice. So the page hands it over itself.
- The second stretch of the way in, 2.3 MB of pictures, is asked for only once a visitor sets out (`outlook.worker.ts`).
