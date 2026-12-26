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

## The gaps wait too

The mini's list of a first visit to 55.4 names the rest of its 271 MB (`proof/first-visit`): 2,883 parts of files with 87 MB, from half a second after the gate's file was there until the door, 11 of the 22.9 seconds, and 23 MB of stored sun shadow, all 64 squares.

The gate's file has only the pieces that are drawn there, so its steps have gaps. `mend` in `store.ts` fills them while nobody waits for anything, a whole step for each gap. Behind the poster nobody waits for anything most of the time. So the page fetched again, in small parts, more than twice what the file had saved, and what the first view did lack stood in line with it. **Now gaps are filled once somebody can walk** (`mends` in the store). A piece that a view asks for comes at once as before.

**Of the stored shadow only the squares whose shade is in view** come before the door (`only` in `src/renderer/shadow.ts`), 42 of 64, and the others right after it.

The same built copy at 33 Mbit/s before and after: 32 to 4 MB of parts until the door, 23 to 16 MB of shadow, and the door after 52 s instead of 70 (in software, so only the difference in bytes says something about a card). From the mini's numbers about 95 MB fewer until the door, half of the line's time. Not timed on a card.

Second visit, from the mini's profile (8.4 s): the page works without a pause. 4.5 s are building, spread over hundreds of builders. How trees give way to each other (`growth` in `neighbours.ts`) is the largest single piece, half a second.

## Measured, and what I had wrong

The mini, 05:47 UTC, 100 Mbit/s, one run each, 55.4 / 55.5 / 55.6: one walks after 22.8 / 23.0 / 21.1 s, with 271 / 260 / 245 MB. **The gaps were not what the 87 MB were for.** With them off, 88 MB in 2,997 parts still come from the first drawing on until the door. In a container the card is only pretended and never says what it lacks, so the gaps were all that could be seen there. A count from a container says nothing about what views ask for.

What is left to ask for them are the views: the eye, the sun, mirrors, and what stands around. `stretch.mjs --only=visit --asks` writes who got how much, four times a second, to `asks-1.json`.

A trial with it: before the door mirrors and the sun only ask for what is eight times too rough for them, instead of twice (`aloof` in `chooser.ts`).
