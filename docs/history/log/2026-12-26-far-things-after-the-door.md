# What is far away comes after the door

26 December 2026 · Open the scene faster as detail grows

On a line of 100 Mbit/s the Mac mini let a new visitor to 55.4 walk after 22.9 s, and 271 MB had come by then (55.3: 32.7 s, 315 MB). That is almost as long as the line takes for so much, so what need not come before the door must wait.

Two things came although nobody waits for them:

- **Full pictures of what hangs over 100 m away**, such as the shop windows on the bridge, when nobody can tell how sharp they have to be: 58 pictures, some 13 MB. They began as soon as the pictures of the first view were there, beside its shapes. Now they begin when the door opens (`settle` in `src/renderer/keep.ts`).
- **The light of rooms far from the gate**, 4 MB (`lightRooms` in `src/app/world.ts`). A photograph opened in the first seconds waits a third of a second longer for it.

Counted here with a pretended card, up to the door: 150 MB where it was about 175 for somebody who stands still. The mini counts some 90 MB more than that, and its list of files is still to come. Not timed on a card.

What is left, in MB: the first view's own file 31 (see below), heads of the library 15, light and shelter 11, trees 8, the shapes that builders need 9, small pictures 7, the pictures one looks round in 11, scripts 10.

## The first view's own file in two halves

Of the 31 MB of that file the first 7.5 make the picture complete, and the other 23 only make it finer. They came together, beside pictures without which the page can't open. Now the first 8 MB are asked for alone. The rest follows with low priority once the page is built and the pictures it asked for have come (`inTwo` in `src/marquetry/wholeFile.ts`, `rest` in `reading.ts`). While the scene is put together the line has nothing else to do, so the first view is as sharp at the door as before.

A built copy through 33 Mbit/s: 90 MB until the scene is put together, where it was 113, and the finer half came in the 6 seconds after, before the first picture was drawn. It reached the door and went on without an error. Not timed on a card.

A file whose first complete picture needs more than 8 MB goes on at once. Whoever goes elsewhere meanwhile stops it as before.

Looked at and left: the trees (8 MB) are random numbers to any packer, and differences between leaves pack no better.

`tools/proof/stretch.mjs` now writes `files-1.json` beside its results: every file and part that came until the door, with its time and bytes.
