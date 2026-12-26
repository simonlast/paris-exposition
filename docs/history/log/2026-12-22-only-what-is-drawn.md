# Send the card only what a view draws

22 December 2026 · Renderer

## Worked

- Two thirds and more of what each frame sent to the card were pieces out of view, with nothing in them. South esplanade 26,568 pieces to 6,858, crossing 32,487 to 7,609, garden 28,179 to 9,123, Delza 20,436 to 3,431, gallery 2,145 to 311. The triangles are the same to the last one, and pictures of four views differ less than two pictures of the old way.
- Choosing the pieces took 7 to 10 ms a frame in a container and now takes 2 to 3. Every frame had wiped lists for the whole fair and looked into all parts for their boxes. Boxes now stand in one plain list.
- Faces turned from the sun no longer read its shadow, 7 to 19 samples a pixel. Blocks of two by two pixels decide together, or the edge of a curved face sparkles.
- `node tools/frameCost.mjs` times what each part of a pixel costs and what the old way costs, in one visit.

## Did not work

- Guessing that pixels were the whole cost. On a hosted Mac about 30 of 91 ms on the esplanade were pixels, and no single light stood out.
- Reading the first Mac table's lines "no draws" and "one triangle a draw". The tool did not see joined drawing, so those lines were wrong. It does now.
- Timing the shadow shortcut in software. Chrome's software card works through both sides of a choice, so it says nothing about a real one.
