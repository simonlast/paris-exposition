# Trace bounced light only around what changed

22 December 2026 · Publishing and light

## Worked
- Four trees taken away or moved beside L'Esprit Nouveau: 3.7 minutes instead of 15, with the scene export of 2 minutes before either. Half of that is the room of L'Esprit Nouveau, whose probes send ten times as many rays.
- Checked against a full bake of the same scene: of 1.5 million open probes, 17 are off by more than 2% and one by more than 5%. Not baking again would have left 32,200 off by more than 2%. Every probe sends the same rays each time, so there is no edge where new meets old.
- The export is the same from run to run, so a checksum for each 4 m block shows what moved.
- Handing the triangles to Embree took 2.5 minutes, because embreex copies them one by one. Letting Embree read the file in place takes 12 seconds and gives the same rays (`tools/embreeMesh.py`).

## Did not work
- Following every change of a single step out of 255. One ray that meets the new tree from 100 m away moves its probe by two steps, so the search wandered across the site and found nothing anyone could see.
- The first version left out `settle()`, which lifts the faint light of rooms before it is stored. The Polish hall and L'Esprit Nouveau came out 87% and 93% too dark in one bake for release 17, found before it was published. The comparison with a full bake looked at the probes before rounding, so it could not see this. `tools/roomLight.mjs` now checks the stored volume.

## Open
- Small errors could add up over many short bakes. Run `python3 tools/bounce.py 160 --full` now and then, when nothing waits for it.
