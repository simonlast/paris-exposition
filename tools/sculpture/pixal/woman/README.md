# The draped woman of Lambert's western garden

Four photographs (A45591S, A46194S, A46195S, A46336S), three of them from nearly one side. Run in this order in a work folder with the scans in `dl/`, the results go to `o/`.

1. `cams.py`: the four cameras, solved from the corners of the two square blocks she stands on.
2. `masks.py`, `views.py`, then `pixal.py` of the folder above: the body. Its outline covers 97 percent of hers in all three views.
3. `solid.py`: one closed skin. Which side is inside comes from the winding number field, since the raw shape has slits that every simple filling leaks through.
4. `relief.py`: the folds. The light of the photograph is fitted on the shape as nine numbers, then each point moves until it is as light or dark as in A45591S. It works on white stone in the sun. On her face, 80 pixels high and half in shade, it smeared the mouth, so it stops at the neck.
5. `headmask.py`, `headdata.py`, `headfit.py`: the shape model gave no usable face. A measured head (Anny, Apache 2.0) is laid on points read in three prints, within 3 pixels.
6. `head.py`: joins head and body, combs the hair.

Inferred: her back, the knot of hair, the exact features of the face. `look.py` shows photograph and clay through the same camera, `round.py` and `see.py` show all sides.
