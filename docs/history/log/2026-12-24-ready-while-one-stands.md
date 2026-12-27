# Ready while one stands

## Worked

- **The canal in Moser's garden lost its reflection at the first step** (release 47, not 46) and got it back
  two seconds later. A pool has two pictures: a true mirror for whoever stands still, and one of all that
  stands round it for whoever walks. The second was not there yet. Since c94c1549f a part of it waited up
  to 12 pictures while many shapes were sent, also when nobody moved: 789 pictures in the test instead of
  under 150. And once the last statues and plants came, it was cleared and begun anew.
  Now whoever stands still waits for nothing, a walker near the water waits for 3 pictures at most, and
  the old picture stays until each of its sides is replaced (`around.ts`, `tests/pools.test.mjs`).
- Leaves in the picture hand the card a ball for each. The whole list was sent, up to half of it empty
  (`ballsOf` in `gl.ts`). Now only what is used goes.
- A standing visitor's page drew at full pace as long as anything was on its way: pictures and squares of the
  large shadow map asked for a new drawing each time, though nothing had come. They ask once they are
  there (`keep.ts`, `shadow.ts`, `world.ts`).
- A picture walked in Moser's garden writes to the card some 200 times (live 47, one picture counted): 4.9 of
  6.1 MB are the balls of the leaves, and 68 writes hold 48 KB for single draws. `again.ts` gathers those
  that lie within 16 KB of each other into one.

## Open

- Whether that is all of the full drawing at the esplanade from second 6 to 12. A container is too slow to
  tell. On the Mac, wrap `window.dispatchEvent` and count who asks.
- The balls of the leaves could stay on the card for good, by tree. They lie in the same place for
  everybody, and only their order changes.
