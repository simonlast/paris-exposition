28 December 2026 · Keep nearby detail loaded while turning

## Found

In Moser's garden the first walk after a landing took 18 to 19.4 ms a picture on the Mac mini, with 74 to 92 of some 257 pictures over 20 ms, later walks 17 ms. Neither shapes that are sent twice (6 of 128 MB) nor what is fetched for the next second explain it: one slow walk had no traffic at all.

What fits is the number of dots. The scene goes down to half of them only after the middle one of 40 pictures took over 19 ms twice in a row, so after 80 slow pictures. Later walks begin there.

## Changed

- After a leap of more than 15 m the first 20 pictures of a walk decide, if 14 of them took over 19 ms (`src/renderer/dots.ts`). The same where all dots are tried again, 15 m on or after a minute.
- Pictures drawn in flight don't count for that, and none counts while a place is still coming, as before.
- Everywhere else the rule stays two rounds of 40. In a burst while something loads some pictures are quick: with 16 late ones of 40 the bridge, the entrance and the avenue once went down, which is less than half.

## Open

On the Mac mini: the first walk at Moser, and that the bridge, the avenue and the entrance keep all their dots after a landing.
