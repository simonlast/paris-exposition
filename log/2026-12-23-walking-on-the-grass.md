# Walking on the grass

23 December 2026 · Planting · every lawn · Page: [interface](../docs/interface.md)

Simon: "i want to be able to walk on the grass for example in the lambert garden".

## Worked
- One map of every lawn, read off the finished scene instead of outlines drawn by hand: `tools/lawnMap.mjs` takes the tiles of turf with their height, and blocks what grows or stands on them, with room for a body. `src/lawnGround.ts` answers for the lawns, and `walkable()` and `standHeight()` ask it first. Feet stand on the turf now. On lawns that were open before, they were 10 to 50 cm under it.
- Box edging, daisies, hoops and thin rails under 55 cm are stepped over. Flowers, shrubs, trunks, seats and anything taller stop a visitor at their real edge.
- A piece of lawn only opens when a walk from it leads 45 m away, so nobody gets shut in between beds.
- The rim of a lawn, 60 cm, slopes down to the walk. With 40 cm the hand-drawn outlines, which end up to 35 cm outside the turf, left invisible walls 5 cm thin. Only walking across in 3 cm strides showed them.
- The join makes the map again at its geometry check, from the scene it has built anyway.

- The two lawns behind the trellises of Lambert's garden: the plates show no way in. A visitor passes the fence at the step of its far corner (`lawnGates` in `src/lambertSites.ts`), where no camera is near in the west and only A45499S in the east. That is a choice for walking, not evidence. The fence is drawn as before.

## Did not work
- Trees taken by the crown closed half the avenue lawns. Only what is lower than 90 cm counts.
- Using the lawn's rules for steps and floors laid over grass shut the stairs of L'Esprit Nouveau and two house doors. Those keep their own rules.
- Writing `src/lawns.json` while a tool has the scene loaded through Vite: the modules that read it start afresh and lose what they had built. Write last.

## Open
- `clearGround()` still counts whole gardens as taken, because trees are planted by it.
