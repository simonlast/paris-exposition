# Groups of pictures that stayed for ever

On the Mac mini the graphics process of release 46 grew from 6.8 to 9.0 GB while walking 1.8 km in four
minutes, by some 10,000 regions of 125 KB on average. The page stayed level.

## Worked

- Counting what the page asks of the card. `create…` and `finish` of WebGPU were wrapped on the live site,
  by who called them, with a `FinalizationRegistry` for what the browser had cleared up. In 35 pictures
  along the Cours, 0.46 m apart, one kind was made often and never came back: groups of pictures
  (`boundOf` in `gl.ts`), 1,089 of them. All other kinds came back.
- The layer keeps one group for each choice of pictures that a program ever met. A picture gets a new
  number when it is replaced, unpacked or read with other limits, so groups with the old number stayed
  without ever being found again, up to 4,000 a program. Now
  1. a picture that is read as it was once before gets its old number back,
  2. every 1,200 submits all programs are gone through, a hundredth of them a frame, and groups with a
     picture that is gone, or that nobody asked for in 6,000 submits, are let go.
- `tests/marquetry/comeAndGo.js`, part of `npm run check:webgpu`: a wall with another picture in each of
  240 frames keeps 21 groups at most instead of 240, and looks right.
- A profile of the live site along the Cours showed two more wastes in the lists that repeat draws
  (`again.ts`). When a picture was replaced, a repeated draw made a group of its own, and once its turn came
  to be drawn the usual way it got the shared one, so its list was written down twice. Both take the shared
  one now (`boundBy`). And one new draw sent the numbers of all draws to the card again; now only its own go.
  The page sent 4 to 8 MB of numbers a picture there. The gain on the Mac is not measured, and small: both
  calls that send took 5 % of the page's own time.

## Open

- What a group takes on a Mac is not known yet. In software it is 38 KB with 14 pictures.
  `node tools/proof/roomOf.mjs things` measures it, with other small things beside it.
- 187 small buffers of numbers (1.3 MB in all) were made in the same 35 pictures and stayed as well.
  These belong to shapes that are drawn whole and came into view for the first time.
