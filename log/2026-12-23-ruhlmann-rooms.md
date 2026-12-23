# Dining room, study, bedroom and bathroom of Ruhlmann's house

23 December 2026 · South esplanade, plot 19

Four more rooms of the Hôtel du Collectionneur stand open, each built from photographs of 1925. A visitor comes to all of them from the gallery or from the passage behind the avenue's door. Into the bathroom one looks over the wall of the sunken bath, as in 1925.

## Worked

- Solving each photograph's camera together with the size of its room (within 3 to 5 pixels), then reading every piece straight off the plate. The three rooms came out within a hand of the plan printed in 1926.
- The bedroom's damask by Stéphany, taken from the wall behind the bed. The pattern stands there five times. Each repeat was laid on the second to a fraction of a pixel and the mean taken (`tools/house/bedroom.py`): the grain goes, and flowers cut out of a ground of small leaves appear. From a single repeat they were ragged blobs.
- The bathroom from four plates together. Two of them see the sunken bath, which came out to about 3 pixels. The veins of the Paonazzo marble are drawn again from the plates in flat tones, and joined where the grain had broken them up.
- The tapestry, the carpets and the picture in flat dyes read off the squared-up plates, at the size they had.
- The carpet of the bedroom falls on itself when it is turned half round, so the part behind the bed is known.

## Did not work

- Janniot's stone panel as shape alone. The window lies straight in front of it, so its depth can hardly be read; the shadows of its folds are now laid on the stone.
- The bathroom's ceiling at the height of the plate under the house's own low roof: the roof cut through it. The roof is lifted 40 cm over the first strip of the room, behind its parapet, where nobody sees it.
- A bearskin of 9,000 broad tufts looked like grass. Fine hair, denser, bending outward along the edge, reads as fur (`src/south/hide.ts`).
- Velvet painted after a finished cushion: `painted()` keeps the colour a shape already has. Give `pad()` its stuff instead.
- Door reveals drawn from the wrong side: the edge of the bedroom's opening could be seen through.
- Veins as dark on the walls as on the bath. The walls read as cracked; half the strength is right.

## Left out

- For the statue threads: the stone head on its block in the dining room, the statue before the curtain, Pompon's cock and a bird in the study, the bronze girl on the bedroom's commode.
- In the bathroom, also for the statue threads: the bronze behind the bath and the small figure on its fluted pedestal.
- Brandt's gate behind the bath. Plate 45 has it, plates 42 and 43 do not, and with it nobody could look in from the gallery.
- The vestibule stays shut. One coarse photograph shows it.

## Inferred

- Every colour that La Construction moderne of 3 January 1926 does not name.
- The sides of furniture turned away from the photographers, and the walls behind them, which go on plainly.
- The words cast on the iron plate of the dining room's hearth can't be read and are not there.
- The mirrored half of the bathroom's silver ceiling, and its east wall between curtain and window.

## Open

- The light of these rooms has not been traced yet, so they are flatter than they will be, and black where they reach into the light box of the gallery.
- Polished tables mirror an average of the surroundings and not the room.
