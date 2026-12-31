# The river's mirror comes in strips, 31 December

In flight with the trackpad or the wheel 37 of 39 late pictures (over 25 ms of the card, 55.85 on the Mac mini, 1,173 pictures) drew the river's mirror. Such a picture took 25 to 31 ms, the others 8 to 12. Two thirds of them drew all of the mirror at once: it was half a second old, for the clouds, or the hand was not even enough to foresee the way.

Now, while one moves:

- The next mirror is drawn in up to eight upright strips, one in each picture. Before, it came in two halves of the things in it, one of which often held most of the triangles.
- One that is old, or lacks finer shapes, is replaced in strips too. Clouds pass about a dot in a second there, so that waits for a second instead of half of one.
- The way ahead goes by the mean of the last steps. In 27 made-up flights (three paces, three turns, three hands, 400 pictures each) the mirrors drawn at once fell from 363 to 161 with that, and from 116 to 34 with a hand that is uneven by a third.
- Fewer strips are taken when the last mirror stops serving sooner.

`npm run test:renderer -- strips` draws a view at once and in six strips: colour, smaller copies and depth are the same but for 4 numbers in a million, and no strip draws more than 41 % of the triangles where most stand in the middle.

Not timed on the card yet. Passes that run once for each strip cost a little six or eight times over, so all strips together take longer than the mirror did.

The first version made flying worse on the Mac mini (pictures over 34 ms with the wheel from 11 and 14 % to 20 and 23 %). In 185 pictures the last strip and a whole mirror came together: a hand that hurries reached the end of the old mirror just before the new one was there, and paid twice. Now the next mirror may come late while one moves, up to twice as far on, but never so far that its edge would show. With an uneven wheel in the test whole mirrors fell from 41 to 18 and all work on mirrors from 86 to 53.
