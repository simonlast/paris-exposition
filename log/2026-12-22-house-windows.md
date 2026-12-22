# House and pavilion windows mirror the sky and the trees

22 December 2026 · Materials, whole fair

## Worked

- Critics kept naming black sheets for windows: the Belgian pavilion (A47136S), the wine towers, the Mulhouse house, the long galleries. They all shared one plain dark finish that mirrored a smooth sky at most.
- `src/renderer/houseGlass.ts` now sends one ray per pixel from the pane to gravel, a soft tree line with pale fronts, or the real sky. Panes hang slightly out of true and carry the long waves of drawn glass. Sun and shade on the mirrored trees follow the real sun.
- The panes of the Mulhouse house were part of its painted walls. They are a shape of their own now.

## Did not work

- Trees and fronts lit by the sky alone. At 8% they stayed black. Sunlight on them is what makes a window look like glass.
- Fronts with crisp openings: brown blocks and black bars.

## Open

- What the panes mirror is inferred, not what really stands opposite.
- The narrow lights in the dormers of the Mulhouse house, and arched panes in the Cours, keep their old finish.
