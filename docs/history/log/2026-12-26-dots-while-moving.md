# As many dots in motion as there is time for

26 December 2026 · Draw extreme detail everywhere efficiently

In motion the scene had 2.4 million dots on every machine, 40 % of a 14-inch MacBook's, also where the card was done long before the next picture.

## Built

`stagesOf` in `src/renderer/dots.ts`. While one moves it notes how long each picture takes from its begin until the card is done. Who then stops and sets off again gets the next stage, 3.4, 4.8 and at last 8.3 million dots, if nine in ten pictures would still be done in 13 ms even if all of their time went into dots. If half of them take over 16 ms it goes back at once, and tries nothing for 20 s. A picture in motion never grows, as making room for another size may cost a moment. Not timed on the Mac mini yet.

## Tried and left out: several pictures together fill in the dots

Each picture is drawn a part of a dot aside, and what is kept of the ones before has all dots of the screen (temporal upsampling). Example scene with letters, stone, leaves and thin bars, 1.57 dots of the screen to one drawn, 4 samples each, difference to a picture twice as fine as the screen, in steps of 255:

| | as now | several together | all dots drawn |
|---|---|---|---|
| eye at rest | 14.8 | 10.7 | 6.7 |
| walking | 16.3 | 12.9 | 6.7 |
| turning slowly | 14.8 | 11.5 | 5.5 |

It gets about 40 % of the way, but only if all pictures of surfaces are read 0.65 of a level finer in motion; without that hardly any of it. That number would have to go into every drawing program, and two passes over all dots of the screen come on top. Worth another look if there is no time for more dots at Moser's garden once its frames are shorter.
