# A picture for every turn of the screen, 30 December

A laptop with half the graphics cores of the Mac mini needs about two turns of the screen for a picture, so half of all turns showed the same thing again, and what one saw followed the hand late. Now the last picture can go along with the eye in between.

**How.** Each turn begins with the newest picture, moved to where the eye is by then (`src/marquetry/between.ts`). Then the card gets one part of the next (`patient.ts` holds the rest back), or a new one is begun (`beats.ts`). It is drawn for the last turn that will show it, and a little beyond the window's edges (`src/app/moved.ts`). Where a dot stood comes from the depth. What comes out from behind something, or into the window, is looked for in the picture before, so two are kept. Only what neither has is made of what lies beside it, farther away. It takes a picture, its depth and two projections, so it holds for any scene.

**What it is worth.** `npm run test:renderer -- between` walks through a made-up garden with thin railings, leaves, posts close by and a fountain, and compares each turn with a picture drawn for it. In brightness, of 255, and how much of that changes from turn to turn:

|                               | moved            | left standing |
| ----------------------------- | ---------------- | ------------- |
| Sideways at a walk            | 1.4, flicker 2.5 | 6.0, 11.1     |
| Sideways at 4 m a second      | 1.6, 2.9         | 8.1, 14.8     |
| Forward at 4 m a second       | 1.9, 3.6         | 6.7, 12.2     |
| Turning, 120° a second        | 1.6, 2.8         | 14.8, 27.2    |
| Swaying to and fro            | 3.3, 5.0         | 23.5, 28.5    |
| A flick of the mouse          | 1.7, 2.4         | 15.1, 19.3    |
| Walking on right after a leap | 2.2, 3.3         | 12.5, 19.8    |

**What it is not.** A moved picture is not a drawn one, and the page's own log (`log.html`) counts the two apart. It makes no picture cheaper. Leaves, water and mirrors move with each drawn picture only.

**Where.** In Chrome and Edge with WebGPU. It needs `object-view-box`, so Safari and Firefox stay as they were. `renderProbe.every = 1` switches it off, 2 and 3 set the number of turns.

**How many turns.** The page finds out by itself (`paceOf` in `src/renderer/dots.ts`). It begins with two turns for a picture, with more dots where there is time. What counts is how many turns of the screen showed nothing new, as that is what one feels: the page left some out, or the card was behind by more than a turn. Where more than one in twenty is missed it tries three, and keeps them only if that misses clearly fewer. That a picture takes longer than its turns is no reason: a length of two and a half turns always looked better with three, though nobody gained, and only 17 to 20 pictures a second were drawn instead of 23 to 29. Two are tried again after ten seconds, and what fails is tried again after twice as long. Fewer dots come last. One turn is never tried: it leaves time for fewer dots, and at Moser and in the court pictures came late with it. Coarser shapes are no step of it: on 28 December twice the allowed error saved a third of the triangles and under a millisecond of 24.

**What the first look in the fair showed.** Walking at Moser 59 turns a second showed something new, for 51 to 52 without, and 60 for 31 at the court with the dots of a slower card. But three things at edges were wrong, and none had shown in the garden, whose walls and gravel were too plain. Now it has a wall of bright stones behind its posts, a flick of the mouse, a walk that begins right after a leap, and a page that misses turns.

1. Streaks beside trunks. One picture has nothing behind a trunk, and the gap was filled with one place's colour. Drawn for the middle of its turns, no other picture had it either. Drawn for the last one, what is shown lies between two pictures, and what one lacks the other has.
2. Stretched strips after a leap. Where one will be was told by the number of turns, but a page that loads misses some. It goes by the clock now.
3. Strips on a quick turn. The eye is let no farther than a fiftieth beyond the two pictures (`within`), and what is left waits for the next one, as it did before. Also a dot's old place was only roughly told, up to some dots off at the edges. For one depth it can be told exactly, from the columns of the projection (`back` in `between.ts`).

A fourth thing showed while the door opens: "Destroyed texture used in a submit". Where the page is late the next turn comes before the card has got what the last one left for it. Then a second picture was begun though the first had not even gone out, both were kept in the same room, and when the number of dots changed that room was thrown away while one of them was still shown. The picture was black for a moment then. Now a turn knows of what is still due (`beatsOn`), what is under way or shown is never taken for another picture (`between.ts`), and the garden has a page that is late while the dots change.

## Leaves that stayed coarse with it

Films on the Mac mini showed leaves and grass at Moser coarse for as long as pictures were moved, also at rest. What
is sent to the card counts as unread until the card is through with it, and shapes wait while more than 12 MB are
unread. That count was only taken down where a picture ended by itself (`present` in gl.ts). A moved picture is
handed over before that, so the count only grew, and after 12 MB nothing finer came any more. Now it is taken down
there too. `tests/marquetry/between.mjs` tells how much counts as unread after each way: 3.9 and 7.5 MB before, 0
now. The numbers of pictures a second measured before this are too good, as much of the scene was still coarse.

A moved picture also had about 2 % fewer triangles than one that isn't. It takes in a little more at each edge, and
how fine a shape has to be goes by the angle of the whole height, so all shapes were held 6 % coarser. `widen` in
moved.ts now tells by how much the picture is larger, and a shape is as fine as without it.

Plants choose their versions by a rule of their own: the distance times how wide the view opens. That took the wider
picture for a wider lens, and a cypress at Moser stayed a version plainer than without. `widen` now gives back how
much of the height the window shows, and plants and the choice of window mirrors go by that. Left: two shaders in
bedding.ts and treeCrown.ts reckon open leaves in beds and the finish of far crowns from the projection as well, 6 % off and without
a step. To be mended with the next change that needs new shader files anyway.

The court was 11 % darker than without moved pictures, and other places up to 7 %. The eye opens by 24 x 16 spots
of the picture, and those took in what lies beyond the window's edges. Now they lie in the window only (`seenOf`).
At rest the whole picture also lay one dot to the right and one down: 61 dots more at each edge are half a pixel of
the page, and the browser puts pictures on whole ones. `edgeOf` takes a number that fits (62 at two dots a pixel).

**Hitches.** With all shapes there, pictures more than 34 ms apart did not get fewer. Two causes stood in the code. While the card had more than one turn's work before it, the page let the whole turn go, also the moved picture that costs next to nothing. Now only the next part of a picture waits for that (`full` in `beats.ts`). And a photograph that arrived sent all that waited to the card at once, a whole picture in one go. Now it is read into a room of its own and copied from there when its turn comes (`patient.ts`). On the Mac mini, beside the live site, new views a second went from 56 to 60 at the court, from 50 and 53 to 60 at Moser and from 50 to 59 in flight, and gaps over 34 ms from six to two (one run each).

After two of four leaps to one place the last picture of the old one stood for half a second, for 0.14 at the most
without moved pictures. There is nothing to move from one place to another, so the first picture there is now drawn
at once and not in parts (`leaps`). Whether that was all of it the Mac mini tells.
