# Dining room, study and bedroom of Ruhlmann's house

23 December 2026 · South esplanade, plot 19

Three more rooms of the Hôtel du Collectionneur stand open, each built from photographs of 1925. A visitor comes to all of them from the gallery or from the passage behind the avenue's door.

## Worked

- Solving each photograph's camera together with the size of its room (within 3 to 5 pixels), then reading every piece straight off the plate. The three rooms came out within a hand of the plan printed in 1926.
- The bedroom's damask by Stéphany, taken from the wall behind the bed. The pattern stands there five times. Each repeat was laid on the second to a fraction of a pixel and the mean taken (`tools/house/bedroom.py`): the grain goes, and flowers cut out of a ground of small leaves appear. From a single repeat they were ragged blobs.
- The tapestry, the carpets and the picture in flat dyes read off the squared-up plates, at the size they had.
- The carpet of the bedroom falls on itself when it is turned half round, so the part behind the bed is known.

## Did not work

- Janniot's stone panel as shape alone. The window lies straight in front of it, so its depth can hardly be read; the shadows of its folds are now laid on the stone.
- Velvet painted after a finished cushion: `painted()` keeps the colour a shape already has. Give `pad()` its stuff instead.
- Door reveals drawn from the wrong side: the edge of the bedroom's opening could be seen through.

## Left out

- For the statue threads: the stone head on its block in the dining room, the statue before the curtain, Pompon's cock and a bird in the study, the bronze girl on the bedroom's commode.
- The vestibule stays shut. One coarse photograph shows it.

## Inferred

- Every colour that La Construction moderne of 3 January 1926 does not name.
- The sides of furniture turned away from the photographers, and the walls behind them, which go on plainly.
- The words cast on the iron plate of the dining room's hearth can't be read and are not there.

## Open

- The light of these rooms has not been traced yet, so they are darker and flatter than they will be.
- Polished tables mirror an average of the surroundings and not the room.
