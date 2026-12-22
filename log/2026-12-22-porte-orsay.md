# The Porte d'Orsay and its painted canvas

22 December 2026 · Outer pavilions · claude/project-thread-cj5m8g

## Worked
- Boileau's gate stands across the Quai d'Orsay with Voguet's canvas, copied from two autochromes taken a moment apart. Averaging the pair and choosing the clean one at each scratch gave a much clearer picture than either.
- The stand-in roof over the Halte-relais is gone.
- The town end of the quay is laid with setts, with the tram tracks in them.

- Third pass: three trees of today's city survey stood in the roadway and hid the canvas in A45693S. They are gone (`clearedQuay` in `src/backdrop/greenery.ts`, `standing` in `tools/treeShade.py`). The rows behind the kerbs have slimmer crowns, as in the plate (`narrow` in `src/canopy.ts`).
- The setts there are worn mid grey like those before the main gate. The seam where two kinds of ground met is gone.
- Two market booths with gables to the kerb, and the tall red-framed case beside them. Both booths solved to the same size from A45693S. Inferred: depth, backs, far sides. The words and pictures on them can't be read and are left plain.
- The board fence ran through that spot. It now steps back behind the booths and the trees east of x 118.

## Did not work
- Brightening the plates before removing the grain. It left coloured speckle over the darks.

## Open
- Beside the booths: the horse cart, the raised pavement with its kerb, the tram stop signs, more trees, and what the booths sold.

## Second pass, the ground around it

- A small script turned pixels of A45693S into metres on the road. It gave the kerb, the feet of the trees and the stop posts in one go, and replaced rows of trees that had been spaced by eye.
- The stones of the road had whole-stone contrast copied from the street before the main gate, and their courses ran along the traffic. They now run across it, darker and with long streaks, by one branch in the ground shader.
- Planks need `f.standing`, or the grain of the wood lies across them.
- The crowns still hang about a metre lower than in the plate, so they cover the plates of the taller stop post from the photographer's place.
