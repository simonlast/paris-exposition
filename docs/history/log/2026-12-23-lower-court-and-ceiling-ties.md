# The court of Place Clichy goes down, and the ceilings' cross pieces swell

Photographs: A45499S, A45590, A45572S for the court, A45530 for the ceiling.

## Worked

- Leaving the height of the court free while solving a camera. A45499S then settles at 16 to 22 cm below the avenue and A45590 at 9 to 16 cm. The paving itself is laid at 18 cm (log/2026-12-23-clichy-court-lower.md).
- One function, `clichyFloor(x, z)`, for the paving and for everything that stands on it. Walls, stairs and kerbs go on down to y -0.4, so no slope of the ground can leave a gap under them.
- The old camera of A45590 was up to 90 pixels of 1,900 off at the foot of the northern pavilion, because it had been solved with the court too high. The new one is within 15 pixels at most points of the pavilion, and within 45 at Lambert's fence. A first solution on the pavilion alone looked better on paper but put the southern pylon across the right edge of the picture: always add a point near each edge of the plate.
- The turf of Lambert's two gardens shares one set of rules, but only the eastern one meets the court. Shapes are cut later on other threads, so each now remembers its garden (`own` in `src/lambertSites.ts`).
- The cross pieces of the bridge's ceilings are straight along a painted panel and swell about 4 cm over a plain red one. Read from the ten that show in A45530.

## Did not work

- Solving A45590 with the level of the terrace free as well. It gave a terrace 25 cm lower than the pavilion's sill allows, so the terrace stays tied to the buildings.

## Also

- A45590 was lit from the east at breakfast time. The shadows of its fountain and fence lie about 38 degrees west of north, which is late morning, and the southern faces then stand in the sun.
- Mud at the foot of a wall was counted from y 0, so everything below it turned brown. `src/renderer/facade.ts` and `scans.ts` now count from `clichyFloor`.
- Looked at from the photographs A45590, A45572S and A45499S, and from the court towards both stairs, the bank, its kerb, the pavilion's foot, Lambert's corner, and up into the arch from below.
