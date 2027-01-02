# A faint mirror may be coarser

27 December 2026 · Make trees and walking faster

Simon, 27 December 2026: "focus on big rocks that get us fundamental wins in perf". On the first 300 m of the flight the card works 29 ms on a picture. The river's mirror and picking its triangles take 7 of them.

## Found

- Water gives back all light at a glancing view and little from above, and the mirror's shapes may be coarser by that much. But this went by the flattest ray of the whole view. With the horizon in the picture that is always level, so the rule never helped in flight.

## Changed

- It goes by the farthest water in the view (`riverUpTo` in `src/renderer/riverCamera.ts`). From 45 m up an error may be 1.7 times larger at 300 m from the bridge, 2.8 times at 120 m and 5 times at 60 m. Low over the water it stays as it was.

## Checked

`tests/riverCamera.test.mjs`. Not seen in motion on a card yet.
