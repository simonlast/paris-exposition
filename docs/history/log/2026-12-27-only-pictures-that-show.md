# Surface pictures go to the card only as large as they show

27 December 2026 · Open the scene faster as detail grows

Simon, 27 December 2026: "buttery smooth as well as looking extremely high quality and with no loading jitter".

## Found

Counted on the live page (55.27) with a pretended card: every byte that goes to the card after the door opens and after a jump to the avenue.

- 186 pictures of statues and carvings, 1.1 GB unpacked, were fetched in full right behind the door, near or far. Nobody knew where they hang, because they took the place of an empty picture (`takeOver`). They ran on for a minute or more while one walked.
- 71 pictures whose finish reads them in a way that can't be told, 0.6 GB, came in full as well, and most held up the door.
- A picture of which only a quarter or less shows was sent whole and cut on the card. It was counted by the small size, so single pictures of the screen carried 40 MB instead of 4.
- What `keep.ts` sends and what comes in full each had 4 MB a picture, three times that at rest and right after a jump.

## Changed

- A picture that takes the place of an empty one hangs where that hung, and is judged like all others. `reads.ts` also understands pictures of a finish's own, such as the tone of a statue.
- One that can't be judged stays small while all it hangs on is far away (100 m on a screen of 1,300 lines, more for a finer screen or a longer lens).
- A smaller size is unpacked and halved in a worker (`halved.worker.ts`), and only that goes to the card. The halving is the one of the small pictures, as the card does it. See-through pictures come whole as before.
- All of them share one allowance: 4 MB a picture, 8 for whoever stands still.

| avenue, first 12 s after the jump | before  | now     |
| --------------------------------- | ------- | ------- |
| surface pictures sent             | 972 MB  | 515 MB  |
| most in one picture, all kinds    | 40.8 MB | 13.9 MB |
| unjudged ones that hold the door  | 621 MB  | 115 MB  |

These are counts, not times. The Mac mini has to say what they do for the pictures' times.

## Open

- About 400 MB of statues near the entrance still come in full because of a few stretched triangles.
- Shapes have an allowance of their own, up to 28 MB and 14 ms a picture after a jump.
- `alone` in `shows.ts` makes a buffer of 128 MB in the first picture at the avenue.
