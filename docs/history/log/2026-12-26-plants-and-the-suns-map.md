# Garden plants look at the sun's map less often

26 December 2026 · Planting, renderer · `beddingMaterial` in `src/plants/bedding.ts`, `sunShadow` in `src/renderer/shadow.ts`

A bed's plants looked up the sun's shadow map 28 to 60 times for each spot they finished, as walls do. A wall is smooth
and shows the grain of a few samples; a leaf is small, turned its own way and full of veins, and hides it. Leaves of
trees have always made do with 8.

- Garden plants now take 3 looks and, where those differ, 12 more (`SUN_TAPS` and `SUN_STEP` in `beddingMaterial`).
- Finished at a triangle's corner, a plant no longer turns its samples by the block of dots the corner falls in. That
  changed as one walked, and could have flickered.

Seen: a bed of roses and pelargoniums on a lawn, from 1.1 and 1.6 m, in full sun and under a leafy crown. The mean
brightness is the same to 0.04 %. In the sun no dot differs by more than 24 of 255, under the crown 7 in 10,000.

Measured before it was built (Mac mini, `tools/proof/parts.mjs --sun`): at Moser's garden the looks of plants, hedges
and lawns cost 1.9 ms of the 20.4 of the main picture. Stopping the wide disc at 16 looks won 0.75 there, unseen. The
same on all else won 1.15 but gave the soft shadow of a cypress on the slabs a jagged border, so walls and slabs keep
all 48.
