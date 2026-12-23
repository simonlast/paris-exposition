# The card makes its programs while the files load

23 December 2026 · Open the scene faster as detail grows

The new renderer opened in 102 s the first time on the Mac mini and in 33 s the second time. The old one took 36 and 22 s.

**Found by reading the code.** WebGPU finishes a program for each way of drawing with it: which finish, onto what kind of picture, with which vertices. `src/marquetry/gl.ts` asked for one when something was first drawn, and waited for each in turn. The old renderer asks for all of its programs together and lets the driver make them side by side.

## Worked

- `src/marquetry/ahead.ts` writes down every way that was drawn with. `over.keep()` gives them with the translated shaders for the file that `tools/makeShade.mjs` makes with the site. When the page opens, the card is asked for all of them at once, while the files of the scene are still coming. What is not in the file is made when it is drawn, as before.
- Two programs with the same text now share one way of drawing.
- `tests/marquetry/webgpu.mjs` draws all small scenes again with such a file: the same pictures, and every way was asked for before the first draw.

## Did not work

- The text that tells two ways apart depended on the order in which they were put together, so none of them was found again. The test showed it.

**Open:** the seconds this saves are for the Mac mini to say. A file made without a graphics card lacks the ways that only a Mac has.
