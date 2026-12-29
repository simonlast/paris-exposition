# Stand-ins and the parts of a structure, 29 December

The large detail release came out of its build without any stand-in programs: "'tone' : no such field in structure". Where several programs are laid into one, a name that means two things gets a new one. A structure calls a part of a window `tone`, and another finish has a picture by that name, so the part became `tonePicture` where it is declared and stayed `.tone` where it is read. Parts of a structure keep their names now (`reworded` in `tools/together/lay.ts`). A test fails without this.

Three more faults kept the first view's list from being made on a Mac:

- `tools/firstPage.js` brought the page's own files in before `renderProbe` was set, so the page never handed over its list, and `makeFirst.mjs` ended as if all were well. It now fails.
- Two shapes at different places of the library can have the same mark. The writer took the steps of the first for already sent (`oncePerMark` in `tools/drawnFile.mjs`).
- A stand-in has no texts, only the stages the file knows. Asked for any other stage the page threw "source.replace is not a function", for a visitor as well. Now nobody stands in for such a draw, and it waits as it did before there were stand-ins (`extra` in `src/marquetry/gl.ts`).

With the stand-ins there, the count of what shows nothing at the gate came to "0 of 251" where it had been 71: the ways that others stand for were never drawn, so the count was thrown away and the door waited for all. `makeFirst.mjs` now looks without stand-ins (`WITHOUT_STANDS` in `tools/door.mjs`). The list comes first and the stand-ins after it, as they are made only for what the door waits for.
