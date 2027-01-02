# Half the bytes in motion

29 December 2026 · Make trees and walking faster

In motion the samples of the scene are laid out over every dot of the screen, then added to what earlier pictures showed. On the Mac mini that laying out took 1.3 ms.

## Changed

- The laid picture takes four bytes a dot for eight. It holds the root of each colour, pressed below 1 by its brightness as the next step presses it anyway, in ten bits. How near the closest sample lies has two bits left, rounded by chance so that it is right on the whole (`stretch` in `src/marquetry/gl.ts`, `src/renderer/steady.ts`).

## Measured

In the test garden, turning and walking, against eight bytes: brightness within .1 of 255 in light and in shade, contrast and likeness to the finer picture the same to within .02. The sky has no more steps than before.

## Open

Card time. It is written once and read five times for each of 5.9 million dots, so it should win something, but only the Mac mini can tell.
