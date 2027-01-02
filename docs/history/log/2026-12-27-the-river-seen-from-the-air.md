# The river seen from the air

27 December 2026 · Make trees and walking faster

Simon, 27 December 2026: "buttery smooth as well as looking extremely high quality". The Mac mini found flying at 45 m to be the weakest spot after Moser's garden: 30 to 41 of 100 pictures came late, also with everything loaded, and most of all on the first 300 m, from behind the entrance to the Seine.

## Found

In a container, a picture on that way has some 560 single draws and costs the page about 83 ms, where the bridge on foot has 94 and 47 ms. A third of it is the river's mirror: the whole fair drawn a second time, in every picture. It was drawn again after a step of 12 cm, whatever the height. In the air a picture is a metre further on than the last one.

## Changed

How far one may go before the mirror is drawn again now depends on how far off the nearest water in the view is (`riverFrom` in `src/renderer/riverCamera.ts`): a fiftieth of that less 20 cm, and 12 cm at least, as before. What water mirrors is looked up by the place on the water, so the mirror stays where it belongs and only turns by the step seen from there. On foot on the bridge the nearest water is some ten metres off, and there it is 12 cm as before.

A test flies towards the river and follows the light of a house on the quay, a tower behind it and the dome of the Invalides: at most 2.5 thousandths of a radian off, three dots of a picture of 1,248 rows, in rippling water, after 4.5 m.

Live page with this put in, in a container: the river is drawn in 23 of 104 pictures of the flight before the Seine, before in every one. 573 to 396 draws a picture, 89 to 69 ms.

## Open

- The times on the Mac mini, and a film of the flight: does the reflection step when the mirror changes?
- 148 of the draws are panes of street lamps, which "Panes of street lamps drawn at once" takes away.
