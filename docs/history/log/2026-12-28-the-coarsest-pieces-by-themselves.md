28 December 2026 · Keep nearby detail loaded while turning

## Found

By the Greek house the card took 2.2 ms of each picture to choose the pieces, at Alsace 3.95. The lists of the live 55.45, read back from the card and gone through in Python, tell what for: nearly all of it goes to the garden plants, 100,000 of which are in view there, most of them 200 to 400 m away.

Pieces are looked at in chunks of 64 that follow one another in a shape. A chunk is passed over if all in it are finer than can be seen, but never one with the coarsest pieces, which nothing replaces. Far away a plant is one such piece of about eight triangles, and it shared its chunk with 63 much finer ones. So the card looked at 5.4 million pieces for the 120,000 that could matter, in 120,000 groups of its own of 64. At Alsace it is 10.5 million for 250,000, about as much more as choosing takes longer there.

## Worked

- The coarsest pieces of a shape have chunks to themselves, and the others begin their own (`insideOf` in `src/marquetry/chooser.ts`). In the same view 120,000 pieces are looked at instead of 5.4 million.
- A chunk of a single piece is written from the end of the list of work, and 64 of them share a group (`single`). In the same view 2,000 groups instead of 120,000.
- What is chosen is the same piece by piece.

It costs a pair more for each copy whose coarsest pieces shared a chunk: 4.26 million pairs for 3.06, about 35 MB on the card.

## Open

Not timed on the Mac mini yet.
