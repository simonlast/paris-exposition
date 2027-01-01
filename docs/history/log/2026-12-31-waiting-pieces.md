# Pieces that wait for room are never emptied

After many jumps between places the picture could stand still for good: "Cannot perform Construct on a detached ArrayBuffer" (Mac mini,
31 December, in live too, on the third visit to the court).

- **Cause:** 384 MB of what went to the card stay in memory. A step taken from there that had to wait for room, as nothing goes just after
  a leap, stayed in that list as well. When more came it was the oldest, its room was given back, and laying it in failed.
- **Mend:** whoever takes a step from there takes it out (`src/marquetry/atHand.ts`). If it is given up while it waits it goes back, so
  nobody has to read it again.
- **One failed picture was the last:** the page only asked for the next one at the end of a picture (`next` in `src/app/main.ts`). It asks
  after a failed one too, and the error still reaches the console and the log.
- **Tests:** `atHand.test.mjs`, and in `store.test.mjs` "What waits for room after a leap is still whole when the room comes", which stops
  with the same words without the mend.
