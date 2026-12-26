# The large shadow map gets its shapes a part at a time

## Worked

- **Why the room for shapes was always full.** The map of the sun over the whole fair and the city is drawn once and kept. It has dots of about 10 cm, so it asked for every step that is off by more than that, everywhere at once: 2,051 MB, of 1,024 there are. Steps off by over 20 cm still take 1,554 MB, over 1 m 737. So the map took all that was left, made the visitor's own view up to 1.2 times coarser, and never got finished: on the mini up to 6,700 pieces of it were too rough at rest.
- **Now it is drawn in 64 parts,** nearest first ([shadow.ts](../../../src/renderer/shadow.ts), `step`). At first all of it is drawn at once from what is there. Then each part asks for the shapes that it lacks, and only when all have come is it drawn, in one go. While it asks, nothing is drawn, so the old shadow stays until the finer one takes its place. After that its shapes may go, as the picture is kept.
- **The visitor goes first.** A part begins only while the view has all its pieces. What a part asks for takes the room that is left, and never makes the view coarser (`passing` in [chooser.ts](../../../src/marquetry/chooser.ts)).
- **Farther than 200 m from the visitor** a shadow may be off by more, up to 2.5 times at 500 m. A part is drawn again once the visitor is so near that it should be 1.4 times finer.
- Late statues and plants make every part be drawn again, one after the other, instead of the whole map in one frame.
- A test follows all parts with a card that answers late: each is asked for before it is drawn, drawn once, and together they cover the map.
- The hard case "a kept shadow in parts" does the same on the card: 16 parts of the valley's shadow map, each asked for with nothing drawn, then drawn once it lacks nothing. The picture is that of three.js but for 0.06 % of its dots.

### The map is made when the site is built

- `tools/makeShade.mjs` opens the fair after its shapes are cut, draws the 64 squares from the finest shapes that the map can show, and keeps their depths as files of 16 bits a dot ([depth.ts](../../../src/marquetry/depth.ts): each dot is guessed from three neighbours, and only the difference is packed). **22.5 MB for all 64,** 0.08 to 1 MB each. The page fetches the nearest first and writes one a frame. Before, the map asked for the shapes of the whole fair, over 1,000 MB.
- They hold for the sun of the walk. A photograph with a sun of its own still draws the map from shapes.
- Where the files are on their way, the map is empty at first and not drawn roughly. That first rough picture of the whole fair was the largest single piece of work at the start: without a graphics card it took three minutes and more than 10 GB.
- **Did not work at first:** two runs died for want of memory, both because of that picture. And each time a square was asked for, it was also drawn into a scissor of no size, which costs the card every corner of every triangle. [gl.ts](../../../src/marquetry/gl.ts) now leaves out a draw that goes nowhere, so asking is free on the visitor's card too.
- It takes under eight minutes here, five of them for opening the page and for the ready-made shapes.

## Beds were gone from the air

From high up, things smaller than a few dots are left out (`aerialDetail` in [detail.ts](../../../src/renderer/detail.ts)). Shapes of many triangles counted as smaller still, up to a hundred times, as they are dear. The comment there says that planting stays, but the finish of the beds had lost the name by which it was known. The old renderer has an extra, simple bed for the air that was large enough to stay. The new one has none, as its plants get simpler by themselves, so all flowers, ferns and climbers were gone from the map. Beds have their name again, and the number of triangles counts no more where shapes are drawn in pieces. The shadows of beds went at 120 to 180 m for the same old reason, and stay now. `tests/bedsInPieces.test.mjs` looks from 2 to 700 m.

## A place on the card was looked for in every row

The room itself is made as large at once as the shapes may need. It used to double while somebody walked, and the last time copied 512 MB.

Each new piece went through all 16,384 rows of the store to find the one with the least room to spare. While walking that took more than a millisecond a frame on the mini, and longer when much came at once. Rows are now kept by the room they have ([room.ts](../../../src/marquetry/room.ts)): 200,000 pieces in a full store take 0.6 s instead of 21.9 s here, and fill it as well (98.1 % and 98.5 %). While something is far too rough, a frame may spend 4 ms on putting shapes in place and no longer 8.

