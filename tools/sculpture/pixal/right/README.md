# The figure right of the door, decorators' court

Only her right side is seen, in A47983, 310 pixels high and in shade. Run in this order in a work folder, the results go to `o/`. `cams.npz` comes from `../court`, `solid.py` and `look.py` from `../woman`, `round.py` from `../trunk`.

1. `body.py`: the Smithsonian's scan of Powers's Greek Slave (CC0), mirrored, without arms, pillar and base. Front edge and depth follow the plate row by row, the far knee and foot stand forward, the head is turned until nose, chin, brow and crown lie on their pixels.
2. `arms.py`: both arms from a measured body (Anny, Apache 2.0), the near one on its pixels.
3. `garland.py`, `join.py o/j.npz`: the bundle behind her legs, short full hair, shoulder muscles and the slab, all as distances, seams evened.
4. `relief.py o/j.npz o/k.npz`: strands of hair, and the roses of `court-garland` laid round the bundle, for which `../garland/o/flowers.npy` is needed.
5. `place.py o/k.npz o/p.npz`, then `../../pack.py o/p.npz public/sculpture/court-door-right --height 2.104 --faces 64000 --map 2048 --clean o/p.npz` and `../../tint.py o/p.npz public/sculpture/court-door-right --map 2048`.

Inferred: her face, front, far side and back, both hands, the strands of her hair, how wide the bundle is and that it holds roses. The plate shows only its lumpy outline.

Then `../court/marble/stone.py` and `../shade.py` give the stone blotches and soft shade, and `../snap.py` in `join.py` brings eyelids, ears, hair and toes of the marble back. `run.sh` has the order.

The critic's verdict stands in `docs/critique/statues/rounds.json`. Left: the neck too long and thin, legs slimmer than the plate's one heavy column, larger irregular clumps in the bundle.
