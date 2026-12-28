28 December 2026 · Keep nearby detail loaded while turning

## Found

In Moser's garden the first walk after a landing took 18 to 19.4 ms a picture on the Mac mini, with 74 to 92 of some 257 pictures over 20 ms, later walks 17 ms. Neither shapes that are sent twice (6 of 128 MB) nor what is fetched for the next second explain it: one slow walk had no traffic at all.

What fits is the number of dots. The scene goes down to half of them only after the middle one of 40 pictures took over 19 ms twice in a row, so after 80 slow pictures. Later walks begin there.

## Changed

- After a leap of more than 15 m the first 20 pictures of a walk decide, if 14 of them took over 19 ms (`src/renderer/dots.ts`). The same where all dots are tried again, 15 m on or after a minute.
- The same in flight. No picture counts while a place is still coming, as before. (At first pictures in flight were left out, and one that began with a leap kept all its dots: 40 ms a picture in place of 23.)
- Everywhere else the rule stays two rounds of 40. In a burst while something loads some pictures are quick: with 16 late ones of 40 the bridge, the entrance and the avenue once went down, which is less than half.

Whoever leaps from a place that went down begins with all dots again. Before, the slow pictures of Moser's garden kept the bridge at half of them.

## Open

On the Mac mini the first walk at Moser goes down at picture 21 and has 68 late pictures in place of 99. The bridge, the entrance and the avenue keep their dots, the avenue with 12 slow ones of 20 closely. The flight is to be timed again.

## Later the same day

A place that had to do with half the dots is remembered while the page is open (`known` in `dots.ts`). Whoever leaps back to within 15 m of it begins there with them, in place of 20 slow pictures each time. It is forgotten once all dots, tried again as before, hold there.

On the Mac mini the avenue then began with half its dots on every later landing, though it holds all of them once loaded. Now a place has to be slow twice, and one round that holds is enough to forget it. Deciding after 8 pictures where it is plain (`soon-down-5`) is taken back: Moser's garden went down no sooner, as nothing counts while a place is still coming, and the avenue went down for no reason.
