# Slender trees and chestnut leaves

A45403, A48013, A45563S and A45538, plate and render at the same crop.

## Worked

- A tree with `width: 0.4` also had its leaves and its trunk drawn in to 0.4. The leaves hung like those of a willow, and the trunks before Monaco were half as thick as in A45403. `src/treeCrown.ts` and `src/treeMaterial.ts` now undo the proportions of the tree for each leaf and across each limb.
- The leaves of the horse chestnut touched each other and read as maple. The leaflets are slimmer, broadest near the end, of unequal length, and each hangs at its own angle.
- `tools/plants/fitBoughs.mjs` turns, lowers and widens trees until their leaves fall where a plate has them, from a small map of where leaves are wanted. Used for A45403 and for the open sky above Limoges in A45563S.
- The same search can keep the sun free for a wall or a court. Shade on the front of Limoges fell from 87 % to about 28 %, on the ring of Alpes-Maritimes from 79 % to about 34 %.
- Two trees in the garden of Alpes-Maritimes came from an estimated row, although plan VI draws every tree there. One of them hung before the painted niche of A46198.
- `critique/clear.json` names the parts of a photograph without a leaf in front. `npm run test:geometry` fails when a crown covers one.
- The row behind Limoges is set by the tops of its crowns against the sky, about 12 m.

- Leaves of one shoot face outward and overlap like tiles, so whole boughs catch the light together (`tools/plants/grow.mjs`). The fans also spread instead of hanging straight down: a judge had called them rags (A45403).
- The urn of Alpes-Maritimes: a dome of geraniums to the rim and ivy geraniums that hang from it, some slipped lower. Roses alone on the pillars. Ivy at their feet hid the red.
- `baySprig` for a bay on a stem (A45563S): long leaves in whorls. Cut smooth like box it was a black ball.

- Two photographs that see the same trees, fitted one after the other. Sweden's chestnuts are dark heads on bare trunks from across the basin (A45526) and a corner of leaves from beside them (A45691). The second fit starts from the first, and the sight check catches what one spoils for the other.
- A tree on the low quay hid the house of plot 54 in A73764X. The photograph from straight above has bare ground there, so it is gone.
- `fitBoughs.mjs` also takes a goal that asks for nothing but a clear view.

## Did not work

- A leaflet with one broad corner and a point. The point bends down out of sight, the end looks cut off square, and near leaves read as paper fans (A48013). Three triangles with a rounded end put it right, up to 12 m. Four doubled the cost for nothing more to see.
- `npm run test:geometry` while sources were being edited: it reloaded them and found no trees. It now ignores edits, and the sight check fails on an empty list.
- Trees drawn in to 0.36 of their width to clear a view. Their twigs close up into tassels. From 0.6 upwards a taller tree clears the same view and keeps its spread, and its trunk is thicker (A45403).

- Growing only the two open chestnuts again after a change to the shoots. The clipped rows of the esplanade use them too. `node tools/plants/grow.mjs` grows all ten forms in 20 seconds.

## Open

- The chestnuts behind the ring in A45538 hang in broad fans with a grey sheen of sky. Ours are smaller in leaf and greener.
