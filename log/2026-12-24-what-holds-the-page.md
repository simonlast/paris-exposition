# What holds the page while it opens

24 December 2026 · Open the scene faster as detail grows

## Worked

- `node tools/proof/holds.mjs` opens a built copy and names the code behind every stretch in which the page could not answer. Build that copy with `--minify false`, or the names are lost. In a container the page was held for 26.6 of 61 s, 16.5 s of that in one stretch.
- **What hangs on words alone is worked out when the site is built** (`src/marquetry/told.ts`): which finishes share a shader, what a program asks for, and how it reads for WebGPU. It lies in the file of shaders under the digest of the words, so other words are simply worked out by the page. Held 21.9 s instead of 26.6. Sharing went from 1.43 to 0.18 s, preparing programs from 2.1 to 0.5, the first pictures from 1.75 to 0.85.
- **Long work takes turns** (`src/marquetry/turns.ts`). Building the street, the pavilions and the landscape and joining it all are generators that yield where everything is in order. A page stops at the next yield after 30 ms, a tool runs them in one go. The longest stretch went from 16.5 to 1.5 s, held 19.0 s in all.
- Taking thousands of meshes out of the scene one by one looks each up in the list of all. They are now struck from it together.

## Did not work

- An open `MessageChannel` at the top of a module keeps every tool and test that imports it from ending. It is opened by the first turn.
- Drawing the arches' carving ahead: it takes 0.9 s, but its numbers would be about 15 MB to fetch.

## Open

- The same list on a Mac, for a first and a later visit.
- Moving found pieces to their places (1.1 s), and looking through all finishes for their pictures (0.4 s).
