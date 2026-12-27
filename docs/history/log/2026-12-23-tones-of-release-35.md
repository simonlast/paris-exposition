# The tones of release 35 beside 56 plates

23 December 2026

`tools/tones` drew 56 of the 110 sunny colour plates with the kind, distance, paint and slope of every pixel, and `compare.py` took the plates' own faults out. Numbers: [35.json](../../critique/tones/35.json).

- Pale walls and stone, 16 % of what was measured, are right in shade, middle and sunlight. The exposure and the light as a whole need no turning.
- Largest causes: dark paint, wood, metal, glass and trunks are two to three times too dark. Greens are about twice as strong as they should be, lawns 14 too light and far too yellow. Crowns show no sky between the leaves. Hedges and beds are 8 too dark.
- A few places stand in shade where the plate has sun: A45553, A45678S, A45549S, A48013.
- The contrast that the tool lists as shared by all plates is not a finding: outlines miss by some pixels, and mixed neighbours look like low contrast.
- The other 54 views wait for the next run: twelve machines manage four to five views each in 80 minutes. The next run takes twenty machines.

Corrected with it: the sky of photographs under a closed haze is a quarter darker (`closed` in `src/world.ts`), and thin haze is neutral instead of blue (`thin` in `src/renderer/sky.ts`). Half of the difference in blue is left, because old plates turn yellow.

## Worked

Taking the median of 56 plates, so that one plate's fading or outline does not count as a finding.

## Did not work

Twelve machines with 80 minutes each for 110 views.
