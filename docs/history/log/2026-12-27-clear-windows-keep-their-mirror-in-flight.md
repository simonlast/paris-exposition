# Clear windows keep their mirror for longer in flight

27 December 2026 · Make trees and walking faster

Simon, 27 December 2026: "focus on big rocks that get us fundamental wins in perf". In flight from 45 m two wide clear windows by the main gate had the fair drawn into them every fourth picture. That was 7 % of the page's work and a pass more for the card.

## Found

- Clear glass seen head-on sends back a sixteenth of the light, so since this morning a large window may lag by up to four times as much as a silvered one. Small ones didn't get that.

## Changed

- Both sizes go by the same rule (`lags` in `src/renderer/glass.ts`). Silvered glass keeps its limits.

## Checked

A scene of 60 houses before one window 22 m wide, flown towards from 128 to 52 m: 5 mirrors in 85 pictures instead of 17, and no value is more than 3 of 255 off the true mirror, as against 2 before. `tests/glass.test.mjs`.
