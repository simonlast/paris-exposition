# Gathered in one go

29 December 2026 · Make trees and walking faster

In motion the samples of the scene were laid out over every dot of the screen, written down, and read again five times a dot by the step that adds them to earlier pictures. On the Mac mini those two steps took 2.4 ms, and walking at Moser's garden 17.7 ms a picture for 16.4 before the picture was sharp in motion.

## Changed

- One step does both (`gather` in `src/renderer/steady.ts`). It reads the samples itself, and the same samples tell what else there is around, which the earlier pictures are held to. Nothing is written in between: about 15 reads a dot for 20, and one large picture less on the card.
- Finishes may read the samples of a dot one by one: `sampler2DMS` in `src/marquetry`, bound by the picture that holds their mean. WebGL can't. `stretch` in gl.ts and `src/renderer/stretched.ts` are gone.
- At rest nothing changes.

## Measured

Test garden in software, two steps and one, turning: grain of gravel at middle distance .81 and .85 of that at rest, far .26 and .30, leaves .95 and .97, jumps along upright edges 1.16 and 1.05 (.87 at rest). Walking: .92 and .95, .28 and .31, .89 and .91, 1.22 and 1.09. All a little nearer to a picture with four times the dots. Plants in the wind leave no trail.

## Open

Card time, on the Mac mini.
