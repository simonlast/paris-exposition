# Shapes lie on shelves, 30 December

The page asks the card for up to 7.9 GB at its highest, and 2 GB of that is one picture that holds the shapes. On the Mac mini such a picture costs nothing while it is empty and all of it as soon as anything is written into it (2,076 MB, also as 16 layers of one picture). Sixteen pictures of their own with four written into cost 1,019 MB.

So the store is now up to four pictures of 512 MB, called shelves (`src/marquetry/shelves.ts`). It opens with one, and takes the next only when something needs room and nothing can go that nobody would miss. A store that copied itself into a larger one had been tried before and was dearer: for a moment both lay there.

What reads the store finds the shelf from the number of the texel, in the page's shaders as in the card's own programs. All four are named in every draw from the start, a single dot until they are opened. Kept draws would otherwise have gone on without the new one.

**What it costs.** Three comparisons for each corner that is read, and one picture of 512 MB that the card clears when a shelf is opened. Both have to be timed on the mini.

**What may come later.** Before, whatever had once been seen stayed until 2 GB were full. Now it goes sooner, once nobody uses it, had it a moment ago or has it close by, if that saves a shelf. What went last is still kept packed on the page and needs no second fetch.

Nothing here knows the scene. The tests use a ball and the made-up valley, with small shelves: a shelf opens only when it must, nothing moves, no piece lies across an edge, and the pictures agree with three.js.

**A card that takes few pictures.** Opened in the fair, the build was refused some draws by a card that takes 16 pictures in one stage: a finish that is worked out at its corners may name 16, and what finds out which triangles show named two more, five with the shelves. The older two were already too many there. The rule in `gl.ts` now counts them (`canBeSmall`), and `test:renderer -- small` draws once on such a card. A Mac takes 48, so nothing changes on it.
