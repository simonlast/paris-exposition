# The steps after the scene read less

28 December 2026 · thread "Make trees and walking faster"

**Question.** In flight at 45 m the step that steadies the picture takes 1.0 of 21 ms on the Mac mini, and the two that fill a single dot 0.4. What of it is not needed?

**Answer.**

- A dot that moves by more than about seven others keeps nothing of the pictures before. It still read the nine dots around it, only to throw them away.
- The eye judged its opening in one single dot, which read 1,920 places one after the other. A card is quick when many dots work side by side, and here one had to wait for each.

**Change.** `steady.ts` looks at the depths first, and at the colours only where something of the pictures before is kept. The 384 spots the eye judges by are a small picture of 24 by 16 (`spotGLSL` in `look.ts`), and the one dot reads that.

**Checked.** The same bytes as before in 14 pictures of a small scene: creeping, fast and from above, with the film of the walk. WebGPU gives the picture WebGL gives.

**Still open.** Times on the Mac mini.
