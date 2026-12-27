# White walls without seams, true avenue lamps, and a trimmed garden

22 December 2026 · South esplanade · PR 28

## Worked
- The garden front of the Hôtel du Collectionneur is one joined wall with real openings. Boxes meeting in one plane had shown their rolled edges as hairlines. Its finish is `coat`, one even white.
- Walls that the sun only grazes no longer sparkle: `facade.ts` limits how far a grain of relief can turn towards the sun. This helps every plastered building.
- The avenue lamps were 0.7 m too low and their arms half as long as they should be. A45578S, A47058S, A46722S, A45494 and A45492 solved together give a post of 8.9 m, lanterns 1.25 to 1.3 m north and south of it, and a spacing of 34 m.
- Ledges are thin at the edge and slope to the wall. The door has pale steel scrolls over glass, and the broad window its climbing sprays.
- `turfed(…, { trim: true })` lays quarter tiles along an edge, so grass stops at the kerb. Loose pebbles stay out of the sunken garden, where they had floated at street level.
- Pieces of the garden that never move apart are joined, which saves draw calls and removes nothing.

## Did not work
- Carving the dancers over the door by hand from the traced outlines. They came out as jointed dolls. The relief now takes its depth from the shading of the two plates (`tools/embrace_relief.py`), which is faint but not invented.

## Open
- The child on the fountain needs the statue method. The relief needs a sharper photograph.
- A47957S shows the lamps where its camera, solved on buildings that have since moved, does not. It wants a new solution.
