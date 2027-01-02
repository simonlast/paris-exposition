# A room is dark before its light comes

27 December 2026 · Stop surfaces changing shade while walking

On the Mac mini rooms were still 26 to 81 percent too bright in the first third to half of a second after landing, until the file with their light was there.

## Mended

`tools/light/air/covered.mjs` compares the coarsest cells of the stored light, which are there from the start, with all of them, every two metres near the ground, and writes down where they are too bright and by how many half stops: `src/baked/covered.json`, 17 KB on the line. On landing the coarse cells within some 12 m of the visitor are darkened by that much (`dim` in `src/light/air.ts`), before he is there. They get their own light back once the finer cells cover them.

How much too bright a place is without its file, in stops, the mean within 3 m:

| Place                  | Before | Now |
| ---------------------- | ------ | --- |
| Painted hall of Poland | 2.6    | 0.1 |
| Japanese house         | 1.7    | 0.7 |
| Hall of A47127S        | 0.5    | 0.0 |

The entrance, the bridge, Moser's garden, the Provence court, the Lalique fountain and the ground under the trees of the Cours stay as they were.

## The fade

On the Mac mini the painted hall then rose once more by a quarter while its light faded in. The cells of 1 and 2 m came together with the finest ones, and they hold some of the day outside too. In a room that is being darkened the finest now come first. Worked out picture by picture for that hall, stops above the end: 0.12, up to 0.41, 0 before; 0.12 falling evenly to 0 now.

## Limits

The colour of a room still changes a little as its light comes: bluer in the hall of A47127S, warmer in the painted hall and the Japanese house. That is its true light, and differs from place to place.

One number holds for all around the visitor. In an open house such as the Japanese one the side towards the garden is therefore a little too dark for a moment, and the back a little too bright.
