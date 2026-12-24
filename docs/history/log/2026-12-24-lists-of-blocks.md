# The list of what is drawn is up to 48 times shorter

24 December 2026 · Renderer · no pull request yet

## Worked

- **One number for 48 corners** (`blockOf` in [shows.ts](../../../src/marquetry/shows.ts)). The card chooses pieces and then wrote down each corner of each chosen triangle, 4 bytes each, though only about one triangle in forty shows in the end. Now it writes one number for each block of 16 triangles: which piece, and which block of it. The bare draw looks the corners up itself, and only the triangles that show get their corners written out.
- **Which groups.** Only those that nobody else reads: draws of the eye that repeat, once they have been drawn bare twice. If a group gets another shape or finish, it goes back to corners until the same holds again. The rule is `block()` in [chooser.ts](../../../src/marquetry/chooser.ts).
- **What shows has room for the worst case.** One triangle for each sample of the picture, as before, so nothing can be missing.
- The pictures of `check:webgpu` are the same, with groups in blocks and without.

## Did not work

- At first no group ever turned to blocks: draws made before a frame repeats counted as "not bare" for good. The test only noticed because it asks that something shows.
- Fewer looks at the same corner, by drawing with an index into each piece: over all pieces there are 1.12 corners looked up for each triangle at best against 3 now, but most pieces hold too many corners for the short index it would take. Set aside.

## Open

- True times need a Mac. What it saves is the pass "pieces: whole" and memory.
