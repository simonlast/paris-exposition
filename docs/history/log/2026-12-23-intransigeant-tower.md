# The tower of L'Intransigeant

23 December 2026 · Main entrance · claude/project-thread-j5qsq0

A whole pavilion that was missing beside the entrance, found while reading the prints of the gate's ironwork. New comparison A46208.

## Worked

- Solving the camera of a sharp print first, with the plan for the width, then building, then solving a second photograph on the finished shape. The second one is an honest test: 16 corners of the body fit to 2 pixels, and it showed that the door was 0.2 m too low.
- Averaging the repeats of a pattern (`tools/intransigeant/lat.py`). The wall is one sheet of newspaper over and over, so twelve worn copies give one clean one.
- Tracing raised edges as strokes with a height instead of turning brightness into depth. They stay crisp in raking light.
- Looking for the same pattern on another print. The whole view showed only crumbs between the newspapers. The print of the door stands closer to one corner: laid flat (`strip.py`) it shows a man running with a sheet and a man reading, and the wall carries the same two. A blind judge failed the crumbs (4 of 5) and passed the traced figures (1 and 1.5 of 4).
- Giving letters, reeds and beads to real shapes, and only the free carving to a cast.
- Asking the things round a building where it stood. On the plan's spot the solved camera stood inside a kiosk, the kerb was 2.5 m wrong, the tree 5 m and the palace a fifth too small. One shift of 5 m mended all four. The plans are good to a metre for the palaces and kerbs, but not always for a small pavilion drawn in later.

## Did not work

- Reading corners from an enlarged picture by eye alone. Draw the solved shape over the photograph before trusting a misfit.
- `wide` of a carving had been lost in a merge, so the reliefs over the last gateways of the main gate were narrower than their fields. It works again in `src/sculpture.ts`.

- **The men over the door**, telegraph men with a sheet between them, 0.7 m high. Seven rounds with fresh judges: forms found by a watershed (4), cleaned (2.5), every outline traced by hand (2.5), broad round bodies with the light of the print as slope (1.5 once, 2.5 the next time), the whole panel with insulators and wires traced (2.5), flat faces with a cut round them (2.5). Outlines, poses and sizes are right, and no joint is wrong. But part by part beside the photograph the bodies stay padded strips, and small heads and hands are lumps. The panel is only 570 pixels wide on the print. It is shown all the same: a fresh judge saw the door from the ground with the men and with a plain field, in two views and without knowing which was ours, and clearly chose the men in both (carved reliefs ship when they clearly beat what they replace, Simon, 23 December 2026). Mend first: the torso of the man in the middle is a slab, the legs end without the ledge of the photograph, heads are blank. Start again from `tools/intransigeant/outlines.py` with a sharper picture, or model the bodies as shapes under those outlines.

## Open

- The carving over the door, as above.
- The kiosks of plan VII without a photograph. The end of the Grand Palais behind the tower has [its own note](2026-12-23-river-end-of-the-grand-palais.md) since.
