# At the opening the eye comes first, as after a jump

26 December 2026 · Open the scene faster as detail grows

- **Read** from the Mac mini's list of who asks for what (55.8, a new visitor at 100 Mbit/s): the first picture is
  drawn after 13.5 s and the door opens after 21.9 s. In these 8.4 s 234 MB are asked for, 147 of them for the sun's
  shadow map, 18 to 23 for mirrors, 66 for the eye. The door waits for the eye's picture alone.
- **Why:** all counted the same before the door. Asking only for the sun's roughest steps (a trial, 230abe73c) took
  38 MB off the sun, but what was left still stood in the same row, and the door opened 0.2 s sooner.
- **Now** (`weight` in `src/marquetry/joined.ts`): until the scene is shown, the sun and the mirrors count a 64th and a
  128th, as they do after a jump (the-eye-first). They still get the line whenever the eye leaves it free.
- **To see on the mini:** whether shadows come visibly late in the first second after the door. Some shapes that both
  need were booked on the sun, as it is drawn first, so the true share of the eye is above 66 MB and the gain below
  what the list promises.

## The first pictures before all else

- **Read** from the mini's visit to the live 55.13: walks after 28.3 s, from the mini's own server after 23.3 s. The poster
  could be clicked after 5.7 s. Its three pictures and the small one (2.9 MB) were asked for at 1.12 s, at the same moment as the first files of
  the fair, and came between 5.0 and 5.5 s, while some 23 MB of those ran beside them. From the mini's own server they
  took half a second, so no visit there showed it.
- **Now** the page begins with the fair once these pictures hang, or after 1.5 s (`near` in `src/loading/outlook.ts`,
  `src/app/main.ts`). Seen in a container with the live page and this change: the pictures come at 1.44 s, the first file
  of the fair at 1.81, the poster is ready at 1.95 s in place of 2.6.
- **Not known yet:** how much sooner one walks. The file of 59 KB took 3.9 s, long even for a shared line, so a store
  that was still cold after publishing may have its part in it.
