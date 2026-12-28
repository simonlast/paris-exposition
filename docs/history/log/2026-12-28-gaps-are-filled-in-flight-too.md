28 December 2026 · Keep nearby detail loaded while turning

## Found

On the Mac mini a page of the same build (55.40) flew at 23 or at 40 ms a picture, for as long as it was open. Every page that was opened in the air was a slow one. There 37 to 39 million triangles were chosen in place of 9 to 10, while as many showed.

The gate's file and the files of places have only the pieces that are drawn there (26 December). Where a piece is missing, what replaces it has to be drawn from everywhere, however far off, until the missing one has come too. That was fetched only after 60 pictures in which nobody asked for anything. In flight something is asked for in every picture.

Proved there: pages opened in the air had 7,150 steps that were drawn for others' gaps (111 MB), 38 million triangles and 42.7 ms a picture. One with 3,700 left (28 MB) had 15 million and 25.8 ms. A minute's stand at the bridge or at Moser filled none, only the entrance did.

## Changed

- Shapes that are drawn finer than anyone needs because of their gaps are filled in motion as well, those first that waste most: 250 KB a picture and 64 steps on their way at the most, behind what is plainly missed and before what is only fetched ahead (`fillGaps` in `src/marquetry/store.ts`).
- Not while the file of a place is coming, nor without room to spare. Gaps in what is needed so finely anyway do no harm, and wait for a quiet moment as before.

`renderProbe.gaps = true` keeps all gaps.

## Open

How long the filling takes from the air, and the flight with it.
