# Grass that holds up when you stand on it, and the roses at the lily pool

23 December 2026 · Flowers and beds

Photographs: A47096S (Lambert's western lawn in sun, close by), A45499S, A45572S, A45492 (lily pool).

## Worked

- Measured on A47096S, sunlit grass returns as much red as green and is about 0.7 as bright as the slabs beside it. Ours was 0.2 and blue-green. Plates of this kind veil dark tones, so we go to about 0.35.
- The turf below the blades was three times darker than the blades, so every blade showed as a pale thread on a dark carpet. Ground and blades are now nearly the same tone. That did more than any change to the blades.
- Each painted blade has a colour of its own, from the random value already in `turf.webp`: blue-green to yellow, some straw, and brown cuttings only in the gaps. No new texture.
- Three kinds of green among the standing blades, which are a sixth narrower. The number of triangles is the same.
- Burnt and fresh patches, 1.5 to 5 m wide, are far apart enough in colour to be seen (`grassTone`).
- Against the sun, light comes through the blades.
- The soft dark bands across the lawn were not shadows. `uneven` in `src/gardens.ts` set the height of the tiles by two sine waves, whose crests ran across the lawn. It now uses noise.
- The five rose clumps at the front of the lily pool went down with the garden when its floor was sunk. They are taller and full now, with their tips as far above the wall as in A45492.

## Did not work

- Brown thatch below the blades, strong enough to see from standing height. The lawn read as dead.
- A fresher green. It read as a golf course beside the plate.
- The same light turf under the long grass at the Swedish basin (A45691). It shone through bright green, so it has a deeper shade of its own (`deep` in `src/gardens.ts`).
- Rose clumps half as tall again. They hid the pool.

## Open

- No clover and no mowing stripes: no plate shows either.
- L'Esprit Nouveau's lawn is nearly black below the trees. That is the light, not the grass.
