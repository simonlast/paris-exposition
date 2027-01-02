# Trees after a jump

26 December 2026 · Draw extreme detail everywhere efficiently

After a jump to Moser's garden or the grove only about a third of the pictures of the first 3 s came within 33 ms, the longest after 90 to 190 ms (Mac mini, 55.16). Profiles of the live page in a container, which is several times slower, showed two long pieces of work on the page.

- **The nearest trees**, some 370 ms at the grove and 170 to 220 at Moser's garden, all in the first picture. Most of it went into finding clusters of which neighbours have left nothing. The shader draws those with no size anyway, so after a jump they now stay listed until the worker has found them. The leaves within reach of the eye come from the worker too. Until then the crown shows them all, as it does for any tree a step further off. The balls round the clusters no longer work out the tree's bend for every single ball anew (2.6 times as quick).
- **The stored light around the visitor**, 190 to 250 ms. That one was the test's own doing: with an observer on the page all 75 blocks went to the card in one picture. Visitors get 8 a picture in flight and 2 at rest. `asVisited: true` in `renderProbe` now has tests get it the same way. So earlier times of the first pictures after a jump, taken with an observer, are longer than what visitors had.

The live page with the lines for the trees changed, without the quicker balls: longest task after the jump to the grove 319 ms instead of 523, all others of the next 5 s under 80. Moser's garden 155 instead of 382, then under 90. One run each, in a container. Not seen on the Mac mini.

What is left in the grove's first picture is mostly those balls, 133 ms before they were made quicker.

## The next longest pauses

Same page, container and two jumps, picture by picture.

- **Clearing up.** The grove's longest picture, 280 to 470 ms and some 3 s after landing, was the browser looking for memory nobody holds. We ask for that ourselves (`clearUp`), from 10 s after the door for up to a minute. Now it waits until the view has rested for a second and is whole, for half a minute at most. The search itself takes as long as before.
- **Stored light.** 75 blocks come with a jump, some 3 to 4 ms each here, and the page read them two to eight a picture. A worker reads them now (`cellsBeside.ts`), and what waits takes no more room than before.
- **The balls round a grove's clusters** were made for all trees near by in the first picture, 70 to 130 ms. Now six trees get theirs in each picture. Until then the ball of the whole tree stands for each cluster, so for a few pictures the card gets some leaves that are out of sight.

Not timed as a whole: the container's times differ by a third from run to run, as another run of the same page showed. The Mac mini has to tell.
