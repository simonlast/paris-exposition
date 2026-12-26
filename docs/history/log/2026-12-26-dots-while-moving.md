# As many dots in motion as there is time for

26 December 2026 · Draw extreme detail everywhere efficiently

In motion the scene had 2.4 million dots on every machine, 40 % of a 14-inch MacBook's, also where the card was done long before the next picture.

## Built

`stagesOf` in `src/renderer/dots.ts`. While one moves it notes how long after the one before each picture comes. Who then stops and sets off again gets the next stage, 3.4, 4.8 and at last 8.3 million dots, if nearly all pictures came in time (the numbers stand at the end). A picture in motion never grows, as making room for another size may cost a moment. Not timed on the Mac mini yet.

## Behind a switch: several pictures together fill in the dots

With `?gathers` each picture is drawn a part of a dot aside, and what is kept of the ones before has all dots of the screen (temporal upsampling, `steady.ts`). Test scene with letters, stone, leaves and thin bars, 1.57 dots of the screen to one drawn, 4 samples each. The numbers are the difference to a picture twice as fine as the screen, in steps of 255:

|              | as now | several together | all dots drawn |
| ------------ | ------ | ---------------- | -------------- |
| walking      | 16.3   | 12.8             | 6.7            |
| turning fast | 14.0   | 10.7             | 5.3            |

The number says less than the picture. Letters and stone are nearly as sharp as with all dots, leaves a little sharper than now, bars thinner than a dot about the same.

What made the difference, against a first try the same night that gained half as much:

- On a flat face depth is read between the drawn dots. The nearest depth around, as usual for this, moved ground and walls by up to a dot, and that blurred them.
- Each picture counts mostly where its own dots lie: a dot of the screen half a drawn dot away gets a third.
- Four pictures' worth is kept, not ten or sixteen. More is softer while one walks, as it is read between its dots each time.
- How long something has been kept is not stored. It gained nothing, and nor did a test of depth for what was hidden before.
- All pictures of surfaces are read finer, by as much as each picture has fewer dots. Without that half the gain is lost. Marquetry writes that into every program when it is opened with `finer`, and only then, so the shaders of the usual way stay the same.

With 1.9 dots to one drawn, a third fewer than now, it is about as sharp as now. So it can also buy time.

Starting points were AMD's FSR 2 and the one in three.js, both under the MIT licence. No code was taken over. Not seen in the fair and not timed: the last two passes have all dots of the screen, 5.9 instead of 2.4 million on a MacBook.

## On the Mac mini

On the Mac mini it never took effect, though 97 to 100 % of the pictures at the entrance came in time. The time was taken until the page heard that the card was done, and the page only hears that between two pictures. So a card that needs 8 ms looked as if it needed 16. Now the pictures themselves tell: where 95 of 100 come in time, more dots are tried when one next sets off. If more than 15 of 100 are late then, the number falls again within a dozen pictures, and nothing is tried for a minute, then two, then four.
