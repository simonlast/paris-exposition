# The floor of the planted court

23 December 2026, south esplanade. `src/south/courtPaving.ts`, `src/south/court.ts`.

## Worked

- **Lay the plate flat before drawing a floor.** With the fitted camera, each point of the ground plan reads its colour from the plate. Joints that look like noise in the picture become a clear plan. Laid flat the same way, our own picture shows the camera's errors too, so compare the two plans and not the numbers: distances from the lens come out 6 to 18 % short.
- The floor was long brown planks. A47125S and A47122S show four rows of square stones, about 26 cm, round the pool. They turn at each corner of the octagon along a pale line. In the way to the south gate lies brick: a course on end between two flat ones, a border across on both sides and a herringbone field between.
- **Inferred:** the plate shows the first metre and a half of one way. The same goes on to the gate, and the other three repeat it. A47172 shows two more ways, in the same tone but too far off to read.
- Tone, from A47125S against the pale band beside it: stone 0.32 of its light, brick 0.29. Ours had 0.30, but far too orange.
- Kerbs, crossings and slabs of the channels were 7 to 10 cm high. In all three plates they lie level with the floor. Only the channel is sunk.
- The rim of the pool was dark blue on ochre. It is pale all over, with soft grey-blue drops in white outlines, a thin ochre line, and a white band with one thin zigzag.
- One round grating shows in the way to the south and one in that to the north.
- The dark leaves and the yellow ones were too bright for the court. `heartBed` takes a `shade` for that.
- The gilt of the pillar's relief is 0.85 as bright as the stone round it and its ground 0.78 (A47125S).
- Light under the canopy: A46166S, A46172S and A47122S have the raised `bounce` that A47125S got before. Walls and paintings were a third as bright as in the plates. A47122S also has a low morning sun instead of one at two in the afternoon.

## Did not work

- A white collar round the rim of the pool stood a finger higher than the tiles and threw saw-toothed shadows. It ends level with them now.
- Drawing the court to look at it: four minutes each time for what the pool mirrors. A copy with `poolsLeft = false` in `src/world.ts` takes 40 s, with dark water.

## Edges

Steps, copings, sills, piers and bases of Nancy, Roubaix, Lyon, Goldscheider and the court use `softSlab`: 8 mm rounded edges that catch the light, for the same corners in memory. Not for walls made of several slabs in one plane, where each edge would show as a joint.
