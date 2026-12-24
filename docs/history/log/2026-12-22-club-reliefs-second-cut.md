# The club's reliefs, cut a second time

22 December 2026 · Statues and paintings · branch claude/project-thread-0x0cpd

Silvestre's three reliefs over the doors of the Club des architectes looked smeared from the path (2.5, 4 and 3.5, 0 flawless to 4 broken). The photographs are sharp, so the shapes were at fault. They still rest: a fresh critic gave the new ones 3, 4 and 3.5.

## Worked

- **Look at a panel in its own light first.** The three hang in the shade, where normals do nothing. All a visitor sees there is the map of shade. Drawn at twice the size and with the sky brighter than the ground (`--fine --ground 0.35` in `tools/sculpture/panel.py`), the reclining figure reads from the path.
- Tracing an edge by eye where the plate is stained, with the stone on one side higher (`EDGES` in `tools/club_reliefs.py`). Clean lines, no dirt.

## Did not work

- **Turning the dark lines of the picture into cuts.** Every line is there and in its place, and yet it reads as an embossed photograph: flat plateaus with slots between them. A leaf needs its own slope and has to lie over the next one.
- From the front on its sheet it looked good. Only the view from the path showed the fault.

## Next

- Build each form by itself, in the order in which they overlap: sunflower, leaves, wheat, clouds, waves. The outlines can come from the same plates. `tools/club_reliefs.py` straightens and reads them already.
- The top of the curtain behind the side doors ends in a ragged line with a pale gap in the middle.
