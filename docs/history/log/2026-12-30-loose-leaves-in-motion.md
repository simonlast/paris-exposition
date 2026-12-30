# Loose leaves may be one dot off while one moves, 30 December

The slowest known place on foot is the Cour des Métiers, and there the beds set the pace. With twice the allowed error for everything the Mac mini draws a picture there in 13.5 ms in place of 20.0, in Moser's garden in 16.2 for 19.4 (sum of passes, two rounds that agree within 0.8 ms). Of 8.1 million triangles 1.3 are left.

Those are leaves, many to a dot. The beds alone, rebuilt from their 20,237 plants at the full number of dots, can't be told apart enlarged three times with half a dot of error and with one. With two dots leaves look larger. So where somebody moves, and the picture has fewer dots anyway, each leaf of a dense mass may be off by one of these dots (`loose` in `src/marquetry/joined.ts`). Walls, statues and stems stay at half a dot, as an outline that moves by a dot can be seen.

At rest nothing changes. What a place needs is still told as at rest, so the finer leaves are all there in the first picture after stopping: `npm run test:renderer -- fewerDots` looks at both. `renderProbe.loose = 1` is as before.

Found by the way: that test fails in the cloud on live as well. 0.7 % of the numbers of the first picture at rest differ from the later ones, with this change and without it alike.
