# The card makes its programs while the files load

23 December 2026 · Open the scene faster as detail grows

The new renderer opened in 102 s the first time on the Mac mini and in 33 s the second time. The old one took 36 and 22 s.

**Found by reading the code.** WebGPU finishes a program for each way of drawing with it: which finish, onto what kind of picture, with which vertices. `src/marquetry/gl.ts` asked for one when something was first drawn, and waited for each in turn. The old renderer asks for all of its programs together and lets the driver make them side by side.

## Worked

- `src/marquetry/ahead.ts` writes down every way that was drawn with. `over.keep()` gives them with the translated shaders for the file that `tools/makeShade.mjs` makes with the site. When the page opens, the card is asked for all of them at once, while the files of the scene are still coming. What is not in the file is made when it is drawn, as before.
- Two programs with the same text now share one way of drawing.
- `tests/marquetry/webgpu.mjs` draws all small scenes again with such a file: the same pictures, and every way was asked for before the first draw.
- `tools/makeWays.mjs` lists the ways when the site is built. `tools/pretend.js` lets the card there say that it can do what one in a Mac can, and it draws nothing, so a machine without a graphics card writes down in 70 s what a Mac will ask for. Whether it hits all of them is for the Mac to say: `renderProbe.over.makes.told` counts what was asked for, taken and unknown.
- The page waits for the card before the first picture. Without that it asked again for 62 of 238 that were still being made. In software drawing with a list of its own, all 220 ways were ready and none was made while drawing. The first picture then kept the page busy for 1.6 s, before for 53 s.
- `tools/library.mjs` took a maker that the system had stopped for lack of memory for one that was done, and built the site from the shapes of an older fair. It now stops with an error.

## Did not work

- The text that tells two ways apart depended on the order in which they were put together, so none of them was found again. The test showed it.
- Asking for all ways in one go held the page up for 12 s in software, as it stands still while more is sent than the card can take. Now 16 are on their way at a time.
- Listing the ways with real files for the card needed over 5 GB there, and it broke off. Nothing is sent now.

**Open:** the seconds this saves are for the Mac mini to say. After the first picture four more are drawn before the page opens. The page's own work for them is 1.7 s in software, the rest is waiting for the card.
