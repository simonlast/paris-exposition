# The three on the garden plinths, decorators' court

Seen in A47983 about 230 pixels high, the left one also in A47966S from the front. In A47966S the right one hides the middle one, whose hair and elbow look out behind her. Each has its folder (`middle`, `right`, `left`). `solid.py` and `look.py` come from `../woman`, `cams.npz` from `../court`, moved to the figure's plinth. Results go to `o/`.

1. `../views.py` of `../court` with a traced outline, then `../pixal.py --stage 512`: pose and depth. From one photograph the shape leans along the line of sight, `stand.py` slides every point on its ray until the back stands upright.
2. `relief.py`: how deep the first and last surface lies along every ray. This is the cloth. The computed shape is an open shell, so don't try to close it.
3. `slave_cut.py`, `body.py`: the Smithsonian's scan of Powers's Greek Slave (CC0) without arms, pillar and base, its heights, both edges and head laid on the photograph. The middle one is the marble mirrored. The foot that trails is a mirrored copy of the good one.
4. `arms.py`: arms from a measured body (Anny, Apache 2.0), folded to the shoulders.
5. `join.py`: body, arms, hair, cloth and slab as distances. Where the photograph shows skin (`Q`) the cloth goes 2 cm behind the body, elsewhere it keeps its computed depth and lies over the hands. Behind her it falls from whatever stands out furthest.
6. `cut.py`: strands of hair, gathers round the hands. `place.py`: origin at the middle of her slab.
7. `stone.py`: blotches, chips on the slab and one soft light in the paleness. `close` in `join.py` fills narrow clefts between legs, feet and folded arms. Both took the critics from 3 to 2 and 2.5.
8. `../../pack.py` with `--clean`, `../../tint.py`, then `lift.py` once.

`clay.py` draws a shape from any side, `over.py` lays it on the photograph.

A gap between body and cloth deeper than 4 cm turns into a black outline in the scene.

Inferred: faces, hands, strands and folds, everything from behind.

Critics, 29 December: left 2, middle 2, right 2.5 of 5, each clearly better than an empty plinth. Left to mend: the right one's near arm and the holes beside her neck, feet, hands, bright specks on edges in grazing sun, the middle one's hair fuller.
