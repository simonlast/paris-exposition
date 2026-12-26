# The surfaces that still flickered in release 15

22 December 2026 · Interface

The [sweep of the whole fair](../../critique/restless.md) named these. Each was two faces in one plane.

## Worked
- Galerie des boutiques: the lead deck ends 1 cm inside the stone bands (`strip` in `src/backdrop/plainRoofs.ts`).
- Cour des Métiers: every door has a threshold of 15 mm. It lay 1 mm over the paving.
- Pomone: the platform starts where the hall's plinth ends, and the chevrons stand 4 mm proud, not 1.
- Poland: the lintels stay 2 cm above the ceiling of the hallway.
- `tools/sharedPlanes.mjs` now gives the true direction a face looks in. Pairs on the ground that face down (0 -1 0) do no harm: nobody sees them. That is all that was left at the river wall.

## Open
- To be measured on a Mac after the release.
