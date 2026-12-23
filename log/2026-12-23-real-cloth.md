# Real cloth, first in the Dumas window

23 December 2026 · Pont Alexandre III, Dumas (MAD-Dumas)

After Simon, 02:55 UTC: the clothes in the shops "look very stiff and fake".

## Worked
- `tools/storefront/drape.mjs`: one way of making cloth for the whole fair. A garment is cut flat, sewn, held where the plate shows it held, and falls over its stand until it lies still. Each stuff has its own weight, stiffness and grip. The folds come from the fall, and no wave is drawn by hand.
- The hollows are read off the plate and only push the cloth while it falls. After that it lies as it wants, so they come out as real folds in the right places.
- The print is cut with the cloth, so it bends into every fold.
- The gathered gowns are drawn in under their foot. That gives the puffed hem in the photograph.
- The straight dresses have a front and a back, open cuffs, and turned hems 1 cm deep instead of paper edges.
- Close shade in the folds comes from 80 pictures of the garment alone (`openness`).
- `woven` in `src/shopStock.ts`: threads show up close, and velvet and silk get their own light along the edge.
- The two pale prints have dark leaves around light roses, as in the plate.

## Did not work
- Links solved row by row drag every fold to one side. Links that share no point are now solved as one group.
- Turning the order round at each step feeds the cloth with speed until it bursts.
- A contact gap under 0.88 of the grid lets folds pass through each other.
- Outlined petals. At this size the plate shows light and dark patches, not lines.

## Open
- The window is darker than in the plate. That is the light of the room, not the cloth.
- Colours of the prints are inferred. The plate is black and white.
- Velvet, silk and fur garments and thin cloth that lets light through are not made this way yet.
