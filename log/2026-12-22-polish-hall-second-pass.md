# The Polish hall gets blacker oak, a stronger floor and the right small parts

22 December 2026 · Polish hall · no pull request

A fresh critic gave the first oak version a gap of 2.5: too grey, a weak floor and several wrong shapes. This pass works through that list from A73293 and A45684S.

## Worked

- **Changed:** near-black oak, more contrast in the parquet, a shine on the worn seats. Bench feet cut in at both ends. Open carved rings around the pillars in place of dark beads. A square block where the beams meet over each pillar. A lamp in each bay. Two oak tables where we had benches. The two photo views are exposed half a stop brighter.
- **Moved:** the pillars and their beams, 0.26 m inwards. The paintings already lined up, so the pillars alone were wrong. Both photographs fit a ring of 3.7 m within 0.16 m, and the pillars now hide the same part of each painting.
- **Photo light:** a strong sky mirrored in black oak made the two photo views grey. They now get less mirrored sky and more light off the floor.
- **Inferred:** the length, depth and far end of the tables, and the lamp bowls away from the two photographed bays.
- **Found on the way:** white dashes on dark walls, level with the horizon. City streets outside used a slope-scaled depth offset and came to the front when seen edge-on. `src/renderer/settle.ts` replaces it for streets, road borders, wall signs and the pool. Some dashes remain in the software renderer. They are probably its own rounding.

## Not done

- The floor stays where it is. The photographs suggest it was about 0.17 m higher against the paintings.
- The lantern entry in `src/bounceGrid.json` still has the old opening, 0.24 m wider. Correct it with the next light bake.
