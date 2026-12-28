# Shapes as fine as the dots they are drawn with

28 December 2026 · Make trees and walking faster

Simon, 28 December 2026: "push hard on perf". Flying is held up by the graphics card, and hardly by the number of dots: with a sixteenth of them a picture still takes 20.5 of 24 ms on the Mac mini. It draws 8.4 million triangles.

## Changed

- How far off a distant shape may be was half a dot of a picture 1300 rows high, whatever was drawn. In flight the picture has 882 rows, so shapes were held to a third of a dot, finer than at rest. Now it is half a dot of the picture that is drawn (`rougherFor` in `src/marquetry/joined.ts`, `rougher` in `chooser.ts`).
- What a view needs is told and fetched as before, by the full height. So nothing has to come when somebody stops: the first picture with all dots already has all shapes.
- At rest, and wherever the picture has all dots of the window, nothing changes.

## Checked

`npm run test:renderer -- fewerDots` draws a valley from 30 m up with 292 of 650 rows, and then with all: 407,000 in place of 763,000 triangles in motion, nothing missing in either, and the first picture after stopping is the same as after a rest. Beside a picture with twice the dots and far finer shapes, the rougher one is off by 2.72 of 255 on average, the finer one by 2.65. The cases of `motion` with all at hand stay right.
