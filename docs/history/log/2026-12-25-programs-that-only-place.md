# Programs that only place a corner become alike

25 December 2026 · Prove the new renderer is better

What finds out which shapes show draws them first without a finish. On a computer that has never seen the
fair, its 68 programs took 15 of 120 s of compiling, although they all do the same: place a corner. Their
texts still held what a finish would have read, such as normals, colours and places in the shadow map, and
so 57 of them differed.

- `src/marquetry/placed.ts` keeps only what the place hangs on. It goes by names: one that is needed anywhere
  is needed everywhere, so it may keep too much and never too little. What it can't read stays whole.
- Numbers, pictures and attributes keep the places that the whole program gives them. Numbers at the end
  that nobody reads are not written down.
- Of 90 texts of joined shapes, taken from the live page (release 54.1) as it opened in a container, 14 are
  left. Those truly place differently: numbers stored coarser or finer, wind, tufts, a step towards the eye.

Measured on the Mac mini before it was built: the same text again costs 0 to 2 ms instead of 200, also with
another side left out. A picture more in the group makes it cost the full 200 again. In 62 of the 68 the
first stage sees the same pictures.

A second find of the same kind: the leaves of a tree crown at (7, -202) stopped the page for 133 to 217 ms, because
the size of its shape stood in the text of its program and no tree of that size had been met before. Where the
attributes of such a draw begin, their steps and the number of its vertices are now read from a small buffer
(`readsOf` in `src/marquetry/gl.ts`), so every size is the same program.

The other stop on the esplanade, 100 to 130 ms a second after one stands still by the water, is also a program that
the build had never met: the page translates its text in the middle of the walk. That one belongs in what the
build looks at (opening).

Not measured yet: the 68 programs with these texts, and the first visit as a whole. The step also has less
to work out for each corner, but a card's compiler had most likely left that out already.
