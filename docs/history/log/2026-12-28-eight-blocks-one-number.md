28 December 2026 · Make trees and walking faster

## Found

In flight at 45 m the card spends 5.8 ms of 26 on choosing, 2.3 of them on writing down what it chose: one number for every two triangles, 4.2 million numbers a picture. Nearly all of these pieces are drawn whole, so their blocks simply follow each other.

## Changed

- In groups whose pieces are always drawn whole, one number stands for eight blocks, 16 triangles (`inRows` in `shows.ts`). The list is an eighth as long to write, and to read for whoever draws bare or gathers what shows. A piece has 126 blocks in the mean, so rounding up adds 2.4 % of empty triangles.
- Leaves and blades of which only some blocks are drawn (`recalled.ts`) keep a number for each block.
- Names of triangles still count every block, so what is found out about each stays as it was.

## Proof

- Test pictures of WebGPU: in all four views of pieces the same triangles show as before (19,495, 7,260, 11,312, 23,074), and as many are finished at their corners. Old and new draw the same dots, in both orders in which things come.
- Times only from the Mac mini.

The vertex text changed, so the shader file has to be made anew.
