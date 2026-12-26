# As many dots in motion as there is time for

26 December 2026 · Draw extreme detail everywhere efficiently

In motion the scene had 2.4 million dots on every machine, 40 % of a 14-inch MacBook's, also where the card was done long before the next picture.

## Built

`stagesOf` in `src/renderer/dots.ts`. While one moves it notes how long after the one before each picture comes. Who then stops and sets off again gets the next stage, 3.4, 4.8 and at last 8.3 million dots, if nearly all pictures came in time (the numbers stand at the end). A picture in motion never grows, as making room for another size may cost a moment. Not timed on the Mac mini yet.

## Tried and left out: several pictures together fill in the dots

Each picture is drawn a part of a dot aside, and what is kept of the ones before has all dots of the screen (temporal upsampling). Example scene with letters, stone, leaves and thin bars, 1.57 dots of the screen to one drawn, 4 samples each, difference to a picture twice as fine as the screen, in steps of 255:

|                | as now | several together | all dots drawn |
| -------------- | ------ | ---------------- | -------------- |
| eye at rest    | 14.8   | 10.7             | 6.7            |
| walking        | 16.3   | 12.9             | 6.7            |
| turning slowly | 14.8   | 11.5             | 5.5            |

It gets about 40 % of the way, but only if all pictures of surfaces are read 0.65 of a level finer in motion; without that hardly any of it. That number would have to go into every drawing program, and two passes over all dots of the screen come on top. Worth another look if there is no time for more dots at Moser's garden once its frames are shorter.

On the Mac mini it never took effect, though 97 to 100 % of the pictures at the entrance came in time. The time was taken until the page heard that the card was done, and the page only hears that between two pictures. So a card that needs 8 ms looked as if it needed 16. Now the pictures themselves tell: where 95 of 100 come in time, more dots are tried when one next sets off. If more than 15 of 100 are late then, the number falls again within a dozen pictures, and nothing is tried for a minute, then two, then four.
