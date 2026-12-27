# A hall seen only through its doors

27 December 2026 · Make trees and walking faster

Simon, 27 December 2026: "focus on big rocks that get us fundamental wins in perf". In flight at 45 m the page itself works 18 ms on a picture. A good part of that goes into about 280 single draws. 33 of them were the hall of the stained glass pavilion.

## Found

- Seen from outside the hall shows only through its two doors, but it was drawn from everywhere.

## Changed

- `src/renderer/rooms.ts` is general: a room names its doors, and what stands in it is left out of a picture when no straight line from the eye goes through a door to it.

## Checked

`tests/throughDoors.test.mjs` tries 2,000 lines through a door, and looks from behind, from beside and from high up.
