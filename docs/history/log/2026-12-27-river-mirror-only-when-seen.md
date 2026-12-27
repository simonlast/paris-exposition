# The river's mirror only while water shows

27 December 2026 · Make trees and walking faster

Simon, 27 December 2026, on the avenue: "frame rate right here moving is bad". Turning by 70 degrees and back took the card 12 ms a picture on the way out and 27 on the way back, for the same views (Mac mini). The rest was the river's mirror: 14 ms for a picture of the whole fair from below, though trees hide the river.

## Cause

The page asks the card whether any water showed and stops the mirror if not. That answer counted only while the eye had turned by less than 0.1 since. Whoever turned a little faster got it too late, so the mirror was drawn, which made pictures later still. So it kept itself going.

## Built

- An answer counts for a turn of 0.35 and a step of 1.5 m (`src/renderer/glimpse.ts`). Water that comes in at the edge has the light of the sky for some pictures.
- Where water does show, a mirror drawn in motion is a little wider and serves until the eye has moved by 12 cm or turned by about 5 degrees (`riverMirrorLasts` in `src/renderer/riverCamera.ts`). What water mirrors hangs on where the eye is, not on where it looks. At rest it is as fine as before.

The cause is worked out from the times and the code, not seen in the fair yet. The Mac mini has been asked for the answers of the card on that turn.
