# What a return waits for

26 December 2026 · Draw extreme detail everywhere efficiently

Whoever comes back to Moser's garden waits 1.5 to 1.8 s until its picture is whole, and should wait half a second. The Mac mini wrote down picture by picture what is missing: the place had been thrown off the card (it holds 1 GB, and a place fills most of it), and all of it was read from the disk again. Reading went on for the whole 4 s that were recorded, 400 MB of it. So reading is what a return waits for.

Now a small page reads the 6,345 steps of that garden as the fair does, 133 MB packed for the card, in a container with four cores and four readers. Profiles of each worker showed:

- **Unpacking took over a third of what the readers do.** Small blocks were unpacked in JavaScript, since the browser's own way leaves a stream behind for each. `tools/inflate.c` does it in 5 KB of WebAssembly (`src/marquetry/inflate.ts`): 2,713 blocks of the live library in 0.38 s instead of 1.2, as fast as zlib itself, the same bytes in every one.
- **Four readers unpacked each block twice and decoded 1.8 times as much as one would.** Large shapes were shared out step by step, and what several steps are written against was read by each reader again. That was right while a few shapes held most of the steps; today the largest has 5 % of what a place needs, 20 % at the most. Now a shape stays with one reader, and whoever has the least to do gets the next (`sharer` in `src/marquetry/steps.ts`). Worked out for 32 places: four readers were 2.2 times as fast as one, now 3.5 times.
- **The one worker that fetches spent half its time reading the disk.** Packed blocks of the last few places now stay in memory, 192 MB at most instead of 48.

| the garden, seconds | before   | now        |
| ------------------- | -------- | ---------- |
| from the disk       | 3.5, 3.6 | 2.6 to 2.8 |
| again, from memory  | 3.2      | 2.5        |

- **Gaps in the shapes of a place filled up at once** (found by "Open the scene faster as detail grows"): up to 87 MB that nobody can see, as soon as nothing else was on its way for one picture. They now come a megabyte at a time, and only after 60 pictures in which nobody asked for anything.

## Tried and dropped

- One buffer in which all steps are packed, instead of a new one for each: 5 to 7 % faster in Node, not worth it.

## Open

- Not timed on the Mac mini.
- A place still doesn't stay on the card. Its shapes lie there in twice the room that they have when they are sent, and a texture can't be larger than 1 GB.
