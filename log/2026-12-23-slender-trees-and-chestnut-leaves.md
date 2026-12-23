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

## Did not work

- Two more triangles for the blunt end of each leaflet. They doubled the cost of a tree near by. One broad corner further out says the same.

- Trees drawn in to 0.36 of their width to clear a view. Their twigs close up into tassels. From 0.6 upwards a taller tree clears the same view and keeps its spread, and its trunk is thicker (A45403).

## Open

- The chestnuts behind the ring in A45538 hang in broad fans. Ours are smaller in leaf.
