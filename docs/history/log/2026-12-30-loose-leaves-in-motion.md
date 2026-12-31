# Loose leaves may be one dot off while one moves, 30 December

The slowest known place on foot is the Cour des Métiers, and there the beds set the pace. With twice the allowed error for everything the Mac mini draws a picture there in 13.5 ms in place of 20.0, in Moser's garden in 16.2 for 19.4 (sum of passes, two rounds that agree within 0.8 ms). Of 8.1 million triangles 1.3 are left.

Those are leaves, many to a dot. The beds alone, rebuilt from their 20,237 plants at the full number of dots, can't be told apart enlarged three times with half a dot of error and with one. With two dots leaves look larger. So where somebody moves, and the picture has fewer dots anyway, each leaf of a dense mass may be off by one of these dots (`loose` in `src/marquetry/joined.ts`). Walls, statues and stems stay at half a dot, as an outline that moves by a dot can be seen.

At rest nothing changes. What a place needs is still told as at rest, so the finer leaves are all there in the first picture after stopping: `npm run test:renderer -- fewerDots` looks at both. `renderProbe.loose = 1` is as before.

Found by the way: that test fails in the cloud on live as well. 0.7 % of the numbers of the first picture at rest differ from the later ones, with this change and without it alike.

## Only in thick masses, 31 December

On the Mac mini this saved the court 6.7 ms of 29.4 (sum of passes, 1799 by 1168 dots). But while walking in Moser's garden the grass in the joints of the paving turned into dark spikes, and orange flowers far off into flat triangles, which jumped back on stopping.

Two causes. First, a blade that stands alone, or a flower among leaves, is found at once when it is off. A leaf among many of the same green isn't. So now a mass must be thick: its leaves cover at least half the disc of its ball, and their colours lie within a quarter of the mean. `tests/thickPlants.test.mjs` works this out from the shapes and holds the list (`src/plants/thickPlants.json`) to it. Grasses that the shader moves are left out, as their error has not been measured. The core knows only `userData.thick`.

Second, the steps of a plant end in a cliff: from 485 triangles straight to 4, about 9 dots wide. Twice the allowed error brings that cliff to where a plant is 30 dots wide. So the allowance grows from none at a radius of 16 dots to all of it at 32 (`loosely` in `src/marquetry/chooser.ts`).

Counted from the shapes of the live page, with nothing hidden left out, the court draws 19.9 million triangles in place of 38.2, and 16.1 with every mass loose. Moser's garden draws 54.2 for 56.1.
