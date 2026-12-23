# The woman with the garland, carved on the found body

A record of the steps, not a general tool. The inputs (raw shapes, fitted body) are large and not kept here; put them in `work/`.

`carry.py` moves the old carving onto the body found by `../../body/fit_plate.py`. `build.py` then runs, on one distance field: `arm.py` (raised forearm and hand, point by point from the plate with `ray.py`), `face.py` (the shaded cheek mirrored from the sound one), `bust.py` (chest and hair roll after the plate's outline), `leg.py` (legs from the body). `roses2.py` carves the garland. `hand.py` is `../../lambert/hand.py`.
