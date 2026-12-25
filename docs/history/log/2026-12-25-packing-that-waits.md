# 2026-12-25: Packing that waits for the card

- A leap to Moser's garden had one frame of 283 to 316 ms on the Mac mini. A recording showed the page idle and the card
  behind: up to 162 parts of pictures were being packed in blocks between two frames.
- `src/renderer/packAway.ts` handed over a part every 12 ms by the clock. It never asked whether the card was done with
  the last, and took a late frame for a sign that nobody looked, so a late card got 2 million dots more at once.
- Without packing (`+spread`): longest frame 100 and 116 ms, and the garden there after 1.6 and 1.7 s instead of 2.3 and 2.6.
- Now: one part beside a drawn frame, a quarter as large (64 thousand dots, by reckoning a millisecond), none before the
  card is done with the last, and none until 1.5 s after a leap or while the page opens.
- Open: pictures take longer to shrink, by reckoning about a minute beside a visitor. Not timed yet.
