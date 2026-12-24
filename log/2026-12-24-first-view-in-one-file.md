# The first view comes in one file

24 December 2026 · Open the scene faster as detail grows

- **Seen.** Once the scene stands, the page draws, hears from the card which steps of which shapes are missing, fetches
  them, sends them, and draws again to hear of the next finer ones. In a container that took 24 of the 87 seconds of an
  opening, in 615 small pieces of files, while nothing else was left to do.
- **Now.** Everybody starts at the same gate. So the build opens the fair once, lets the card choose the pieces of that view
  on a page as sharp as any, and writes the packed blocks that hold them into one file (`tools/makeFirst.mjs`,
  `src/marquetry/first.ts`). A visitor's page fetches it while it still builds and sends its shapes to the card while shaders are
  made. What a larger window misses still comes as before. Without the file everything works as it did.

## Worked

- `store.bring` asks for steps before any view does. They wait as long as it takes and arrive in any order.
