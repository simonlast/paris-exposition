# The woman with the garland, decorators' court

From A47966S and its twin A47965S, about 420 pixels high. Run in this order in a work folder with the photographs in `dl/`, the results go to `o/`. `cams.npz` comes from `../court`, `solid.py`, `look.py` and `round.py` from `../woman`, `shut.py` from `../court`. `BODY` names the folder `tools/sculpture/body`.

1. `avg.py`, `trace.py`, `plinth.py`: the mean of both plates, her outline by hand, the plinth from its corners.
2. `../pixal.py --stage 512`, then `shut.py`: the coarse shape, closed. The fine stage only added facets.
3. `handcarved.py -26 0 -12 -1.747 .885 10.933`: her hidden right hand, from the Smithsonian's scan of Powers's Greek Slave (CC0). `armdata.py`: her hidden right arm, from Anny.
4. `fig.py` is her own frame and the plate's camera. `body.py`: the same marble made to stand on two like legs (`../even.py`), turned 57 degrees from us as she stands. Trunk, near leg and far leg go on their own outlines, row by row, the bowed head on nose, chin, brow and crown.
5. `arms.py`: the raised arm with closed fingers, from Anny (Apache 2.0). Its joints turn in the model's own axes, z up.
6. `bulk.py`, `strip.py`, `flowers.py`: the garland rolled out flat, its roses and leaves as single stamps.
7. `join.py`: body, arms, short hair and the garland's mass as distances. The mass is the computed shape with room cut for her. It still held her old forearm, so its front there is taken from lower down.
8. `relief.py` wraps the flowers round, `hair.py` cuts the strands, `stone.py` gives blotches and soft light from the front above.
9. `place.py`, `../../pack.py` with `--clean`, `../../tint.py`, then `../garden/lift.py court-garland` once.

Inferred: features of the face, fringe and strands, right hand, back, the garland's far sides (the seen strip, mirrored).

In the court her front lies in shade, so soft light belongs in the tone map, or the face goes blank.
