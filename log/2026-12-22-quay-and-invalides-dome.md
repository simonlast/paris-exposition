# The low quay west of the bridge, and the Invalides dome

22 December 2026 · River and city

Judges of A45418 named the tan, swollen quay wall and the stiff tent. In A45486 and A45492 they named a pale Invalides with too tall a drum.

## Worked

- The bank west of the bridge now has its long low quay with a street wall, two tram tracks and trees. The water's edge follows one line at z + 0.1x = -53.7, which A45418 and the surveyed landing share.
- Moving the houseboat 1.9 m out put its bow and stern on the plate within about ten pixels of 960.
- The tent hangs hollow and folds along its hem. The trestle rail, clipped trees and mooring lines come from A45418.
- The dome's parts were compared by their ratios, so an error in the camera cannot shift the answer. Two plates gave the same attic, shell and lantern within half a metre.

## Did not work

- After the bank moved, walls stood dark brown until `tools/bounce.mjs` and `tools/bounce.py` ran again: the old volume held the inside of the former bank. Rebake the bounce with the shelter whenever solid ground moves.

- `npm run test:geometry` had not run since the southern stairs. It found trees on the south-west quay up to 20 cm off the ground and a shadow plane where the north-east wall no longer stands. Both are fixed; three probes moved with the ground they test. Run it for every change to the quays.

## Open

- The match score of A45418 fell from 58 to 57 with the new light, though the walls now read white as on the plate.
- The end doors of La Tamise are inferred from the one that A45418 shows in part.
