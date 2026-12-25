# What is hidden is left out in two goes, by whatever stands before it

24 December 2026 · Renderer · no pull request yet

## Worked

- **Two goes in one picture** (`twice` in [chooser.ts](../../../src/marquetry/chooser.ts)). The first draws bare what would have shown in the last picture. That tells how far one sees by now. Chunks and pieces that were left are then held against that, and the second go draws those of which anything could show. So nothing comes a picture late, also after a leap or a turn, and whatever stands there hides: ornament, leaves and moving things, not only plain walls. Before, a small and coarse picture of plain walls was drawn for this alone; now only mirrors and the first picture still need it.
- **Boxes.** The files only know a ball round each piece, which is often far wider than what is in it. The card now works out a box when a piece has come (`boxing`), and which way its triangles face. No file changes for it. A piece is left out if its box is hidden, or if all its triangles turn their backs.
- Counted in the test scene "pieces near by", triangles drawn bare: 344,000 before, 296,000 with two goes, 268,000 with boxes and backs, 249,000 when the box is looked at in a finer step of the depth picture. 19,000 show.
- The test leaps round a corner and compares the first picture there, number by number, with one in which nothing hidden is left out.

## Open

- True times need a Mac.
