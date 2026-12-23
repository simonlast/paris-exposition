# Opening time of each release

Seconds from the address until the poster says Enter, and then until the picture moves, from the main gate on GitHub's hosted Mac (macos-26) at 100 Mbit/s. A real Mac is faster. Machines differ, and the last column shows by how much: milliseconds for work that never changes.

Every change of the site on main is timed by itself (`.github/workflows/opening.yml`). `node tools/openings.mjs` adds the results here. A jump of more than a fifth, on machines that are alike, needs a cause: read the stages in that run's summary.

The first two rows are from macos-15 and from branches just before release 21 and after release 27.

| Commit | UTC | First visit, Enter | Later visits, Enter | First visit, still | Later visits, still | First visit, MB | Machine |
|---|---|---|---|---|---|---|---|
| edeeeb70 | 2026-12-22 13:43 | 93.76 | 39.89, 44.57 | 2.02 | 1.14, 1.34 | 91.4 | |
| da2b47c4 | 2026-12-22 20:52 | 120.34 | 73.44, 71.74 | 33.67 | 25.66, 26.01 | 114.3 | |
