# Packing shapes in half the time

After a leap to Moser's garden the picture is finished in 7 s on the Mac mini, and 512 steps of
shapes are being read all the time, also with several readers.

## Worked

- A profile of a reader over 10,381 steps: of 3.5 s only 0.9 go into unpacking and joining the
  vertices, 2.6 into packing them anew for the way to the card (`src/marquetry/packed.ts`).
- Packing takes 1.3 s now, and the result is the same to the last bit. The least and the most of a
  word, its halves and its quarters are found in one go instead of seven. A word that is the same
  in all vertices is passed over at once. Parts of words go to their place without a list between,
  and corners fill a word before it is written.

## Did not work

- To count in whole numbers all the way changed nothing that could be measured.
- Not tried: files that hold the packed form, so that a reader only unpacks. They would be larger.
