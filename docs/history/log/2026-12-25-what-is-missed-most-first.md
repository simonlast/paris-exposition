# The first view comes in half the bytes, what is missed most first

25 December 2026 · Open the scene faster as detail grows

Counted on the live site from the first request to the first picture: 216 MB. The one file with the shapes of the first view was 88 of them, pictures 47, the first file of the library 15, the pictures of the gate 16, the rest 50. On a line of 20 Mbit/s the Mac mini let one walk after 149 s.

- That file held the blocks of the library that have the needed steps. Half of each block were other steps that nobody asked for. Now it holds the bytes of the steps themselves, packed in parts of 32 KB: 47 MB for the same 7,664 steps.
- The steps lie in the order in which the eye misses them, by what the card says when the list is made. The workers read them in that order and the page asks in that order. Before, they went shape by shape, and 16 reads of each worker soon waited for the end of the file.
- Whoever wants to go further than the pictures of the gate reach, and has waited four seconds, walks once no more than 2 % of what is seen is too rough. Full pictures and the last fine steps then come behind the open door, the rest of the file before anything that is only fetched ahead.

Tried: bigger parts save nothing (46.5 MB at 512 KB). Brotli saves 2 %.

Needs a new list of the first view, as each step now has a number that says how much it is missed. Not yet timed on a real card.

The order of the whole line changed as well, as everything used to come at once:

- The file of the first view waits for what the page builds from: transfers, reliefs, cloth, the first file of the library, the light. In a trial copy at 20 Mbit/s building the city began after 42 s instead of 67. Some 16 s of that are only because the earlier copy was served unpacked, so about 9 s are gained.
- Full pictures wait for the shapes. A blurred picture is easier to bear than a missing wall.
- The two large pictures of the ground, 10 MB, held up all building, though nothing is built from them. They now come beside it (`bring` in `src/ground/textures.ts`), and only the first picture waits for them.
