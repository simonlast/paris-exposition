# One store for what all places show

29 December 2026 · thread "Keep nearby detail loaded while turning"

**Question.** Simon: "why can't it all load basically at once when you land in a new spot?" Moser's garden took 14 s and 187 MB, in whatever order the shapes came.

**Why.** A fine step of a shape is written against simpler ones, so a view takes everything in between as well: 171 MB of shapes for what is some 26 once it is written alone. 24 of 289 places had a file with just that. For all of them it would have been 8 GB.

**Counted** over the lists of all 289 places: one needs 28 MB (middle, with a rough picture first), nine in ten under 41. But **they share nearly all of it: 508 MB together.** The nine places around Moser take 237 MB as nine files and 84 as one store.

**Change.** Each piece that any place draws lies once in a store, written alone, in parts of 8 KB on average that hold what the same places draw. A list per place says which. Details in [loading.md](../../loading.md).

**Measured** without a card: a page with the real shapes and only the readers, one of them, on a line of 100 Mbit/s and 30 ms away. Until all of a place was fetched and unpacked, over four places far apart:

| | seconds | MB |
|---|---|---|
| at once, nothing laid in | 1.1 to 3.0 | 6 to 24 |
| after 4 s of laying in | 1.2 to 2.0 | 7 to 17 |
| after 10 s | 1.3 to 2.1 | 10 to 17 |
| back again | 0.4 | 0 |

The time after laying in is mostly unpacking, with one reader. A Mac mini has four.

**Tried before it.** The blocks of the library in the order of what most places need: one place of three was whole 3.4 s sooner, Moser not at all. Everything but the view waits after a leap: nothing. Both are out.

**Still open.** How it looks and how long it takes in the scene on the Mac mini. Places on no list, such as Moser's own standpoint: a net of points looking all round.
