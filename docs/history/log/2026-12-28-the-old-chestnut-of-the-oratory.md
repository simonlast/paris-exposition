# The old chestnut before the oratory

The great dark tree in A47139 borrowed the form of another chestnut and was half as thick as in the plate. Now it is
read limb by limb (`tools/plants/oratoryChestnut.mjs`), like the tree of Alsace, and is form 30.

- **Where it stands.** Plan VII has a ring 11 m from the camera. In the plate the low fence passes behind the trunk,
  and the foot stands at the lower edge of the picture, which makes it 9.35 m. The plate wins.
- **Trunk and limbs.** 53 cm thick, forked at 3.2 m. The right limb crosses the gable, so it leans towards the camera.
- **Inferred:** how far limbs lean to or from the camera, and all that rises above the picture.
- **New forms count in four places:** `treeForm` in `foliage.ts`, the type in `outer/plan.ts`, the list of `speciesOf` in
  `crownNumbers.ts` and the number and heights in `tests/foliage.test.mjs`. `widthOf` took every form above 27 for a slim one.
- **Why the old one was so thin:** `clearTrees.mjs` had narrowed it to .42, since it stood too close to the logs.
