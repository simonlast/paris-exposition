# The same version makes the same files, 30 December

Two builds of one commit on the Mac mini differed in 332 of 4,760 files. Two causes:

- **The order of the shapes.** The page hands them over as its workers finish, and they come back as they are cut. The files were laid out in that order: 23 of 1,565 files of shapes held the same pieces in other places, and with them all 289 lists of places. Opened twice, the page itself gave the same 6,720 shapes to the last bit. Now they are laid out by their marks (`tools/inOrder.mjs`).
- **The first view.** What it needs is drawn and counted on a real card, and a card never draws the same way twice. A hosted machine takes the list that is kept in `tools/shade/first.json`, but a Mac made a new one in every build, so what was measured there was not quite what went live. It now keeps that list too, until shapes, code or shaders are new. `ANEW=1` looks again.

A list from before this change doesn't say which shaders it was counted with, so the next pack brings a new one once.

Checked on 60 by 40 metres at the entrance, built twice each: before, 415 of 545 files differed, now none. The second pair took its cuts from the cache, so `tests/marquetry/inOrder.test.mjs` also shuffles the shapes. The whole fair is still to be built twice on the Mac mini.
