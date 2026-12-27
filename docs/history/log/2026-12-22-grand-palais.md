# The Grand Palais was rebuilt from a laser survey of the real one

22 December 2026 · River and city

The critique asked for thinner urns and horses clear of the parapet (A46137S). Measuring those two showed that the walls, corners, main entrance and dome were wrong too.

## Worked

- IGN's LiDAR covers the whole palace. 848,000 points load in five seconds and give every ledge to about 10 cm: 14 columns 4 m apart in each wing, urns in pairs over every fourth bay, the hollow corner below the horses, the portal with its two high stands and arched gable, the kerbs and gutters of the roofs, and the ring of the dome. Tables are in [research](../../../research/bridge-survey/grand-palais.md).
- Four plates show what the points cannot: A73794X (corner, horses, windows), A46137S (urns, parapet, capitals), A47920 (stone groups, gable, lantern) and A-144_0025 (all roofs, urns read to 0.5 m of LiDAR).
- One mitred sweep (`sweep` in `src/backdrop/palaisWalls.ts`) draws each moulding round the whole outline, so no two courses meet in a corner.
- The avenue really lies 1.6 m below the deck of the bridge, while the scene draws it level. Walls now rise with the street, as the plates taken there need, and the difference runs out at the ridge, which is seen from the river (`lift`).
- A46137S rose from 51 to 53. A45530 and A73765X stay at 73 and 48.

## Did not work

- `/mnt/project-files/aerial/A-144_0025.jpg` still has the white border of the scan. Pixels for `tools/airCamera.py` must come from `public/photos/full/A-144_0025.jpg`. The border put everything 15 m too far north.
- Heights read from A47920 come out 4 m too high at 170 m, because its camera was fitted on the gate alone.
- The laser survey dates from 2023, during repairs. Flat covers over the north end and beside the crossing are not the roof. The north end mirrors the south.

## Open

- The lower part of the portal, the wall below its stands and the garden side are inferred.
- The cameras of A46137S and A47920 should be solved again, on the palace as well as the gate, once the gate has moved to its place.
- The clock tower stands to the right of its place in A46137S for the same reason.
