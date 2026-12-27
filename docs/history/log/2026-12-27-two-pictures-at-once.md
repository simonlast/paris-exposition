# Two pictures at once

A graphics card can place the triangles of the next picture while it still finishes the dots of this one. It does so only if the next picture writes nothing that those dots read. If it does, that step waits, and with it all that comes after.

`ranges-1` had shown that something waits. It took 3.7 ms off "pieces: chunks" at Moser's garden, and the picture was no faster: the same time turned up in the next step.

A trace of the live page while walking (55.32, every pass with what each stage reads and writes) names three things that each picture wrote over while the last one was still being finished:

- **The buffer with the numbers of all programs** (`gl.ts`), at each handover to the card.
- **The numbers of repeated draws** (`again.ts`), by the page and by the card, in every picture in which the eye moves.
- **The table of slots** (`chooser.ts`), as garden plants said that their dots read whatever their corners read. They don't.

While places arrive, the lists of shapes were a fourth, for the same reason as the third.

Now numbers go into a buffer that the card is done with, up to six in turn, and repeated draws have their numbers twice and change sides whenever something changed. Dots of garden plants claim only what they read. At rest nothing is written and nothing changes sides.

`renderProbe.waits = true`, set at any time, puts numbers over the last ones as before, so one build measures both. What dots claim stays mended.

## Seen

- The same trace on a test scene in motion: no picture writes any more what the last one's dots read.
- `again.test.mjs` holds that for repeated draws.

## Open

- The time on a Mac. If the card does overlap them, a picture at Moser's garden may take little more than its finishes and what follows them, about 14 of 22 ms. How far a Mac goes along is not known.
- Memory: up to 40 MB for five more buffers of 8 MB, made only when needed.
