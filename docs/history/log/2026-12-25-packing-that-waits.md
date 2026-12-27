# 2026-12-25: Packing that waits for the card

- A leap to Moser's garden had one frame of 283 to 316 ms on the Mac mini. A recording showed the page idle and the card
  behind: up to 162 parts of pictures were being packed in blocks between two frames.
- `src/renderer/packAway.ts` handed over a part every 12 ms by the clock. It never asked whether the card was done with
  the last, and took a late frame for a sign that nobody looked, so a late card got 2 million dots more at once.
- Without packing (`+spread`): longest frame 100 and 116 ms, and the garden there after 1.6 and 1.7 s instead of 2.3 and 2.6.
- First mend: one small part (64 thousand dots) beside a drawn frame, none before the card is done with the last. The
  garden's longest frame fell to 100 to 116 ms, but after a minute there 1 picture was packed instead of 204.
- Second: at most two parts under way, growing up to 524 thousand dots. At Moser the card is always two or three frames
  behind, so two were never done: 3 pictures after a minute. With six under way 98 % of the memory was saved, but a frame
  took 43 ms instead of 30.
- Now: six under way, up to 131 thousand dots beside a walk and 197 thousand beside a picture that stands still. After a
  minute at Moser 59 % is saved (679 MB) and a frame takes 33.5 to 35 ms instead of 30. Moser is the heaviest place. None
  until 1.5 s after a leap or while the page opens.
- 179 of 383 pictures were packed whole and then refused. Now an eighth from all over a picture is packed first, and a
  picture whose sample is hopeless (mean over 8 or more than 1 % of blocks far off) stops there.
- Open: pictures packed by the build, or at least a list of the 179, would save the visitor's card all of it.
