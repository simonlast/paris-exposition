# Shapes go to the card packed

In a piece all vertices lie close together. So the helper that reads the files writes each number
as how far it is from the least one in its piece, in as few bits as that piece needs
(`src/marquetry/packed.ts`). A small program on the card lays vertices and corners out as before.

## Worked

- 2.4 times less to hand over: 316 MB of real pieces became 132. Of 29,000 pieces from the whole
  fair none differs by a bit from what the page laid out itself.
- Many pieces go in one write and one pass on the card, instead of one or two writes each.
- Packing takes the helper 7 ms a megabyte. The first way took 15, with lists of its own for every
  number and a call for every value.
- `check:webgpu` and `check:hard` draw this way now. `hard.mjs --whole` sends pieces as they are.
- With far too little room a view ended coarser than it must. Right after a change of coarseness it
  needs up to a tenth more for an answer or two, as other pieces hide less and the sun's squares
  still want what they had. A small excess now has to last four answers (`lasts` in store.ts).

How much time it saves in the fair is not known yet: only a Mac's card can say.

## Did not work

- One write for many whole pieces, which the card then copies to their places: same picture, no
  time saved. The time goes into the bytes.
- For the coarseness: to remember the finest notch that did not fit, and to give the view all room
  for a moment once it rests. Both ended coarse as often as before, since the need itself jumps.
