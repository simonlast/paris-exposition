# Cour des Métiers: coffered ceiling, long steps and carved drinking fountains

22 December 2026 · Cour des Métiers, plot 1

## Worked
- The ceiling of the canopy follows A46172S, measured along the ribs of two piers: two flat slopes, a beam 3.2 units from the wall and another at 4.45, panels with two fine mouldings, bowed ribs that end at the second beam. The old one was one smooth vault that rose half a metre too high.
- Shallow steps lead from the walk down to a strip round the hedges (four of them, see the evening below).
- The drinking fountains are read from the one 8 m from that camera: hexagonal pillar with a carved band, dark glazed heads under a tray cut with scales, a smooth dome with beads and a knob. An angular basin follows the hedge corner at their foot.
- The hedges run on to their corners, darker and without the wide gap.

- A47125S and A47172 were solved together with one jar that both show (superseded by the fit of five plates below). The lenses were 1.75 and 2.17 m above the street. Pool, beds, pylon and jars then fall into place: corners that were 200 px out are within 15. The jars stand 10.46 units out on the diagonal and are a tenth slimmer. The hedges leave a gap behind each.
- The figure on the pylon is no longer ours. A47125S and A47122S show the same carving on two faces, so the two were laid flat, averaged and turned into heights (`tools/court_builder.py`, then `relief.py`).
- The rim of the pool lay buried under the floor. It now shows all its mosaic, and the water mirrors the pylon, hedges and murals (`pondWater.ts`).
- Wrought iron gates from A47172 (`courtGate.ts`): bands of square rosettes, a lozenge with beads, spirals, paired posts with twisted rods.
- Narrow brown stones inside the hedges, cherry laurel instead of box.
- The garden's floor runs out under the gates on pale sills. All cameras that stand on it keep the height of their lens (`eye` counts from the floor, so it changed). `standpoint()` in `matches.ts` now corrects from 2 cm on, not 10, so that a camera at the edge of a step opens where it stood.

## The walk, the piers and the rails (evening)
- A46179S is a new comparison. Its lens was solved on the corners and edges of three paintings, to 2 px.
- The floor of the walk was 0.34 m too low. Posts, piers and rails in four plates put the top of the rail 1.05 m above it, and the two southern cameras now stand 1.55 and 1.56 m up, a tripod's height. Four steps of 15 cm lead down to the strip, not three.
- **The lace on the piers.** Its motif is 15 plate pixels wide and looks like noise. The pattern repeats on a lattice, so each of three plates was laid flat on the pier and all its repeats averaged (`tools/sculpture/court_lace.py`). The three averages agree to 0.95: rows of crescents, lozenges and small buds. The shading split into halves, odd and even about the motif's axis, gives the height.
- **The cornice.** Thirty-six repeats in A47127S, A47131S, A47169S and A46179S: three roses, then pointed leaves that overlap like scales, each hollowed under its tip.
- The niche has a pointed head cut flat, a broad moulding and a fine groove round it. The pier has a plain base, a slab on its head and a bordered field of lace.
- A hollow moulding runs under each painting. Its section stands against the pier in A46179S.
- The rails are bent iron tube, turned back to the pier at both ends with round flanges. The posts bend over into them, all toward the south-west corner.

- **Five plates in one fit.** Solved one by one, the garden plates disagreed by up to 40 px. Solved together, with the heights of jar, stand, pylon and floor left free, they agree to 3 px, and every lens ends 1.4 to 1.5 m above its floor. It moved a good deal: the garden was 17 cm too high and its water 27 cm, the pylon and the pool 4 to 5% too small, the four steps 0.4 units nearer the wall and steeper.
- The water now lies below the street, so the slab of the esplanade has a hole there, as it has round the Collectionneur's sunken garden.
- The black jars stand on eight-sided stands with a wide base course, not on short round ones, and the dark foot under each jar has two eight-sided steps.
- **A plan out of photographs.** With their cameras known, A47122S, A47125S and A47172 can be laid flat on the ground. Kerbs, channels, beds and the pale slabs at the head of each channel then read off like a drawing: an eight-sided walk 4.65 units from the middle to its flats, paths 1.3 wide, channels that begin at that walk and not at the pool. The hedges are lower than ours were, about 0.95 to the tips. Their ends at the corners are cut slantwise: from inside there is a gap beside each jar, from outside there is none.
- A camera at the edge of a step (A73775XS) could need a lower standing height, but `standpoint()` looked only upward. It now looks both ways.

- The middle piers of the open north side stand in line with those of the south wall, 4.08 from the middle. At 4.4 they blocked the camera of A46172S.

## Did not work
- The first fits of A47125S kept a pylon corner that is hidden from the camera and points of the wall taken from a picture whose floor had moved since. Everything stood 15 to 40 px off while the residuals looked small. Draw the result and lay the measured points over it before believing a fit.
- A relief key that another part already uses (`court-gate`) draws the other part, blown up. Search the key first.

## Open
- The corner basins have deep compartments with stepped rims in A46172S, at the very edge of the plate. Ours are flat plates with shallow pools.
- How far back the northern steps lie is only bounded: more than 1 unit further than the others.
- The heads under the tray are only dark bulbs. In A46172S they are carved, perhaps faces, about 20 plate pixels wide: too few to read.
- The shape of the corner basins beyond the frame of A46172S is inferred by mirroring it across the diagonal.
- The carving is assumed on all four faces. Two are seen.
- The bronzes of craftsmen in the niches. The plates show six: a glassblower with his pipe (A46175S, A46176S, A47171), a man in a smock with a gathered apron and a cloaked man bent over a tall tool (A46179S), one with a knee raised, a bowed one in an open shirt and one with both hands on a staff (A46173S). The two made-up figures are taken out until they are built.
- The three steps between hall and walk are inferred from the two levels. No plate shows them.
