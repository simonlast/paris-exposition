# Written down before one moves

Draws are written down once and repeated, and all of it is there twice, as the card can't write into numbers it still draws with. The second one was only made when something first moved. Since each group draws only what shows from the second picture on (`2026-12-31-first-pictures-whole.md`), nothing had used it by then, so whoever flew off right after the opening waited for all lists of the scene in one picture: some 40 ms more on the Mac mini.

Counted in software, a scene of 430 draws that opens and then moves: 1,408 draws written in the first moving picture, 50 before that change, none now. Two of the 72 parts are written for the second one in each picture, also at rest (`writeEarly` in `src/marquetry/again.ts`).

Not mended: when the list of what shows needs more room, everything is written down again in two pictures. That was so before and comes only when it doubles.

Test: "What draws while something moves is written down before" in `tests/marquetry/again.test.mjs`.
