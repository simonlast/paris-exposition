# A figure from a real carved body

How the Lambert garden's mother and child is made since 23 December 2026. Generated shapes and smooth body models gave tubes without knees, jaws or ribs. This starts from a body that a sculptor carved, and bends it.

The scripts keep the paths of the machine they ran on. Read them as a worked example, in this order.

| Step | Script | What it does |
|---|---|---|
| 1 | `pose.py`, `skin.py` | Fits a jointed body to the scan, poses it through the cameras of two photographs, and carries the carved skin along |
| 2 | `hair.py`, `carryhead.py`, `bust.py` | Scanned head with Guénot's hair drawn as formulas, turned to the photograph's marks, grown onto the neck |
| 3 | `legs.py`, `thighs.py`, `hands.py` | Limbs onto the photograph's outline and light, each finger posed on the child |
| 4 | `whole.py`, `reskin.py`, `skinvol.py` | Everything read into one volume of 1 mm, softened only at the joins, and one closed skin taken off it |
| 5 | `slide.py` | Slides the figure along the photograph's lines of sight, to give it its balance without changing the photograph's view |
| 6 | `fix_*.py` | Corrections with fixed faces: only points move, so two people can work on one figure and add their moves |
| 7 | `groupparts.py` | Each part beside the photograph, same camera, light learnt from the photograph, for the critic |

Then `../pack.py` for the scene and `../alone.mjs` to look at it.

## What we learnt

- **Do not mend seams.** Three versions were joined from parts and every seam showed. One volume has none.
- **Read the outline row by row.** Write down where the limb's edge is in the photograph, compare, move the points sideways in the picture and fade across the limb. It turned a tube into a leg with a knee in one step.
- **Look from the side after every correction for the photograph.** Balls and tubes stuck on to catch the light became knobs. Move the figure's own skin instead, and fade over at least twice the distance moved.
- **A hand that looks broken from the side has its wrist in the wrong place.** The highlight along the forearm shows where the bone ends.
- **An even hem makes hair a bathing cap.** Let every lock end by itself.
- **Marks picked on the finished figure are in its slid position.** Undo step 5 first.
- **Check the critic against the photograph too.** One took the lit parting for a bare forehead.

## Sources

- Body and head: Hiram Powers, model of the *Greek Slave*, Smithsonian American Art Museum 1968.155.8, open scan, CC0. Child: *Poor Cupid*, Smithsonian, CC0. Both from <https://3d.si.edu>.
- Jointed body: Anny, Apache 2.0.
- Photographs: the life-size bronze in the opera house of Marseille, 1937, and the garden in 1925. See [research/sculpture.md](../../../research/sculpture.md).

Seen: her front from the photograph's side, face, hair in front, both arms, the standing leg and foot, the child's back. Inferred: her back, the knot of hair, the child's front, which is kept plain, and how deep each limb stands.
