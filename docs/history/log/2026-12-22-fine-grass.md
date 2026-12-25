# Finer grass over painted turf

Photographs: A47096S (mown lawn beside the Gant), A45691 (long grass at the Swedish basin), A46147S (gravel up to the trunks).

## Worked

- The surface below the blades is now a picture of turf, painted blade by blade by `tools/turf.py`. A blind critic had said that single blades stood over a smooth painted floor. The new critic says that the turf seen from above could pass as a photograph.
- Mown grass has 3400 blades to a tile in place of 2100, each shorter and thinner. The share kept with distance fell to match, so that from 4 m on the count stays about the same.
- Uncut grass has 2800 blades in place of 1150, shorter, with dark turf below it (`wild` in `sward`). In bright turf the gaps shone through.
- Mown lawns are about a fifth lighter. The photograph shows them lighter still against the kerb, but plates of this kind veil dark tones, so this stops short.
- Joints and cracks of kerbs and slabs broke into black and white dots up close, because a step in height within one pixel tilted the surface too far. The tilt is now limited (`src/ground/masonry.ts`).
- The earth round the trunks was a wide soft blur that stained the gravel. It is smaller and ends in crumbs (`src/treeFeet.ts`).

## Did not work

- Lightening the turf below all grass alike. Under the long grass at the Swedish basin it shone through as straw.
- Bumps for cracks drawn from screen derivatives. They break into dots, so cracks are now only painted.

Still open, from the critic: the road is too plain (no wheel marks, dirt line or stones), and lawns meet their kerb in too straight a line.

Checks: the garden view, measured together with the Place de la Concorde against release 15, costs 0.7 ms more. A close shrub at the 8 m stop of `avenue lawn` is over the flicker limit, 4.3 % now and 4.5 % before.
