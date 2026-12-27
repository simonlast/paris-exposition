# The Petit Palais front and the plaza behind the main gate

22 December 2026 · Petit Palais, avenue between the palaces

## Worked
- Turn round at the main gate and the Petit Palais stands there stone by stone: garlanded columns, wrought gate, balconies, urns, carved figures. Built from Girault's own album and Guérinet's plates of 1900.
- The slanted air photograph of 24 May 1925, laid flat, is a plan of the plaza good to half a metre. Kerbs, lawns with white ribbons, shrubs and lamps come straight from it. Try this for any ground north of the river before using later plans.
- Carvings solved from the plates with the relief route. `panel.py` can now cut to a mask, repeat, mirror, bend round an arch and wrap round a hollow.

- Where the solver returns a flat sheet, two ways out. Dense foliage: read depth from how dark the hollows are. Plain large forms: trace the outline on the plate, round the body inside it, lay the carving on top (shield of Paris). This is not good enough for faces.
- Give a carving's shade map only a light touch of the plate's own shading. Depth already darkens the hollows, and both together look like black holes.
- A face lost in packing, not in solving. Reducing a whole panel to 40,000 faces spreads them over leaves and moulding, and the head gets a few hundred. `panel.py --focus x,y,r,k` keeps the shape k times closer round a point, so eye, nose and lips stay. Compare the packed shape with the solved one before blaming the solver.
- A thin dark rod reads as a step in the wall. Draw it as a stroke along the plate's line, straight in depth and just clear of the wall. Resting it on every bump bends it, and lifting it clear of hand and knee turns it into a blade.
- Look at a cast in its place as well as on its sheet. The lance figure passed the critic while a parapet of the building ran through her legs, and the cornice had a slit you could look down through from the air.

## Did not work
- The normal estimator on some close plates (coat of arms, corner nude, leaf band), also with softened contrast.
- Solving a long strip in one go. The normal estimator shrinks the long side to 1024, so the fruit came out as cracks. Cut strips into nearly square pieces.
- Walls beside the entrance steps. The first version had them; the square-on view shows none.
- Baking a panel while a page renders and another solves: 15 GB is not enough for three.

- Figures from one plate each. The door scene, two women, nine groups of children and a nude looked fine from the avenue and failed the all-round check: a height field has no sides. They need the figure route in [crafts/statues.md](../../crafts/statues.md), not `relief.py`.

## Open
- The four statue groups of the porch. Their pedestals are empty.
- The far side of each repeated carving is inferred. See [research](../../../research/petit-palais.md).
- Moncel's Venus over the end towards the Seine is out again (`resting` in `src/sculptureSites.ts`): from the side her belly and thigh melt into the wall. The field behind her stays plain until she is solved anew. The woman with the lance passed: no joint fault, ranked above the mother and child. From her right her face still smears, because one plate shows only the left side.
