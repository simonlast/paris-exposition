# The square before the Invalides, and the quay that ran on past Austria

22 December 2026 · Views out of the fair

## Worked
- The square between the esplanade and the moat had no kerbs and an even sheet of road. Its kerbs, the four refuges and the lamps along the moat now follow the vertical photograph A-145_0002 (`BEFORE_MOAT` and `REFUGES` in `tools/parisCity.py`, rerun with `--streets`). The posts and their shadows show from the air, in pairs either side of the gate, about 19 m apart.
- North bank, x 108 to 144: a pit with a brown roof gaped beside the walk. The photograph shows what stood there: the low platform runs on for 36 m past the Austrian terrace, with the tram a step higher behind it. `farBank` in `src/model.ts` now begins at 108.3, and `farBank.quay` is the end of the platform.
- The far woods are half as light and less green (`src/backdrop/greenery.ts`). In A47957S they stand at 0.35 of the sky, ours stood at 0.54.

## Did not work
- `float square` in the street shader. The name was taken, the shader failed and the whole ground turned white. The tests do not notice: look at a render after every change to a shader.
- The strong wheel bands and patches of the rue Fabert on the square. From above they looked like camouflage. The photograph shows one broad darker band.
- Editing `src` while a render is running restarts the page and the pictures never come.
- Estimated trees share one random sequence in `src/landscape.ts`. Two trees that made way for the tram moved five others by 2 m, as far off as the station. The samples are now drawn all the same.
- The place at the north end of the Pont des Invalides was built here a second time and thrown away. The signs thread had just handed over the same place, with its rails and better lamps (a0b02af9). Read the list of views and fetch again before starting on a view.
- Editing `src` or writing a baked file while the geometry test runs loads modules twice, and it finds 0 trees.

## Inferred, for want of a photograph
- The pattern of the lamps, taken from the rue de Constantine, and the short blocks of the road.
- Gravel on the open part of the platform. From the air it is pale and even.

## Open
- The sky light must be made again for the low quay from x 108 to 144. The walking map (`src/quayWalk.json`) is done.
- Frame time was not measured. The batch adds one region to the street shader.
