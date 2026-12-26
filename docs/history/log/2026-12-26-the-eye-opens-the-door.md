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
- **Not known yet:** the live page lost 5 s before the poster could be clicked on 55.13's first visit. In a container half
  an hour later it took 2.6 s, and most files of the page came from a store that had to ask GitHub first.
