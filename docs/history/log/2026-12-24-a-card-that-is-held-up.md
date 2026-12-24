# A card that is held up

One stop of 700 ms in 11.8 km through the whole fair on the Mac mini (release 46), at (94.4, 62) and in both
runs: 587 ms inside `writeTexture` and 181 in `writeBuffer`, while shapes were sent.

## Worked

- The browser has a limited room between page and card. While the card is busy, whatever the page writes
  piles up there, and once it is full the next write waits. So the layer counts what it handed over and
  what `onSubmittedWorkDone` has confirmed (`behind()` in `gl.ts`), and `prepare` in `joined.ts` sends no
  shapes while more than 48 MB are on the way. A usual picture sends 4 MB, or 8 in a hurry, and is
  confirmed two or three pictures later, so a card that keeps up never comes near.

## Open

- What holds the card up at that place is not known. The mini shows whether the stop is gone.
