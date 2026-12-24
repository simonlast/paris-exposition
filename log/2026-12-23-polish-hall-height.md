# The Polish hall at its true height, and its painted doors

23 December 2026 · Poland · branch 0ccfr3

## Worked

- **One solution for three photographs.** A45684S, A73293 and the black and white GARVEST-1925 were solved again, on the flower tiles of five walls, the pillars, the corners and the floor together, with the wall where the section's plan has it. The median error is one pixel in eleven hundred. Before, each had its own scale taken from the paintings.
- **The ceiling stands 4.86 above the floor (model units of 0.945 m), where we had 4.54.** Beams, pillars, frieze and glass dome moved up with it. The roof keeps its ridge and its coping: only the gutter behind the coping is higher.
- **The paintings were complete but hung too small**, 3 per cent too narrow and 9 too short. Nothing in them was redrawn.
- **The doors.** The frame is slim and the glazed gable sits straight on it, 28 cm lower than ours. The garden door has its own pair of glazed leaves, folded back into the room. The leaves are glass in all four rows. We had solid panels in the lower two.
- **The walls round the doors are painted.** `tools/polish_doors.py` copies them: a repeat of the two garlands in colour from A45684S, the flowers round the garden gable from GARVEST-1925, the leaf band from the wall of May.
- **Torn light and a chalky beam.** Two of the judges' faults had one cause. The shaders hold the light of a room inside a box, and everything above it counts as outdoors, with five times the sun. The box ended below the top of the walls and cut through the great beam. It now ends above the ceiling, and under a lantern it reaches the top of the beams (`throughGlass` in `src/renderer/shadow.ts`, `size` in `src/bounceGrid.json`).
- `tools/airCast.mjs` now counts the eye of a photograph from the floor under it, so it draws rooms as well.

## Inferred

- The colours of the flowers over the garden door, from the light and dark of the plate and from her flower tiles. The ochre ground is in A45684S beside the front door only.
- The wall over the front door. It repeats the band and garlands, and leaves the flowers out.
- The glass in the gable, a mesh of small panes after plate 154 of La Construction moderne.

## Open

- GARVEST-1925 shows the floor by the garden door about 20 cm lower than the hall's, and the court lower still. A45678S and A45681S do not. Nothing was changed for it.
- The same plate shows a second pair of doors at the court end, black and richly carved, one leaf seen at a slant. It is too oblique to copy, so it is left out.
- The hall's bounced light was baked for the old ceiling and dome.

## Trap

When a ceiling moves, move its room in `src/bounceGrid.json` and the beam height in `opening` of `src/renderer/bounce.ts` with it.

A picture that repeats a pattern fixes its own proportions only if they were measured. The size of a painted wall came from a layout somebody had assumed. Solve it from the room.
