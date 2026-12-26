# Only the gravel stones in view are drawn

23 December 2026 · Ground, French gallery

The French gallery's new surfaces cost 1.8 ms of a frame in A45557S on the M4 Pro (47.1 to 48.9), with 1.6 million more triangles. Find them before the surfaces spread.

## Worked

- Finding them: not joints or chips on far walls. The 34,000 real stones of the paths lie in a tile of 15 m that moves with the visitor, and all of them were drawn, behind the back as well: 680,000 triangles each time the scene is drawn.
- `src/ground/loose.ts` sorts the stones of a tile into 6 by 6 fields and draws only the fields in view. No stone was taken away. Down a path and along the arcade the pictures are the same to the last pixel as with every field drawn. About a third of the fields is left.
- A tile wraps round the visitor, so a field on its far line lies on two sides at once. `fieldPlaces` gives both, and `tests/looseStones.test.mjs` checks 20,000 stones against it.

## Open

- The time on the Mac mini with this change.
