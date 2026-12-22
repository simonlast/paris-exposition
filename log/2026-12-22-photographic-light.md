# Light checked against a path tracer, and an eye that adjusts

22 December 2026 · Light · whole site

## Worked
- Traced 16 views with exact light and compared them with the live scene. Outside the old volume, Poland was 1.8 stops too bright and Monaco 1.0. With the volume carried along the right bank both are within about 0.15.
- Gave the bake the real colour of leaves. 22 million triangles had counted as white paper.
- A finer volume for the Polish hall and its hallways. Daylight now falls off from the lantern and doors. Median error fell from 0.4 stops to 0.05.
- The same for L'Esprit Nouveau's living room and hanging garden. Its white walls had green stains, from rounding of very faint light.
- Exposure adjusts to what the visitor looks at. Two test walks showed no pumping.
- Shadow samples shared by blocks of two by two pixels removed the comb of dots under trees.
- A less orange walking sun. White plaster is white again, on the Belgian front too.
- A46172S has the morning sun its shadows show. The canopy of the Cour des Métiers has the pale cream paint of A46166S again, because its orange came from the light.
- About 0.1 ms more per frame by the estimate, and 3 MB more to download.

## Did not work
- Strong dodging and burning (0.38 stops per stop) looked flat. It is now 0.09 and 0.12.
- Letting photographs expose themselves made them all grey. They keep a fixed exposure.
- Opening the eye 6.5 times made the Polish hall look like a lit screen. It stops at 4.6.
- Leaving crisp shadow edges out of the two by two sharing, to smooth the small steps on the Belgian cornice (A47136S). The steps shrank, but rows of dashes appeared down the pilasters. Taken out again. The steps come from the shadow map, about 5 cm a texel in photographs.

## Open
See [Light and exposure](../docs/light.md#open).
