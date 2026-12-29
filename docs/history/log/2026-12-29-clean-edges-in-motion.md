# Clean edges in motion

29 December 2026 · Make trees and walking faster

The mini's film of the pool showed the edges of pillars a little frayed while walking, and torn for a moment on stopping.

## Changed

- The last sharpening counted what lies along an edge as much as what lies across it. In motion the picture is sharpened several times as much as before, so the little that differs from row to row along an upright edge stood out as dots. Where a dot lies on a clearly upright or level edge it is now sharpened across only (`src/renderer/contact.ts`). No more is read than before.

## Measured

Test garden in software, nine thin posts before the sky. How much each upright edge jumps from row to row: at rest .87, turning 1.96 before and 1.16 now, walking 2.00 and 1.22, just stopped 2.07 and 1.23. Leaves keep .95 of their contrast for 1.00 and are nearer to a picture with four times the dots (.61 for .60). Gravel within .03.

## Learned

- It was not the laying out of the samples. Without sharpening the gathered picture has .94. Reaching farther along edges while laying out won nothing and cost the leaves a tenth.

## Open

The pillars at the pool themselves, on the mini.
