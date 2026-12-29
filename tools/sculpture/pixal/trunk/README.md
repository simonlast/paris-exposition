# The woman with the tree trunk, decorators' court

From A47966S, about 430 pixels high. Run in this order in a work folder, the results go to `o/`. `cams.npz` comes from `../court`, `avg.py` (mean of both plates) from `../garland`, `solid.py` and `look.py` from `../woman`.

1. `plinth.py`: her two blocks from their corners. The front one is 30 cm wide, and so is the trunk.
2. `../pixal.py --stage 512`, closed with `shut.py` from `../court`: pose and outline, `o/s1.npz`.
3. `fig.py` is her own frame and the plate's camera. `body.py`: the marble on two like legs (`../even.py`, from Powers's Greek Slave, CC0), her trunk, far leg and near leg each row by row on their edges in the plate, the head on nose, chin and brow. `BODY` names the folder `tools/sculpture/body`.
4. `arms.py`: both raised arms from a measured body (Anny, Apache 2.0), shoulder and elbow on their pixels.
5. `join.py`: everything as distances. Stone goes on from the trunk to her back, since the plate shows no light between. A furrow runs where she lies against the trunk, and what would stand before her near leg is cut away through the plate's camera. Each foot is closed by itself, since two open skins together fill the gap between them. Head and arm meet in a crease. `../snap.py` brings hair, eyelids and toes of the marble back.
6. `grooves.py`: each cut in the bark as a line, read from the plate. `bark.py` carves them through the camera and carries them on round the trunk.
7. `stone.py`: blotches and soft light. `../shade.py`: how much sky each point sees. Without it she melts into the trunk, because the court shows this side in shade.
8. `run.sh` does 5 to 8 and `place.py`, then `../../pack.py o/p.npz public/sculpture/court-trunk --height 2.0378 --faces 64000 --map 2048 --clean o/p.npz`, `../../tint.py` and `../garden/lift.py court-trunk` once.

`round.py` draws her from any side: `CX=-1.5 CZ=7.4 ASP=.45 round.py o/k.npz out.jpg .9 2.2 270 180 90 0`.

Inferred: her body's inner forms, face, feet and forearms, the crown's far side, the bark outside the sunlit strip, and what the plate's yellow blot covers.

The critic's verdict stands in `docs/critique/statues/rounds.json`. Left to do: the head a little lower and clear of the arm, hair, toes, a cleaner seam along her back.
