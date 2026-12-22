# The ground of the fair, as one outline

22 December 2026 · Interface

## Worked
- `src/fair.ts` holds the fence line and the entrances. Plumet's plan draws the fence as a dash-dot line and names the gates. On the esplanade the outline follows the air photograph of 24 May 1925.
- It goes beyond the fence on purpose at the arrival in front of the Porte d'Honneur, where visits start, at the arrival at the Porte de la Concorde, where two photographs were taken, and around the two station trenches.
- The river between the two quays counts as inside, so the boats and the view from the water stay reachable.

- Walking, landing and sinking read the outline through `walkable()` in `src/model.ts`. Near the ground the edge stops the way. Aloft the lowest height rises by 80 cm for every metre beyond it, so coming down glides back to the nearest open spot inside. A click outside lands there and keeps the heading.
- Planting asks `clearGround()` instead, which does not know the fence. The city keeps its trees.

## Open
- Nearly the whole edge is open ground today, without a fence.
- The right bank west of the Pont des Invalides follows the kerb on the plan. No photograph has been checked there.
