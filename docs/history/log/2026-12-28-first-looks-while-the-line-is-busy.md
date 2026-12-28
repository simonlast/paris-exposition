# The first look at everything comes before the last shapes

28 December 2026 · Stop surfaces changing shade while walking

- **Read** in the mini's records: every way to draw is made after 7.8 s, and the page then stands idle until the last shapes of the first view come, 2.5 s later. Only after that it sends the pictures it holds to the card and draws the first five pictures, which takes 0.7 s. The first of them takes 0.3 s, a later one 25 ms, as every surface, the sun's shadows and the shop mirrors are used for the first time.
- **Now** the pictures go to the card as soon as they are sharp, and two pictures that nobody sees are drawn while the last shapes are on the line (`rehearse` in `world.ts`). They ask for nothing: no shapes (`quiet` in `store.ts`), no light, no squares of the sun's map, no mirrors taken ahead. Then everything they made is made anew, and the door opens on the same conditions as before.
- **The first real picture asks for nothing either.** What hides what is known from the picture before, and in a rehearsal most walls were missing.
- **Tried** in a container on the live page of 55.54 with these lines swapped in and a pretended card. With shapes held back by 3.5 s the first five pictures take 0.79 to 0.86 s instead of 1.57 to 1.75 s, and the pictures went to the card before that, 0.3 s more. Its processor is about three times slower than the mini's. Nothing was drawn there, so the first pictures behind the door have to be looked at on the mini.
- **If the whole file is there first**, there is no rehearsal and all is as it was: 1.52 to 1.57 s for 1.54 to 1.62 s. That took care: one turn given to the page right before the first picture let in what comes behind, and the pictures took 0.5 s longer. So nothing is awaited there.
