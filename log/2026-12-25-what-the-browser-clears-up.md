# What the browser has to clear up, and what the card keeps while it draws

The page made 10 MB of small lists and objects in every picture while somebody walks, counted
with `node tools/ownWork.mjs 60 --garbage`. The browser clears them up in pauses of its own.

## Worked

- `lay` in `src/marquetry/again.ts` wrote down in nearly every picture where values go that many
  draws hold together, in lists made anew. It keeps them now and lets them grow. A value that
  nobody holds any more leaves a gap, and the gaps go when the list is full.
- A new draw no longer has the watched ones chosen again if every name is watched by two.
- `levelFor` in `src/renderer/keep.ts` goes by plain numbers and works out one logarithm instead
  of one for each place. Same answer in 3,000 random cases.
- Together 10.0 to 6.3 MB a picture. The trees' lists (`show`, `crownShare`, `bender`) are 2.2 of
  what is left.
- An idea, not proven yet, for the 1.6 GB that the graphics process of a Mac holds under a name of
  nobody's: they lie in 128 KB pieces, and that is the size of the blocks in which Apple's cards
  keep all the triangles of a pass until it is finished
  ([buffer.rs](https://github.com/AsahiLinux/linux/blob/asahi/drivers/gpu/drm/asahi/buffer.rs) of
  the free driver for Linux). That driver gives three times what a pass needs, "same logic as
  macOS". `node tools/proof/roomOf.mjs triangles` puts it to the test on a Mac.

## Did not work

- Counting every 16 KB over 200 pictures: the browser ran out of memory. 128 KB and 60 pictures do.
