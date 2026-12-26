# A file for a place

> Its form is another one since the same day: [only the drawn pieces](2026-12-26-only-the-drawn-pieces.md).

26 December 2026

The aim is a complete picture within a second of a jump anywhere, on a line of 100 Mbit/s, which brings 12 MB in that time.

Weighed for the 289 places of release 54, packed, from the counted lists and the live files:

|                                                               | 1 in 10 | middle | 9 in 10 | most |
| ------------------------------------------------------------- | ------- | ------ | ------- | ---- |
| Shapes at full fineness, MB                                   | 20      | 33     | 44      | 68   |
| Full pictures of surfaces beyond what the page has anyway, MB | 0       | 0.2    | 1.1     | 4    |

The pictures are those in one of the usual slots, on shapes that the list has, in view and larger than their small version for a screen 1,800 dots high. Pictures that a finish reads in its own way are not among them. They come in full while the page opens or right after.

So shapes decide. A place's file has whole steps in the form of the first view's file, what is missed most first, and ends at 12 MB. How much a step is missed is told by how far off its shape is without it, over the smallest such number of that shape in this view. `tools/makePlaces.mjs` now has the card tell it for each step, so the next lists have it. Until then that is a stand-in: a shape that reaches from near to far is judged by its nearest part.

- The page asks for the file when somebody sets out. Its steps are handed to the store as those of the first view are, and what did not fit comes from the blocks after it.
- While it comes, nothing is fetched ahead, and the full statues that come after opening wait.
- A page opened at such a place uses the file as its first view.
- 24 places have one: the entrance, the bridge, two at Moser's garden and the 20 jumps of the stretch. All 289 would be 3.5 GB for each release.

Not timed on a card yet.
