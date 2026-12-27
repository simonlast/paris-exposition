# No scroll is lost when frames are slow

22 December 2026 · Interface

## Worked
- Chrome merges the scrolls that arrive during a slow frame into one long scroll. We cut every scroll at 240 px, so the rest was lost: the full walk on a Mac sent 14 scrolls, five counted, and the climb stopped at 43 m. The height after a scroll (`rise` in `src/flight.ts`) now depends only on the pixels scrolled, in one event or many.
- `check:quick` sends one long scroll for the way down, and a unit test compares long with short.
