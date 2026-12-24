# The walk of release 12

22 December 2026 · Sources and record

155 views away from the photographs, judged by four fresh critics. The [list](../../critique/walk.md) has 34 finds, and ten faults of release 9 are cured.

## Worked

- The smoother contact shading: no critic named the dots on shaded walls again. In release 9 all four did, in 45 views.
- The rows of trees cured most of the bare sand by the river. The same stations now look like a park.
- Laying the old and the new picture of a station side by side settles in seconds whether a fault is gone.
- The straight-down air photograph from 2,200 m took 348 ms in the sweep of every comparison on a hosted Mac, and the 3D view held. It is back in place of the 1,000 m one.

## Did not work

- Three fixed stations stood where no visitor can, two of them in the Grand Palais, and the walk drew them all the same. It now refuses a blocked station.

## Open

- Shadow edges break into dots. The likely cause is in `sunShadow` in `src/renderer/shadow.ts`: three lookups turned per pixel choose the width of the blur, so neighbours choose different widths. Read from the code, not yet tested.
- Poland's painted hall holds the cameras of A73293 and A45684S, and nobody can walk there.
