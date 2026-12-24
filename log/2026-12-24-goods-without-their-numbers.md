# The goods of shops come without whole shapes

24 December 2026 · Open the scene faster as detail grows

- **Asked.** The same. Before the fair opened, the page fetched 18 displays of shops and the gilded groups of the bridge
  whole, about 52 MB, and drew them from pieces that it fetched as well.
- **Now.** A file of its own that holds shapes is read through `shapesOf` (`src/workshop/arrivals.ts`). The build that
  cuts the library takes these shapes in like those of the workshop, and the page gets what it still reads of them.

## Worked

- Nothing is said about shops there. Whatever loads shapes from a file can take that way: a name and how to load it.
- Lists that lie between others (`InterleavedBuffer`) are taken apart first, as a file of lists can't hold them.

