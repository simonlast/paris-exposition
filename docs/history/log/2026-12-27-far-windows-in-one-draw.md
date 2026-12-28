# Far windows in one draw

27 December 2026 · Make trees and walking faster

Simon, 27 December 2026: "focus on big rocks that get us fundamental wins in perf". In flight at 45 m the page itself works 18 ms on a picture. A good part of that goes into about 280 single draws. About 47 of them were far shop windows.

## Found

- Windows under 2.5 dots across share one draw, and so do those over 6. Between the two each fades from plain daylight to the picture of the street, and had a draw of its own for that. From the air those are the windows 150 to 900 m away.

## Changed

- Each window carries how much of the street it shows (`fades` in `src/renderer/glass.ts`), so the fading ones join the shared draw. The fade itself is the same.

## Checked

In a small scene with 120 windows, seen from 700 to 120 m, no dot differs. `tests/glass.test.mjs` holds each window's fade against its own distance.
