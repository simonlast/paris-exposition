# Only the leaves that show, of trees too

28 December 2026 · Keep nearby detail loaded while turning

> And push hard on perf
>
> Simon, 28 December 2026

## Found

- Walking in the garden of the birds (A45409S) two draws make 5 of the 6.3 ms in which the card finds out what shows: the beds (2.76) and one draw of leaves (2.21). That draw is the avenue behind the garden wall: 5,857 bunches of 16 leaves, 1.4 million corners, and each corner looks up its tree, its leaf and its neighbours anew.
- Rasterised by itself, 70 % of those bunches show somewhere, 38 % of the leaves and 17 % of the triangles.
- Pieces already leave out in motion what did not show lately (`recalled.ts`). Trees did not, as three.js draws them.

## Worked

- **A copy that is sixteen equal things** (`partIn` in `shared.ts`) is drawn in parts while the eye moves, only those that showed in the last 6 to 12 pictures (`partsOf` in `shows.ts`). Each has its turn as a whole in one of eight pictures at least, and sooner where it stands near or at the edge of the picture, by how many dots the eye passes it. At rest all is drawn as before.
- The avenue alone, 1359 by 882, walking 2.2 cm a picture: 1.83 to 0.98 million triangles, 0.03 % of the dots off by more than 40 of 255. Turning 0.6 degrees a picture: 1.41 to 1.00 million, 0.05 %. Those are single dots all over the crowns, and side by side I see no difference.
- `tests/marquetry/motion.js` has a new case, 'past crowns of leaves'. It found leaves that came late at the edge and close by, before the turns went by dots.

## Did not work

For the beds, all of them too little for what they cost in looks:

- Always whole only above 256 instead of 64 dots a block: 1 % fewer triangles.
- Whole less often (12 and 4 % new instead of 6 and 2): 7 % fewer, 1.5 times the wrong dots.
- Whole in one of 16, much rarer: 14 % fewer, three times the wrong dots. A shorter memory as well: 20 %, four times.
- In a bed 40 % of all blocks showed within the last 24 pictures, as triangles smaller than a dot take turns by themselves. So there is little left to gain by remembering.

## Open

- The time on the Mac mini. `renderProbe.turns = 1` draws everything whole, for pieces and trees, to hold it against.
- It needs a pack from the mini, as the text of the bare draws changed.

## Later: only on foot

29 December, on the Mac mini. In a rise from 10 to 80 m over Moser's garden the leaves in parts made finding out what shows slower, 6.60 ms for 5.55. Whatever the eye passes by more than 8 dots in a picture is drawn in all its sixteen parts, sixteen small copies for one, and with a metre from picture to picture that is everything nearer than a hundred. On foot in the garden of the birds they win: 15.25 ms a picture for 17.62 in the first pair of runs.

So copies are drawn in parts while the eye goes less than 25 cm from one picture to the next (`stride` in `shows.ts`). A quick walk goes 11 cm at 60 pictures a second and 22 at 30. `renderProbe.unparted = true` has them whole always.
