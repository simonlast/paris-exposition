# The picture follows the hand: no more than one waits at the card

27 December 2026 · Prove the new renderer is better

While turning in Moser's garden, the Mac mini measured 103 ms from the mouse to the finished picture, with 4.9 pictures under way at once. The frame time said nothing of it: about 21 ms, as always there. On the bridge it was 18 ms, with 1.1 under way.

The page prepares a picture in 10 ms, the card needs 21. So the page handed over more than the card got through, until the browser stopped it at five, and each picture showed where one had looked five pictures ago. Even at the entrance, where the card keeps up, a queue that a slow moment had filled stayed full (48 to 78 ms).

Now the page starts a picture only when at most one waits behind the one that the card draws (`src/app/ahead.ts`). Until then it does nothing, and the next picture goes as far as the time in between, so walking keeps its pace. Should the card not answer for 200 ms, a picture goes out all the same.

`renderProbe.queued` sets how many may wait, 0 for as many as the browser takes, at any time. With one, Moser should come down to some 40 to 60 ms at the same number of pictures. That is reckoned, not measured yet. The risk is that the card runs dry between two pictures; then 2 is the better number.
