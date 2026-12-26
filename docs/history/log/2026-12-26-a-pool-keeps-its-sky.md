# A pool keeps its sky while one turns

- **Seen** on the Mac mini, releases 55.7 and 55.8: after turning away from Moser's pool and back, the sky in it was
  missing for 1.5 to 2.8 s. No shape was lacking. The true mirror was dropped at every turn, and drawn again ten
  pictures after the last one.
- **Why that was wrong:** what still water mirrors at a spot hangs on where the eye is, not on where it looks. The
  picture stays right to the last bit for whoever only turns.
- **Now** (`src/renderer/around.ts`): a turn on the spot keeps the mirror. Where the old one ends, the traced round
  picture takes over within 4 % of its width. The new one is drawn once one rests, and takes the old one's place when
  it is whole. If one is back where the old one was drawn, nothing is drawn at all. A step still fades it.
- **Tested** in `tests/marquetry/webgpu.mjs`, "a pool looked back at": the first picture after looking aside, away and
  back differs in no more than 0.05 % of its numbers. Turned a little, the old mirror and the new one differ in 0.04 %.
  Not yet filmed in the fair.
- **Half the room on small computers** (`roomFor` in `src/marquetry/joined.ts`): 2 GiB of shapes only where the
  browser reports more than 8 GB of memory. Chrome once said 8 for every larger computer; 159 says 16 for one of 16,
  tried here. A browser that says nothing, such as Safari, gets 1 GiB.
