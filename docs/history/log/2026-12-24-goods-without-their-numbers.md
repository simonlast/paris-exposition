# What comes in pieces no longer comes whole as well

24 December 2026 · Open the scene faster as detail grows

- **Asked.** Simon, 24 December: "its taking a very very long time to load initially. we should optimize that too". Before
  the fair opened, a page fetched the goods of 18 shops and the gilded groups whole (52 MB), and lists of numbers of
  finished shapes (36 MB), and drew most of it from pieces that it fetched as well.
- **Now.** 11.6 MB instead of these 88. A built page at the entrance fetches 179 MB until its first view is there, counted
  in a cloud container. The live one fetched 561 MB on the Mac mini.
- **How.** A file of its own that holds shapes is read through `shapesOf` (`src/workshop/arrivals.ts`). The build that
  cuts the library takes these shapes in like those of the workshop. Nothing there is about shops: a name and how to load
  it is all.

## Worked

- Ask who reads each list, by its place in the code, before mending anything. Nearly all numbers were kept for one
  reader, `layouts` in `src/renderer/alike.ts`, which writes lists in one kind of numbers. The new list now says which one
  it came from (`turned` in `src/marquetry/apart.ts`), so it needs no numbers either.
- What the page asks of numbers it can be told instead: whether a colour is opaque is worked out at the build.
- The same 1,634 joined groups as before, with the same shader texts, counts and 8,957 cut shapes. In four the stored
  boxes differ, as a box from the build has more digits than one from short numbers.

## Did not work

- The first try saved nothing on most lists: the question whether a list is empty reads its length, and the build took
  that for a reader. `renderProbe.aside` is for such questions.

## Open

- What is left before the opening: first shapes 22 MB, bounced light 15, trees 10, ground pictures 10, small pictures 5.
  Better packing of the bounced light would save 2 MB of 15.
- The seconds on the Mac mini.
