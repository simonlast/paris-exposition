# The Petit Palais front and the plaza behind the main gate

22 December 2026 · Petit Palais, avenue between the palaces

## Worked
- Turn round at the main gate and the Petit Palais stands there stone by stone: garlanded columns, wrought gate, balconies, urns, carved figures. Built from Girault's own album and Guérinet's plates of 1900.
- The slanted air photograph of 24 May 1925, laid flat, is a plan of the plaza good to half a metre. Kerbs, lawns with white ribbons, shrubs and lamps come straight from it. Try this for any ground north of the river before using later plans.
- Carvings solved from the plates with the relief route. `panel.py` can now cut to a mask, repeat, mirror, bend round an arch and wrap round a hollow.

- Where the solver returns a flat sheet, two ways out. Dense foliage: read depth from how dark the hollows are. Large figures: trace outlines on the plate, round the bodies inside them, lay the folds on top (coat of arms).
- Give a carving's shade map only a light touch of the plate's own shading. Depth already darkens the hollows, and both together look like black holes.

## Did not work
- The normal estimator on some close plates (coat of arms, corner nude, leaf band), also with softened contrast.
- Solving a long strip in one go. The normal estimator shrinks the long side to 1024, so the fruit came out as cracks. Cut strips into nearly square pieces.
- Walls beside the entrance steps. The first version had them; the square-on view shows none.
- Baking a panel while a page renders and another solves: 15 GB is not enough for three.

## Open
- The four statue groups of the porch. Their pedestals are empty.
- The far side of each repeated carving is inferred. See [research](../research/petit-palais.md).
