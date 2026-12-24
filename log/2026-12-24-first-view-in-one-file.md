# The first view comes in one file

24 December 2026 · Open the scene faster as detail grows

- **Seen.** Once the scene stands, the page draws, hears from the card which steps of which shapes are missing, fetches
  them, sends them, and draws again to hear of the next finer ones. In a container that took 24 of the 87 seconds of an
  opening, in 615 small pieces of files, while nothing else was left to do.
- **Seen.** The first shape file had grown to 39.9 MB, as it held the rough steps that every shape keeps for good. Nobody can
  look at most of them before the curtain rises.
- **Now.** Everybody starts at the same gate. So a Mac opens the fair once while it builds, and writes down which steps the
  view had when the curtain could rise (`tools/firstPage.js`). `tools/keepShade.mjs` keeps that list beside the shadow map. Every
  build then gathers the packed blocks that hold them into one file (`tools/makeFirst.mjs`, `src/marquetry/first.ts`). A visitor's
  page fetches it while it still builds, and sends its shapes to the card while shaders are made. What a larger window
  misses still comes as before. Without the list, or with one of other shapes, everything works as it did.
- **Now.** The first file holds only the simplest pieces: 12.0 MB. The rough steps that stay come right after the curtain
  (`store.stays`), and those that the first view shows come with its file.

## Worked

- `store.bring` asks for steps before any view does. They wait as long as it takes and arrive in any order.
- The whole way, from a list made here to a built page that opens with it.

## Did not work

- To make the list without a card. Nothing hides anything there, so shops and walls behind walls count too, and the
  view does not fit: 800 MB on the card after four minutes, and still growing.

## Open

- What it saves on a real card is for the Mac mini to say: seconds from the scene standing until the curtain, and megabytes.
