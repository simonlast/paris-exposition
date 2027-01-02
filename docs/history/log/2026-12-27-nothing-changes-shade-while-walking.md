# Shadows and flower pots no longer jump while one walks

27 December 2026 · Make walking light look photorealistic

Simon, 05:16 UTC, on the river walk before the bakery: "there's some bad jittering on the plant pots where they change shade a lot ... we need to eliminate this sort of bug and get our rendering extremely smooth and lifelike". And at 00:56 UTC, on the bridge: "saw shadows on the bridge disappear and reappear quickly".

## The bridge's shadow

It never went away. All shadows stood one tile of the shadow map aside for about three pictures.

- Draws are repeated with the numbers they had (`src/marquetry/again.ts`). A number that never changed before was only noticed when one of its draws had its turn, up to 64 pictures later.
- When somebody sets off, the crisp map moves on by a tile for the first time. Its matrix had moved before, so all draws got the new one at once. Its offset (`shadowShift`) had not, so they kept the old one.
- Now a number that a quarter of all draws have with the same value is watched in two draws from the start. If both change alike, all draws have it in the same picture. The test that said "nobody could know" now asks for no wrong picture.

Two earlier guesses were wrong: a list too short after a rest (392727bba, 6294e0169). Proof's forced test showed it with either, and its log that nothing was drawn into the map anew at that moment.

## The flower pots

- `material.roughness` holds more than the finish: three.js adds how fast the face turns on the screen, another amount for each triangle and each place of the eye. The soft light asked "rougher than .55?" to choose between the traced light and the older probes. A clay pot lies at .52, so its triangles flashed from one to the other. Outside the probes' area the older light is twice as bright.
- The traced light now always stays where it is known. Only what a smooth thing mirrors still comes from the probes, and that fades in between .4 and .55.

## The check

`tools/jumps.mjs` walks a way in steps of 5 cm, `tools/jumps.py` follows some fifty thousand points through the pictures and lists what jumps. See `docs/critique/restless.md`.
