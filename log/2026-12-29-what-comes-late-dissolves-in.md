# What comes late dissolves in, 29 December

Simon: "way too much flashing in general with progressive loading". If loading is noticed at all, it should look like something soft becoming sharp.

A finer step took the place of a coarser one in a single picture. In a bed of roses close by 65,000 of 400,000 dots jumped by more than 24 of 255 at once. Now the picture before passes over into the new one within 0.32 s, evenly, and 139 dots do.

Nothing is drawn twice for it. The steadying of the picture (`src/renderer/steady.ts`) already holds what stood at each dot before, followed back through the depth, and so far threw it away where it no longer fits. Where something has just come it now stays and fades. The page works out where that is, in 64 x 40 tiles of the picture (`src/marquetry/arrivals.ts`): the balls of the steps that have come, for copies that were more than twice too rough without them. Light and shadow that come fade the same way, but only while the eye rests, as they have no place of their own.

- A share of what is left (an exponential) made the first picture jump most. An even one doesn't.
- A step shows only with the choice after it came, so it is told then.
- Shapes that swap for others (`crownLevels` and the like) are not told of. They wait until the next one is good (`src/renderer/standIns.ts`).

Tests: `tests/marquetry/arrivals.test.mjs`.

Lawns change their shape with the distance as trees do. A tile of grass without its steps has 26 of its 3,400 blades, so the lawn at one's feet was bare until the rest had come. The few shapes of grass are now always there, 9,000 triangles for each form (`src/renderer/looks.ts`). Test: `tests/looks.test.mjs`, which failed before.
