# The picture follows the hand: no more than one waits at the card

27 December 2026 · Prove the new renderer is better

While turning in Moser's garden, the Mac mini measured 103 ms from the mouse to the finished picture, with 4.9 pictures under way at once. The frame time said nothing of it: about 21 ms, as always there. On the bridge it was 18 ms, with 1.1 under way.

The page prepares a picture in 10 ms, the card needs 21. So the page handed over more than the card got through, until the browser stopped it at five, and each picture showed where one had looked five pictures ago. Even at the entrance, where the card keeps up, a queue that a slow moment had filled stayed full (48 to 78 ms).

Now the page starts a picture only when at most one waits behind the one that the card draws (`src/app/ahead.ts`). Until then it does nothing, and the next picture goes as far as the time in between, so walking keeps its pace. Should the card not answer for 200 ms, a picture goes out all the same.

`renderProbe.queued` sets how many may wait, 0 for as many as the browser takes, at any time.

## Measured

Mouse to finished picture at Moser: 103 ms without a limit, 64 with two waiting, 43 with one. At the entrance 62 and 33, then 34, then 30. On the bridge 18 throughout.

With one waiting, the same turn at Moser had some 250 pictures instead of 300. The page looked for room only when the screen had its next turn, up to 17 ms after the card was done, and then needed 10 ms to prepare a picture. Together that is longer than the 21 ms the card has work for, so it ran dry. Now the page starts at the very moment the card is done with one. That this brings the pictures back is not measured yet.

It did not at first, for another reason: the renderer hands over the last part of a picture only after the page's own work, and the card was asked before that. So one picture more was under way than counted, and the delays above are 20 to 30 ms too short: without a limit Moser is some 125 ms behind. Now the card is asked once the last part has gone.
