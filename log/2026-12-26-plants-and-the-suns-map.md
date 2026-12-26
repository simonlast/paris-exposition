# Garden plants look at the sun's map less often

A bed's plants looked up the sun's shadow map 28 to 60 times for each spot they finished, as walls do. A wall is smooth
and shows the grain of a few samples; a leaf is small, turned its own way and full of veins, and hides it. Leaves of
trees have always made do with 8.

- Garden plants now take 3 looks and, where those differ, 12 more (`SUN_TAPS` and `SUN_STEP` in `beddingMaterial`).
- Finished at a triangle's corner, a plant no longer turns its samples by the block of dots the corner falls in. That
  changed as one walked, and could have flickered.

Seen: a bed of pelargoniums and roses under a leafy crown, from 0.8 and 1.6 m. The same flecks of sun lie in the same
places; dots differ by 3 and 2 of 255 on average, 2 and 1 of a hundred by more than 24, mostly at the rim of a fleck.
Not yet known: what it saves on a real card.

## The shade of the ground, where the light was traced

Where all light of a spot is stored (`fineKnown` is 1), the finish still looked up which of seven places the ground
belongs to and read three pictures of its shade, and then used none of it. It no longer does. The colour is the same by
the sums themselves, so no pictures were compared. The derivatives are taken before the condition, as a card only knows
them where all four dots of a block go the same way.
