# Shade in deep rooms

22 December 2026 · Light

## Worked
- Rooms looked flat because the back of them was too bright. In the first pass of the bake every surface was taken to see 60% of the open sky, and two passes could not wear that out. Against exact light the back of L'Esprit Nouveau had three to eight times too much. The first pass now follows each ray three steps further through the scene (`onward` in `tools/bounce.py`), and all eight rooms lie close to exact light after it.
- Tourism and the gallery of the British pavilion have a grid of their own. The side bays of Tourism took up to four times too much light from the glazed nave through probes 1.7 m apart.
- `tools/light/reference.py` reads the triangles in place. It had stopped fitting in memory. A view at 640 by 400 takes about 3 seconds.
- Photographs beside their plates: the British front (A45534, A45536) and the main gate (A46137S) were too bright once their paint was right. The Dutch pavilion (A45631S) has the sun behind it, so only the path is bright. Monaco (A46149) has deep shade under its trees.
- The living room of L'Esprit Nouveau reads as white in L2(13)42. The eye may open further there, and only there (`white` in `src/renderer/contact.ts`).

## Tried
- One pass for the rooms, with longer paths. As exact, but with a grain of 8 to 17% from probe to probe. The second pass averages that away.

## Open
- The painted windows of Italy's hall count as solid in the bake and in the exact tracer, so that hall cannot be compared this way.
