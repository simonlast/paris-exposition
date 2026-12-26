# Shapes come block by block, what is missed most first

24 December 2026 · Open the scene faster as detail grows

- **Asked.** Simon, 24 December: "its taking a very very long time to load initially. we should optimize that too", and
  "the lazy loading is a bit slow. you can see the more detailed stuff come in". A first visit brought 517 MB of shape
  files, whole ones of 1 MB, some up to 8 times. The page read 26 % of that.
- **Now.** Every 32 KB of a shape file are packed by themselves, and the first file says how long each block is. The
  worker asks for the blocks that hold a step (`Range`), neighbours in one go. A block that is there or on its way isn't
  asked for again. Joined, the blocks are still a file that any gunzip reads.
- **Order.** `src/marquetry/wishes.ts` starts the step that is missed most, however late it was asked for. Whoever asks
  again changes its rank, and with 0 gives it up.

## Worked

- Esplanade in a cloud container, a card that chooses but draws nothing, 200 MB of room: 22 MB of blocks out of 124
  files until it opened, 82 MB out of about 255 after rest and a short walk. The first file with the simplest steps is
  22 MB as before.
- Blocks cost little: all files together grew from 1,090 to 1,109 MB. At 16 KB it would be 2.7 % and at 8 KB 4 %.
- The way files are laid out no longer counts as a change of the shapes, so the shadow map from the Mac stays valid.

## Did not work

- tools/pretend.js as it is leaves out the choosing of steps, so a first count showed no blocks at all. To count what a
  view fetches, let the card compute and leave out only the drawing.

## Open

- The seconds on the Mac mini and over the real network.
- 150 MB are still fetched ahead after the opening, as whole files (`ahead` in library.worker.ts).
- The visitor's way is not foreseen yet.

## Afterwards

- Every block of 32 KB went through a file, a stream and an answer of the browser (`Blob`, `DecompressionStream`,
  `Response`), which look small to it and are cleared away late. Now the worker unpacks a block in one call with the
  unpacker that comes with three.js, in 0.55 ms, about as long as before. What that saves is still to be measured on the
  Mac. A first count of 900 MB more after a walk did not hold when it was repeated: it was nearer 100.
