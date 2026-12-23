# First visit to a place without a long frame

23 December 2026 · Open the scene faster as detail grows

## Worked

- On the Mac mini the first frames at the bridge's wall (-5.2, -4) took 350, 240, 141 and 96 ms, nearly all of it large pictures on their way to the card. A picture that came small and was then fetched in full waited until something drew it, so all pictures of the bridge went in the frame in which a visitor first came there. In release 39 those were 14 pictures.
- Why most took 29 ms and one of 2048 x 1536 only 1.7: Chrome hands pictures over through a store of 16 MB. One of 2048 x 2048 fills it, so the page waits until the card has taken it. In a container a whole one took about 20 ms and a quarter of it about 2. (Inferred from those times and sizes, to be confirmed on the Mac.)
- Now a full picture goes to the card as soon as it has come, 4 MB a frame (`grow` and `inParts` in `src/renderer/keep.ts`). Until the last part is there the small version is drawn, then the full one sharpens gently. All pictures that come after the opening take turns in one row (`sendTurn` in `src/renderer/pictures.ts`).
- What the opening fetches in full goes to the card behind the poster, each as it comes. Three large pictures of the bridge used to wait for the first visit there.

## Good to know

- Code that sends a large picture itself should await `sendTurn()` first, and send no more than 4 MB in a frame.
