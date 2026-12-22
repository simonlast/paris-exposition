# Cour des Métiers: coffered ceiling, long steps and carved drinking fountains

22 December 2026 · Cour des Métiers, plot 1

## Worked
- The ceiling of the canopy follows A46172S, measured along the ribs of two piers: two flat slopes, a beam 3.2 units from the wall and another at 4.45, panels with two fine mouldings, bowed ribs that end at the second beam. The old one was one smooth vault that rose half a metre too high.
- Three shallow steps lead from the walk down to a strip round the hedges. The pillar of the fountain shows the level: its foot lies 0.3 units below the walk.
- The drinking fountains are read from the one 8 m from that camera: hexagonal pillar with a carved band, dark glazed heads under a tray cut with scales, a smooth dome with beads and a knob. An angular basin follows the hedge corner at their foot.
- The hedges run on to their corners, darker and without the wide gap.

- A47125S and A47172 were solved together with one jar that both show. The lenses were 1.75 and 2.17 m above the street. Pool, beds, pylon and jars then fall into place: corners that were 200 px out are within 15. The jars stand 10.46 units out on the diagonal and are a tenth slimmer. The hedges leave a gap behind each.
- The figure on the pylon is no longer ours. A47125S and A47122S show the same carving on two faces, so the two were laid flat, averaged and turned into heights (`tools/court_builder.py`, then `relief.py`).
- The rim of the pool lay buried under the floor. It now shows all its mosaic, and the water mirrors the pylon, hedges and murals (`pondWater.ts`).
- Wrought iron gates from A47172 (`courtGate.ts`): bands of square rosettes, a lozenge with beads, spirals, paired posts with twisted rods.
- Narrow brown stones inside the hedges, cherry laurel instead of box.
- The garden's floor runs out under the gates on pale sills. All cameras that stand on it keep the height of their lens (`eye` counts from the floor, so it changed). `standpoint()` in `matches.ts` now corrects from 2 cm on, not 10, so that a camera at the edge of a step opens where it stood.

## Did not work
- The first fits of A47125S kept a pylon corner that is hidden from the camera and points of the wall taken from a picture whose floor had moved since. Everything stood 15 to 40 px off while the residuals looked small. Draw the result and lay the measured points over it before believing a fit.
- A relief key that another part already uses (`court-gate`) draws the other part, blown up. Search the key first.

## Open
- The heads under the tray are only dark bulbs. No photograph shows what they are.
- The shape of the corner basins beyond the frame of A46172S is inferred by mirroring it across the diagonal.
- The garden inside the hedges may lie 10 cm lower. The two plates solved together only hint at it.
- The carving is assumed on all four faces. Two are seen.
- The niche bronzes stand in poses of their own. They need the method in crafts, not modelling by hand.
- A47127S, A47131S and A47169S show a low carved scroll band, about 30 cm high, between each painting and the ceiling. Ours has only a line of beads. The posts of the rails stand a little closer in the plates.
