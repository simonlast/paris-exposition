# A store for shapes that grows

29 December 2026 · Keep nearby detail loaded while turning

Simon's laptop locked up on a first visit. On the Mac mini one tab takes 13 to 14 GB, 9 to 10 of them in the process of the card. The largest single thing there was one picture of 2 GB, the store for shapes ([store.ts](../../../src/marquetry/store.ts)). It was made whole at the start, as it was sized for every step of every shape in the library.

## Changed

- It begins with a quarter of what it may take, 512 MB, and grows by an eighth at a time. Up to half of it grows whenever it is full.
- From half on, what nobody needs goes first: not in any view, not a moment ago, and not missed by whoever turns round where they stand. Only if nothing like that is left does it grow further, up to 2 GB as before. So a place that needs more still gets it, and turning away and back loses nothing.
- What goes stays packed in memory, 384 MB, and comes back without being read again.
- `renderProbe.roomy` makes it whole at once, as before.

To grow means to copy it on the card, and for a moment both are there. That happens a few times in a visit, where possible in a picture in which the views choose anew anyway.

## Where the memory is

Counted on the live page 55.57 in a container, and by the Mac mini on 55.65. `census.js`, `snap.mjs` and `heap.mjs` name who made each thing.

- Card, 5.2 to 6.5 GB asked for: this store 2,048 MB. Pictures not yet packed in blocks up to 1.3 GB more in the first minute than later. Lists of what is drawn 551 MB in 8 buffers. Targets with four samples 0.4 to 0.5 GB.
- Card, not asked for by the page: 1.1 to 1.4 GB in 9,000 to 11,000 pieces of about 125 KB. The cause is not known. The page has more than 5,000 buffers of about 4 KB.
- Page, 0.94 GB of lists: packed steps kept for the card 187 to 384 MB, the table of places 106, the same places for the chooser 104 and as meshes 58.
- A build without the ready-made shapes grows the plants itself and holds 500 MB more. Look at the live page, not at one's own build.

## Checked

Unit tests of the store. "Too little memory" of `test:renderer -- hard`, where the store grows while it draws: the same pictures as without, 2.01 and 1.39 % of the dots. The first case of `test:renderer -- motion` is called wrong in a container on main too, with the same numbers to the last one. Memory, and what a walk pays when it grows, only the Mac mini can tell.
