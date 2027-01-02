# A place can come with only the pieces it shows

26 December 2026 · Draw extreme detail everywhere efficiently

A step of a shape replaces some coarser pieces by finer ones. So whoever fetched all steps that a view needs also fetched, unpacked and laid out every coarser piece on the way, though the finer ones replace it at once. At Moser's garden that is 238 MB for 107 MB that is drawn.

- `store.fill` takes steps of which only the drawn pieces came. What replaces a missing piece counts as `lean`: it is drawn however far away it is, as nothing coarser is there.
- What is missing comes later, once nobody waits for anything else (`mend`). Then the shape is like any other.
- With too little room, such a shape goes back to its simplest pieces as a whole, but only if nobody uses it.

Tested in the scene of examples (`node tests/marquetry/hard.mjs "only the pieces"`): 842 pieces instead of 1,938. The picture is the same with the gaps, from a second place far off, and after they were filled: at most 0.07 % of the dots differ, as between any two runs.

A fault on the way: a step that was on its way when it also came by `fill` was given up later and counted as away, though it was there. It stays now.

## The file

`src/marquetry/drawn.ts` writes and reads it, `tools/drawnFile.mjs` makes one for a place from its list. Each piece in it is written alone. First come the pieces of a picture four times rougher, for all shapes, or rougher still where that would be more than 9 MB. Then come those of the full picture. The page hands a shape to the card once all its pieces of a round are there.

Made from the live files of release 54:

|                                                   | Entrance | Moser's garden | One of the heaviest, near the gate |
| ------------------------------------------------- | -------- | -------------- | ---------------------------------- |
| First picture, MB                                 | 2.1      | 8.7            | 7.1                                |
| All, MB                                           | 9.9      | 29             | 48                                 |
| Whole steps instead, MB                           |          | 50             | 65                                 |
| Laid out on the card, MB                          | 48       | 125            | 260                                |
| Read and packed on one core of a cloud machine, s | 0.4      | 1.0            | 1.8                                |

In a browser there, with one reader and no line to wait for, the entrance took 0.7 s from setting out to the last piece, and Moser's garden 1.6 s. No call on the page took more than 5 ms. The gaps were filled 1.6 and 3.8 s later.

- A line of 100 Mbit/s brings 12 MB in a second. So the first picture fits in it everywhere, and all of the heaviest place does not fit in three.
- Vertices take most of the file, 8 bytes each, and there are 1.3 for every triangle. A newer form of the coder saves nothing, as it is the one in use.
- A page opened at such a place uses its file too.

Not timed on the Mac mini yet.

## For all places

Weighed from the heads of release 54, MB:

|               | 1 in 10 | middle | 9 in 10 | most | all 289 |
| ------------- | ------- | ------ | ------- | ---- | ------- |
| First picture | 6.2     | 7.7    | 8.7     | 9.0  | 2,141   |
| All           | 17      | 27     | 35      | 65   | 7,869   |

Many places show the same pieces: only 712 MB of them are different. But a place has thousands, which would be thousands of requests, so each place keeps its own file. A file names shapes by their marks and not by where they lie, so it stays as it is while others in the library change, and has to be stored only once. It is named by its list, by the heads of its shapes and by the code that writes it.
