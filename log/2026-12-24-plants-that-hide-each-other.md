# Plants of beds take less than half the triangles, with the same picture

24 December 2026 · Renderer, planting · no pull request yet

The Mac mini found that the plants of beds, hedges and lawns are the largest cost on the card: 17 of 41 ms in Moser's garden, and most of the bare pass at the esplanade.

## Worked

- **Counted first.** Of 15 kinds of plant, most took 5 to 10 triangles for each dot they cover from 15 to 60 m away. In a made-up bed 40 m deep that came to some 40 a dot, as about ten plants stand behind each other.
- **Leaves that others hide go first** ([exposed.ts](../src/marquetry/exposed.ts)). Each leaf is looked at from 26 sides, from a little below up to straight above. When a plant gets simpler, those stay that show most, and nothing grows for what nobody saw. Before, every second leaf went. Leaves that show from no side still count a little, so close by none is missing.
- **More steps between fine and coarse.** Many steps shared one error and were taken at once, such as from 2,586 to 137 triangles for a lobelia. Now each counts as a little further off than those below it, and the picture test says from where on it will do.
- **Small bunches of whole leaves.** Pieces were as large as half a plant, so a bed hid nothing of itself. A plant is now halved again and again down to 128 triangles, and no leaf is cut in two.
- **Blocks of 16 triangles that others hide are left out too.** The leaves of a bunch lie in an order in which every 16 triangles are near each other. Once a piece arrives, the card works out a box round each block, 64 bytes a piece. The first go draws the blocks that would have shown in the last picture; the others wait for the second, which holds them against what stands there by now. So nothing comes a picture late.
- **In the renderer, in software**, a bed with five kinds of plant from 3 to 28 m away, bare triangles: 8.5 million before, 4.7 with the new steps, 3.5 with hidden blocks left out as well. The last step changes no dot of the picture. Against a picture with nine times as many dots and nearly all leaves, dots are 29.0 of 255 off, before 28.9, and light is the same.
- Files of such shapes grow by 2 to 5 %.

## Did not work

- **Taking the picture too early.** The first count, 3.8 million, and a picture with leaves as large as plants were both taken while finer steps were still on their way. Wait until nothing is asked for any more.
- **Bunches of 64 triangles** drew about a tenth less than those of 128 in an earlier state of this work, but took half as many frames again to arrive. Bunches of 128 already take more than before: about 55 frames in software against 38.
- Not comparing what is no look (the place on a leaf, how far wind carries it) changed nothing. Nor did trying further steps after one that looked worse.
- Refusing every step with a leaf grown by more than 2 dots: one such leaf kept a whole plant fine, and twice as much was drawn as without that rule. Growing now adds to the error instead.
- Joining 8 or 16 bunches at a time instead of 4: no better.

## Open

- The time it saves, on the mini: the card draws less, but has to look at more boxes. Also whether detail arrives later there. All plants of beds have to be cut anew.
- Pieces of more than 128 triangles, such as walls and statues, keep all their blocks. Theirs aren't laid in such an order yet.
- Grass keeps its old steps.
