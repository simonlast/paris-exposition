# The draped woman of Lambert's western garden

Four photographs (A45591S, A46194S, A46195S, A46336S), three of them from nearly one side. Run in this order in a work folder with the scans in `dl/`, the results go to `o/`.

1. `cams.py`: the four cameras, solved from the corners of the two square blocks she stands on.
2. `masks.py`, `views.py`, then `pixal.py` of the folder above: the body. Its outline covers 97 percent of hers in all three views.
3. `solid.py`: one closed skin. Which side is inside comes from the winding number field, since the raw shape has slits that every simple filling leaks through.
4. `relief.py`: the folds. The light of the photograph is fitted on the shape as nine numbers, then each point moves until it is as light or dark as in A45591S. It works on white stone in the sun. On her face, 80 pixels high and half in shade, it smeared the mouth, so it stops at the neck.
5. `headmask.py`, `headdata.py`, `headfit.py`: the shape model gave no usable face. A measured head (Anny, Apache 2.0) is laid on points read in three prints, within 3 pixels.
6. `head.py`: joins head and body, combs the hair back from the hairline read in A45591S.
7. `footdata.py`, `foot.py`: a bare foot (Anny) on the place, length and slope read in A45591S, the hem and the train closed to the ground.
8. `hand.py`: a closed hand from `../../body/hand.py`, wrist and knuckles on their pixels. It also drops the hollow of the mouth, which darkened her lips.
9. `arm.py`: the arm behind her back, which the shape model ended in a stump, gets a forearm and an open hand (Anny) at rest on the small of her back, and the left wrist runs into its forearm without a step.
10. `back.py`: the skin carried across the flat panel and shelf the shape model left on her back (`back.txt` its outline, `spine.txt` the furrow, both in metres seen from 222 degrees).
11. `chest.py`: the outline of her chest on the edge read in A45591S.
12. `cloth.py c2.npz d3.npz .15 90 520000`, then with `ACROSS=.02` `cloth.py d3.npz d6.npz .3 120 300000`: takes the lumps out of the dress and keeps the folds (`../folds.py`, for any cloth). The first run averages neighbours that face the same way, the second mostly along each fold. A coarser copy tears the edges. `sides.py` shows it in a low side light.
13. The finer folds, read once more on the calm cloth: `STEPS=260 SKIP="1776,840,1840,1012 1680,1196,1745,1220 1680,835,1840,853" relief.py d6.npz e3.npz A45591S 1685 845 1835 1215 3 2.5 .1`. Stiff (2.5), since a softer reading follows the grain of the plate and ripples in any other light. Arm, hand and toes are left out. Then `ACROSS=.02 cloth.py e3.npz f1.npz .2 60 400000`, and `step.py f1.npz f2.npz` for the straight step under her fist.
14. `../../pack.py out.npz lambert-woman --height 2.1147 --faces 48000 --far 9000 --map 2048 --clean out.npz`. Without `--clean` the shape is taken as z up and she comes out lying down.

Inferred: her back, the right forearm and hand (every photograph shows the arm go behind her, none where it ends), the knot of hair, the exact features of the face, the toes, how the fingers close. `look.py` shows photograph and clay through the same camera, `round.py` and `see.py` show all sides.
