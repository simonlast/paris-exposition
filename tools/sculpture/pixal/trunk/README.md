# The woman with the tree trunk, decorators' court

From A47966S, about 430 pixels high. Run in this order in a work folder, the results go to `o/`. `cams.npz` comes from `../court`, `avg.py` (mean of both plates) from `../garland`, `solid.py` and `look.py` from `../woman`.

1. `plinth.py`: her two blocks from their corners. The front one is 30 cm wide, and so is the trunk.
2. `../pixal.py --stage 512`, closed with `shut.py` from `../court`: pose and outline, `o/s1.npz`.
3. `fitcarved.py`: the Smithsonian's scan of Powers's Greek Slave (CC0), mirrored, without arms, pillar and base, laid on that shape with broad moves, her head turned to the marks in the plate.
4. `arms.py`: both raised arms from a measured body (Anny, Apache 2.0).
5. `join.py`: everything as distances, with shoulder muscles, a round stem and the crown over her hands. Then `calm.py` evens every seam to the calmest surface between its edges.
6. `grooves.py`: each cut in the bark as a line, read from the plate. `bark.py o/j2.npz o/k.npz` carves them through the plate's camera and carries them on round the trunk.
7. `place.py o/k.npz o/p.npz`, then `../../pack.py o/p.npz public/sculpture/court-trunk --height 2.0375 --faces 64000 --map 2048 --clean o/p.npz` and `../../tint.py o/p.npz public/sculpture/court-trunk --map 2048`.

`round.py` draws her from any side: `CX=-1.5 CZ=7.4 ASP=.45 round.py o/k.npz out.jpg .9 2.2 270 180 90 0`.

Inferred: her body's inner forms, face, feet and forearms, the crown's far side, the bark outside the sunlit strip, and what the plate's yellow blot covers.

Two fresh critics: 2, then 2.5 of 5 on the mended one. Left to do: close the gap between her legs and the trunk (the plate shows one block), a clean flank, a heavier bent near arm, fingers, the grain of the stone.
