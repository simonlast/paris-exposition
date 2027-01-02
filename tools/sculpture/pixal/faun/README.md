# The gilded faun of Moser's garden

By Paul Silvestre, 1925. In [A45406S](../../../../notes/A45406S.md) he is seen from behind, 180 pixels high, and too small to give a face. The same figure was later cast in bronze at half the size. Dealers' and auction photographs show those casts from all sides, and nine of them, with plate LVI of the report, gave the shape. They are link only: measured, never shown and never used as a texture.

**Look for later casts first.** A model by a sculptor who worked for a bronze founder (here Susse) was often sold in small sizes for years. Ten pictures of one object from ten sides are worth more than any amount of work on one print.

The scripts expect the photographs in `dl/`, results in `o/`.

1. `masks.py`: the figure cut out of each photograph. `grid.py` and `tile.py` lay a ruler over it.
2. `cams.py`: the same points read in every photograph by hand, all cameras solved at once. Left and right mirror each other and the base lies level: without that the whole figure leans.
3. `views.py`, then `../pixal.py --mv` with four views: the shape. Six views at the fine stage need more than 16 GB, and four lose nothing.
4. `refine.py`: the cameras are moved until the shape fills every cut-out, 97 percent here. Then step 3 again. `over.py` draws the clay beside each photograph.
5. The head on its own, from the pictures of the head only, at the coarse stage and with the glare toned down. Polished bronze mirrors the room, and the fine stage carves those reflections into the cheeks.
6. `finish.py coarse.npz out.npz head.npz`: fine hands and goat's hair, calm skin (`parts.py` says how calm for each part), a flat underside. At the end it brings the hair at his nape and the small tail to the 1925 photograph, which differs there from the casts: `back.py` lays the outline over it. The slab is drawn with the garden.
7. `detail.py finished.npz out.npz`: the finest carving, cut last. Lids, lips, the edge of the fringe, horns, fingers and thumb, the cleft between the knees and the direction of the fur are lines read in the sharpest photograph, in its pixels, and laid on the skin through its camera. This step turned a soft doll into Silvestre's face, in fifteen seconds. Only the course of the single strands is inferred. The locks on his knees are laid one by one on their roots and tips; rows of small random strokes looked like bark.
8. `clay.py shape.npz out.jpg x0 y0 x1 y1`: that photograph and our clay through the same camera, pixel for pixel. Look at this after every change: it shows in a minute what a critic says in a page.
9. `../../pack.py out.npz moser-faun --height .5717 --faces 38000 --far 7000 --map 2048`.

His back follows the photographs of 1925. The knob low on it is his tail: critics who see only the casts call it a fault, and it was once taken off for that. Check the print first. The curls beside his ears come from the casts. The space between his chest and his knees is in shade everywhere and is kept plain.
