# What holds the page while it opens

24 December 2026 · Open the scene faster as detail grows

## Worked

- `node tools/proof/holds.mjs` opens a built copy and names the code behind every stretch in which the page could not answer. Build that copy with `--minify false`, or the names are lost. In a container the page was held for 26.6 of 61 s, 16.5 s of that in one stretch.
- **What hangs on words alone is worked out when the site is built** (`src/marquetry/told.ts`): which finishes share a shader, what a program asks for, and how it reads for WebGPU. It lies in the file of shaders under the digest of the words, so other words are simply worked out by the page. Held 21.9 s instead of 26.6. Sharing went from 1.43 to 0.18 s, preparing programs from 2.1 to 0.5, the first pictures from 1.75 to 0.85.
- **Long work takes turns** (`src/marquetry/turns.ts`). Building the street, the pavilions and the landscape and joining it all are generators that yield where everything is in order. A page stops at the next yield after 30 ms, a tool runs them in one go. The longest stretch went from 16.5 to 1.5 s, held 19.0 s in all.
- Taking thousands of meshes out of the scene one by one looks each up in the list of all. They are now struck from it together.
- **The surroundings are looked through in one go.** On a Mac 11 to 13 s lay between the first picture and the open door, in every version. The page waits there until what one sees on turning round is there a little coarser. The card looked for it in slices of 65,536 entries a picture, to keep the frames of a walk even, and a round took many pictures. Nobody sees those pictures yet, so the first rounds take everything. A round that found nothing missing now also counts if there has since been less room, not only if it is exactly the same. In the small scenes of `check:motion` a round fits in one picture anyway, so they open no sooner (after 136 pictures, as before) and stay right.
- `holds.mjs` also says when each part of the opening began and how long it took. The wait before the door is told in three: first pictures, first view, surroundings.
- **The first view's file holds only what the door waits for.** On the Mac mini it came out at 226 MB, with 1,000 MB on the card when the door opened: the list named every step that had come by then, also those that had only filled the wait. Now it names the steps without which something in view would be over two dots off, or something around the visitor four times rougher than it should be, and what those stand on. The door opens at the same mark (`soft` and `coarse` in `chooser.ts`), and the last fine steps, from two dots to one, come behind it. `makeFirst` says how much each mark would take.
- On the mini that file went from 230 to 86 MB, and the door opened after 18.8 instead of 19.8 s, on a later visit after 14.7 instead of 18.2. Nothing sharpens after the click.
- **The large faces that hide others are found without an array for every triangle** (`src/renderer/cover.ts`). That search was all that was left of the longest standstill, 2.1 s on the mini. Three million triangles now take 0.06 s in a container. The faces found are the same, number by number, on 300,000 triangles.

## Did not work

- The build took any file of the first view that lay there, so the first try still had the old one of 230 MB, and two could lie side by side. It now goes by how the shapes are laid out and by what decides on the list, and is made anew otherwise.
- An open `MessageChannel` at the top of a module keeps every tool and test that imports it from ending. It is opened by the first turn.
- Drawing the arches' carving ahead: it takes 0.9 s, but its numbers would be about 15 MB to fetch.

## Open

- The time of the longest standstill on the mini, now that the areas of all triangles are quick.
- The same list on a Mac, for a first and a later visit. That the rounds were what took the 11 to 13 s is worked out from the code and not yet timed.
- Moving found pieces to their places (1.1 s), and looking through all finishes for their pictures (0.4 s).
