# The mean of the samples is made as the pass ends

28 December 2026 · thread "Make trees and walking faster"

**Question.** On the Mac mini the pass that lays the finishes ran 1.97 times a picture in flight. What is the second one?

**Answer.** Every pass of the live page, written down with who began it, says so: the second draws nothing. three.js asks for the mean of the four samples once the scene is drawn (`blitFramebuffer`), and `gl.ts` made a pass of its own for that. It takes up all samples from memory and puts them away again. The same goes for the mirror of the river and every pool.

**Change.** `openPass` makes the mean as the pass ends, where it went last time (`meanFor`). The blit right after it then has nothing to do. If something else came between, or what is drawn shows that very mean, it is made afterwards as before.

**Checked.** Two scenes with four samples in `tests/marquetry/scenes.js`, one of which shows its own last picture: the same dots as WebGL.

**Still open.** Times on the Mac mini.
