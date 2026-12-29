# The woman left of the door of class 7

The body and head that stand now are newer, see [marble](marble/README.md). They use this one's bundle, vine and arms.

Two photographs, A47983 from her right side (430 pixels high) and A47966S from the front (275 pixels, averaged with its twin A47965S). Run in this order in a work folder with the scans in `dl/`, the results go to `o/`. `solid.py`, `look.py` and `round.py` come from `../woman`.

1. `cams.py`: both cameras from the corners of base and plinth and eight points of the body, within 2 pixels. It also gives the true size of the plinth.
2. `trace.py`: outlines. The sunlit side is as pale as the wall, so its edge is read by hand in the sum of both front plates.
3. `views.py`, `../pixal.py --mv`: the shape, first with `--stage 512`, then finer from its `-lr.npz`. The coarse one has the better body, the fine one the better feet, vine and planes.
4. `shut.py`: one closed skin from all pieces of the shell. What the air outside can't reach is stone. `solid.py` keeps only the largest piece and lost the vine.
5. `headdata.py`, `headfit.py`: a measured head (Anny, Apache 2.0) on eyes, nose, mouth and chin of both photographs. A head computed alone from enlarged crops was useless.
6. `armdata.py`, `handdata.py`: her left arm, which the shape left out, and the hand on the bundle.
7. `join.py`: everything joined as distances. Straight base and block, short hair, firm planes on the limbs.
8. `leaves.py`: the vine from the light and dark of A47983, clusters first and leaves on them, and a paleness for every point.
9. `../../pack.py o/k.npz court-door-woman --height 2.1 --faces 48000 --map 2048 --clean o/k.npz`, then `../../tint.py o/k.npz public/sculpture/court-door-woman`.

Inferred: her back, the left arm and hand, the fingers, the strands of hair, the features of the face.
