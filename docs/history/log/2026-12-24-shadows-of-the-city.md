# Shadows that were missing from the large map

The large shadow map is drawn once, when the site is built, in 64 squares. Drawn the old way on the Mac and held against ours, whole quarters of the city cast no shadow, and square 27 lacked the deck of the bridge and the quay. The live map has the same faults.

## Why

- Shapes that a view still needs keep their room on the card. Only the visitor's eye and the walking shadows told what they need, and neither is drawn any more while the map is made. So once the card was full it stayed full of what the page had opened with, and the later squares, the city's last of all, were drawn from the roughest shapes there are.
- A card that is full makes everything coarser, light by up to 32 times. A square counted as whole if it lacked nothing by that measure. And after 40 tries it was drawn as it was.

## Now

- While the map is made only the part in hand keeps its shapes (`onlyParts` in `chooser.ts`).
- A part counts only if nothing had to be coarser and no list was too short (`exact` in `joined.ts`). If it is not, it is drawn in quarters, down to a sixteenth of a side. If even that lacks shapes, the build stops.
- `check:hard` has "a map of the sun for good, with too little memory": 14 MB instead of 256, in 10 parts, same picture but for 0.24 % of the dots.

- A square also counted as ready to be drawn again while a shape it needed was still on its way for something else, and used up its tries. Now it waits.

## Did not work

- Splitting a square as soon as anything about it was not exact. A list that is still growing, or room that was short a moment ago, is no reason: the bridge's square ended in sixteenths and took minutes. Only too little room at that moment counts.

The map itself has to be made anew on the mini. Whether it then matches the old way in all 64 squares is not known yet.
