# The fair is built while the large files still come

24 December 2026 · Open the scene faster as detail grows

- **Asked.** Simon, 24 December: "its taking a very very long time to load initially. we should optimize that too".
- **Now.** The page begins with the files that building needs: lists of shapes, small pictures, the ground. The simplest
  steps of all shapes (22 MB), the bounced light (15 MB) and the light of the sky (2 MB) come while it builds, each
  awaited where it is used. Trees come first of all, as workers need seconds for their wood.
- **How.** `unzipBeside` (`src/beside.ts`) fetches and unpacks a file in a worker. The page itself takes nothing off the
  line while it builds.

## Worked

- Built site in a cloud container on a line of 100 Mbit: the bridge is begun after 8.2 s instead of 12.3, the shapes are
  ready for the card after 21.7 s instead of 26.5, one run each. Look at when each file is asked for and when each stage begins, not
  only at the sum of both.

## Did not work

- Everything asked for at once: the 22 MB that are needed last held up the lists that are needed first.
- Letting the worker go after each file. A new one can't start while the page is busy, and the
  large files were asked for 1.3 s later (9.7 s against 8.3).
- Large files behind the first ones, but trees after the card was there: the pavilions waited 4.6 s for wood.

## Open

- The seconds on the Mac mini and over the real network.