## The hedge at the Ville de Paris is the true one

Beside release 35 the hedge and the bed behind it have smaller leaves, 10 m away. There the old renderer draws its `middle` plants: a part of the leaves, each enlarged to cover for the rest (`swell` in [bedding.ts](../../../src/bedding.ts)). The new one draws every leaf at its own size, as both do within a few steps of the plant. So it stays.

## Whole frames were refused under a tree

The mini drew nothing where somebody stood right by a crown: "a draw of 1,444 copies finds 16 bytes". The leaves within arm's length all share one number, and three.js says so with a divisor of 1,800, one new number for every 1,800 copies. WebGPU knows no divisors, and [gl.ts](../../../src/marquetry/gl.ts) took every one for "one number a copy". The number now stands still for all copies, which is the only use there is, and a draw with more copies than may share it is reported. The scene "one number for all copies" in `npm run check:webgpu` tests it.

## Release 39 on top

- Its shop windows ask for the trees behind the visitor (`aim` in [glass.ts](../../../src/renderer/glass.ts)). In today's renderer those trees cost up to a third of a frame, since the main picture draws them as well. Here the card leaves out what is behind the eye, piece by piece.
- Trees and beds rest while only the head turns. When a pool took its picture in such a frame, the trees stayed as the pool had set them out for its own seat. They no longer rest then.
- **Did not work at first:** a pool that wants its own picture clears one strip of a picture it shares with the other pools, by `clearBufferfv`. [gl.ts](../../../src/marquetry/gl.ts) did not have that call, and only the mini came near enough to a pool to find out. The call is there and keeps to its strip. The plain clear of a strip also failed where a picture has no depth, so both are now drawn in the scene "strips of one picture" of `npm run check:webgpu`. `tests/marquetry/calls.test.mjs` reads every WebGL call of the scene and of three.js, and fails when one is not in `gl.ts`.

## The store was full, because a map that nobody drew still asked

At the Ville de Paris the mini came to rest 2.59 times coarser than wanted, and 1.61 times in the next version, where 6dec7600 had 1.00. A picture that is kept goes on needing the shapes it was last chosen with, so that it can be drawn again.

- Cameras of pools and windows that had drawn nothing for 200 frames were only let go when a new camera came. At rest none does, so their last pictures kept their shapes. They now go by themselves ([joined.ts](../../../src/marquetry/joined.ts)).
- The large map was chosen once for the whole fair, only to lay it out, and so every shape of the fair was asked for and read, though its squares come from files. It is now laid out without choosing anything. 961 MB read became 332.
- With both, the mini has 1.00 again.
- `joined.chooser().askers()` counts for each view (eye, sun, map in parts, mirrors) the bytes it needs and those that nobody else needs. The mini reads it, as the whole fair does not fit in a container at eye height.

## It came to rest late, and not for long

With all of that mended the mini still needed 90 s, and then something was missing again and again. Two causes were found by reading the code. Neither has been measured by itself.

- The maps of the sun are drawn in parts over several frames, and what all parts of a round need was added up. A round counted as over after 16 choices. Every window and pool chooses too, so with some of them in view a round was over in the middle, and shapes of the other parts were thrown out and asked for again. A round now lasts until a part comes again, and what the round before needed counts until the new one is through (`gathers` in [chooser.ts](../../../src/marquetry/chooser.ts)).
- Shapes round the visitor are fetched ahead. If they were more than fit, it began again for ever, each time pushing out what had come before. It now stops at what can lie beside the shapes in use (`spare` in [store.ts](../../../src/marquetry/store.ts)).
- A store that was full of shapes nobody needs just now also counted as crowded, for ever, so nothing was fetched ahead any more and shadows waited longer and longer for their finer shapes. Now only what is needed counts. A full store is as it should be.
