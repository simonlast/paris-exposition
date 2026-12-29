# The shapes of the gate come while the city is built

29 December 2026 · Stop loading jitter while moving

- **Found on the Mac mini:** live 55.56 straight to the net, on a fast line, has two seconds in which nothing comes. The page builds the city then. 8.4 of the gate's 38.7 MB of shapes were there after 1.6 s, and the other 30.3 were asked for only when all was built, after 4.4 s. They came in 0.4 s, but had to be unpacked after that, and the full pictures and the shapes were the last things ready (5.63 and 5.66 s, the programs 5.41, the pieces joined 5.37).
- **Now** those 30 MB are asked for as soon as all that the page is built from is here (`rest` in `src/app/world.ts`). A slow line is still busy with that until the end of the building, so there the order stays as it was.
- The outlines of far shapes (6 MB), which the door doesn't wait for, followed right behind the gate's shapes. They now wait for the full pictures of the first view as well, or they would come before them.
- **Not timed yet.** From the record I expect about a quarter of a second at the door on a fast line. The rest of the two seconds is the page's own work on the city, which no order of files shortens.
