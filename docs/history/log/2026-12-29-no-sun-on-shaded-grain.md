# No sun on grain in the shade

29 December 2026 · Find what shifts while moving

- 39 places along the main paths were drawn from two spots a pace apart, turned, and with half of the dots, and the same points of each surface compared. The tree trunks stood out: where the sun leaves the bark, white dots lay strewn over the shaded side. They came and went with every step, and were gone with half of the dots (trunk at 60, 400).
- Grain is drawn by leaning the normal. A single furrow that leans towards the sun took full sun, though its trunk had turned away there and all that stands before it would keep the sun off.
- The fronts of houses had been cured of the same on their own (`facade.ts`, white worms on a shaded wall). Now all solid finishes share the cure, in the one place where the sun is laid on (`grainSun` in `src/renderer/shadow.ts`). Faces with no sun of their own read no shadow map either.
- A trap in the test: below 600,000 dots the page takes a shadow map of 1024 instead of 4096 dots, and shadows of leaves then fall into blocks. Judge shadows only in larger pictures, or with the map set to 4096.
