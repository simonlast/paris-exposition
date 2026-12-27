# A guess about the next photograph waits its turn

26 December 2026 · Open the scene faster as detail grows

Two mistakes since places have files of their own, both found by reading, neither timed on a card yet.

- **The guess cut off the photograph on the page.** As soon as a photograph opens, the page fetches what the next one needs. That took the place of the file that was still coming, and its first picture is four times rougher than the rest. So the sharp shapes had to come piece by piece. Since the dots draw in motion (release 55.3) the guess waits until the photograph is sharp, but no longer than 4 s, which a slow line needs for the file alone. Now it also waits until the file is there and what came of it is on the card (`foresee` in `src/app/world.ts`).
- **A click threw away what the pointer had begun.** The file sets out once the pointer has rested on a photograph for 0.12 s. The click then asked for the same file, which broke the first one off and began again. Now the same file goes on coming (`goTo` in `src/marquetry/reading.ts`, `bringDrawn` in `src/marquetry/store.ts`).

Only one file of a place comes at a time, and whoever asks for another one breaks the first off. That is right for somebody who goes elsewhere. Anything that only guesses must wait for `library.free()`.

## What is near comes before it is asked for

- **The first pictures of the three nearest photographs** come while somebody stands still, once their own view is sharp: 8 MB each, which is a complete picture four times rougher at nine places in ten (`likely` in `src/marquetry/places.ts`, `bringLikely` in `src/marquetry/library.worker.ts`). What lies ahead counts as nearer than what is behind. A jump there then has its first picture from the disk of the visitor's machine. It does not happen where the browser is told to save data.
- **A file that broke off goes on where it stopped.** Its parts of 1 MB stay on the shelf, and only the rest is fetched (`src/marquetry/wholeFile.ts`). Before, whoever pointed at one photograph and then at another began the first again from nothing.

Until all 289 places have files only the 24 that have one can be likely.
