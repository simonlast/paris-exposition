# The first view comes in one file

24 December 2026 · Open the scene faster as detail grows

- **Seen.** Once the scene stands, the page draws, hears from the card which steps of which shapes are missing, fetches
  them, sends them, and draws again to hear of the next finer ones. In a container that took 24 of the 87 seconds of an
  opening, in 615 small pieces of files, while nothing else was left to do.
- **Now.** Everybody starts at the same gate. So a Mac opens the fair once while it builds, and writes down which steps the
  view had when the curtain could rise (`tools/firstPage.js`). `tools/keepShade.mjs` keeps that list beside the shadow map. Every
  build then gathers the packed blocks that hold them into one file (`tools/makeFirst.mjs`, `src/marquetry/first.ts`). A visitor's
  page fetches it while it still builds, and sends its shapes to the card while shaders are made. What a larger window
  misses still comes as before. Without the list, or with one of other shapes, everything works as it did.

## Worked

- `store.bring` asks for steps before any view does. They wait as long as it takes and arrive in any order.
- The whole way, from a list made here to a built page that opens with it.
- **The file is read while it still comes.** The page waited for all of its 86 MB before it asked for the first step. Now the worker that reads the library fetches it, and hands out each block as soon as it has arrived. The page no longer copies the file to the worker either, and a block that was read leaves memory. If the line breaks off or is silent for 20 s, the rest comes block by block.
- **Nothing finer than the door waits for is asked for while it is closed** (`unseen` in `chooser.ts` and `joined.ts`). The list of the first view stopped at two dots, but the card still asked for steps down to one, and for those that a walk may need. They now start when the door opens, and a view at rest is drawn until they are there. Two cases of `check:motion` open this way, and no frame of theirs is wrong.

## Did not work

- To make the list without a card. Nothing hides anything there, so shops and walls behind walls count too, and the
  view does not fit: 800 MB on the card after four minutes, and still growing.

## Open

- What it saves on a real card is for the Mac mini to say: seconds from the scene standing until the curtain, and megabytes.
