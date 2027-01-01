# Shapes with colours of their own, at their corners too, 30 December

From the air the Mac mini spends 8.3 of 21.7 ms on finishes, and 1.5 with a flat colour in all that are finished dot by dot (55.83). A quarter of the dots changes little, so it is tiny triangles, each finished four times over. Those should be laid on at their corners since 29 December, but only 6 to 9 of 165 programs were.

The texts of all 53 finishes of joined shapes that were in view on the live page, tried one by one: 30 were refused, all for the same reason. Shapes in pieces look their numbers up, and the name of each number is made to stand for that (`#define color joinedIn_color` in sheet.ts). three.js calls a part of a light `color` as well, so its kind read differently in the two stages, and a finish whose stages differ in that keeps its dots, without a word. So everything with colours of its own was left out.

`corners.ts` now gives parts of a kind their own names back. All 53 are written, and all are translated by glslang and naga, with 12 samplers at most in the first stage of those that may have one. The build says how many were refused (`ways: ... of ...`), as nobody would hear of it otherwise.

Tests: `tests/marquetry/corners.test.mjs`, and a painted row in `npm run test:renderer -- small`: brightness 0.05 of 255 off, flicker as before. Times and looks in the fair: open, only the Mac mini can tell.

## Slivers glowed

The sides of the bricks in the garden court are 6 mm high. With four samples a dot such a sliver mostly misses the middle of the dots it touches, and there the card asked for its colour, guessed from outside the triangle. A corner a little darker than the next then gave white dashes in the shade, and a dotted line across Herbst's dark window. The colours of corners are now asked for where the triangle is covered (`centroid`).

The first try changed nothing on the Mac mini: glslang passes the word on, but naga leaves it out of the WGSL without saying so. `whereCovered` in `glsl.ts` puts it back in both stages, and a test reads the finished WGSL. So every finish that said `centroid` (the light kept for walls, gilding, the quay, Pomone) has it for the first time since WebGPU; WebGL always had it. The planting's `#pragma centroid` never did anything here and is taken out, so that beds stay as they are.
