# The woman with the garland, decorators' court

From A47966S and its twin A47965S, about 420 pixels high. Run in this order in a work folder with the photographs in `dl/`, the results go to `o/`. `cams.npz` comes from `../court`, `solid.py`, `look.py` and `round.py` from `../woman`, `shut.py` from `../court`. `BODY` names the folder `tools/sculpture/body`.

1. `avg.py`, `trace.py`, `plinth.py`: the mean of both plates, her outline by hand, the plinth from its corners.
2. `../pixal.py --stage 512`, then `shut.py`: the coarse shape, closed. The fine stage only added facets.
3. `headfit.py`: a measured head (Anny, Apache 2.0) on eyes, nose, mouth and chin. `parts.py`, `armdata.py`: left hand, feet and right arm from the same model.
4. `slaveview.py`, `carved.py`, `handcarved.py -26 0 -12 -1.747 .885 10.933`: face and right hand from the Smithsonian's scan of Powers's Greek Slave (CC0), as `dl/slave.npz`.
5. `join.py o/j.npz`: everything joined as distances. Calm body with its planes brought back, broad left leg, round breasts, short hair.
6. `bulk.py`, `strip.py`, `flowers.py`: the garland rolled out flat, its roses and leaves as single stamps. `relief.py o/j.npz o/k.npz` wraps them round again and gives every point its paleness.
7. `place.py o/k.npz o/p.npz`, then `../../pack.py o/p.npz public/sculpture/court-garland --height 1.8303 --faces 64000 --map 2048 --clean o/p.npz` and `../../tint.py o/p.npz public/sculpture/court-garland --map 2048`.

Inferred: features of the face, fringe and strands, right hand, back, the garland's far sides (the seen strip, mirrored).

Two fresh critics: 3, then 2.5 of 5. Left to do: head bowed deeper, a clear bent left hand, a fuller garland.
