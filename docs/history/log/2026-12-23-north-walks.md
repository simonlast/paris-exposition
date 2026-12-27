# The walks of the north square are sand, and lawns have worn edges

23 December 2026 · Ground · north square, footways of the avenue, brick shops, all lawns

## Worked

- Forty-seven views at eye level, ranked by how bare the ground looked. The roads held up. The walks north of the river were one smooth cream sheet with drawn cracks, up to 19 m from the kerb.
- A46151S shows packed sand there, with short dark scuffs before the Japanese house. A46147S and A45534 show fine gravel under the trees and before the doors. They now use `dusty` with fewer loose stones than a road.
- Paving stays as a strip of about 4 m behind the kerb, as in A45525 and A46138S. Grit lies over it in uneven patches.
- Sand and paving need nearly the same brightness. With the tone of the southern walks the sand was too brown, and the edge between the two looked like a stain.
- Every lawn was cut with a ruler. `trodden` in `src/gardens.ts` takes up to 8 cm off straight sides and rounds the corners (A45582, A45551). Rectangles from `lawn` get the same line in the turf shader. Loose blades along the rim do the rest.
- The walk before the brick shops was a painted slab. Gravel lies on it now, up to a stone edge at the steps.
- The tiled court before La Maîtrise ([log](2026-12-22-clichy-court-tiles.md)) had joints of 2 to 4 mm that faded a few metres off. They are 5 to 9 mm now, with less dust over them, and both directions show to the walls, as in A45499S, A45568S and A45572S. The tiles stopped at z 206, short of the kerb. They go on to z 209.6.
- Courts and the garden behind the houses of the rue Fabert were paved as streets, because the survey takes any gap between fronts for a road. The air photograph shows them about as pale as the street in the sun. They are gravel now (`inner` in `src/backdrop/city.ts`).
- Dust and grit lie in patches on the footways of the bridge, which were one even sheet.
- A dark hair ran across the roadway at both ends of the bridge. Its crown ended as a step of 1 to 4 cm above the ground of the banks. It now runs out over the last 1.75 m (`groundLevel` in `src/ground.ts`).

## Did not work

- Pushing the end of the bridge's road under the bank by 12 cm. The step stayed, and so did the hair.
- Loose stones before the stair at La Maîtrise. The older code never drew them, because the court ended too early. Drawn, they looked like spilt chalk. A45499S shows tiles there.
- Measuring frame time with three scenes open. A container with 16 GB runs out of memory.

## Inferred

- The width of the paved strip where no photograph shows the kerb.
- Gravel on the walk before the brick shops. No photograph looks down on it. A45551 shows gravel at its foot.
- Worn edges on lawns that no photograph shows close up.
- That the courts behind the rue Fabert were gravel. The air photograph gives the tone, not the material.
- Where the grit lies on the footways of the bridge. A45530 shows them pale and uneven from a distance.
