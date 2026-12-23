# A file that does not arrive is asked for again

23 December 2026 · Loading

## Worked

- On the Mac mini a second browser four times could not fetch `src/workshop/jobs.ts`, and the page waited for ever. The worker asked for it inside a promise, and a promise that fails in a worker reaches nobody: no answer, no error, and `openWorkshop` kept waiting. It now throws outside the promise, so the part is built on the page as with any other failure. Why the mini's server did not answer is still unknown.
- Everything the opening needs is asked for up to four times, after 0.4, 1.2 and 3 seconds (`src/arrive.ts`): files, pictures, the scene's own code, and the workers. A file counts only once it is whole, since a line can also drop half way. A file that the host does not have (404) is not asked for again.
- If it still fails, the page says so and a click reloads it. If not even the first code came, the poster says "Try again".

## Open

- A line that hangs without dropping is still waited for.
