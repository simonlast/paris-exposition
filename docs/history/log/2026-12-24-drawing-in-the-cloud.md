# The drawing tools open the scene much faster in a container

24 December 2026 · Tools

Time from the start of a tool in a cloud container, in software:

|                              | First picture         | Six views of `closeups --around A46160` |
| ---------------------------- | --------------------- | --------------------------------------- |
| Before, on one core          | about 12 min (A45530) | not timed                               |
| Before, on four cores        | 5:40                  | 8:15                                    |
| First run in a new container | 6:20                  | 8:53                                    |
| Every later run              | 2:07                  | 4:33                                    |

All six views are the same to the last bit as those of the old tools.

## Worked

- **All cores.** The containers set `SWIFTSHADER_THREADS=0`, so the software renderer drew on one core of four. With `SWIFTSHADER_THREADS=4 SWIFTSHADER_SUSTAINED_THREADS=4` the pictures are the same to the last bit. [tools/stage.mjs](../../../tools/stage.mjs) sets it. Any other script can set it in the shell.
- **Shaders stay ready.** Most of the first picture went into turning shaders into machine code. That code belongs to a program of one WebGL context and is lost with it, and neither the browser nor the renderer reuses it for the same text. So one browser stays open and owns the canvas ([surface.js](../../../tools/stage/surface.js)). Every run opens the scene from the current sources in a page beside it and gets the same programs back, by their text. All else is thrown away after a run. Of older shaders 300 stay, because three tools with shaders of their own filled 16 GB between them. Between runs the browser holds about 2 GB.
- **Shapes stay ready.** In development every shape was computed anew, 170 seconds of work on one core. [shapes.mjs](../../../tools/stage/shapes.mjs) keeps what the workers made. The mark of a kind covers every source it is made from, so a change to one pavilion costs only its own kind. A shared file such as `src/kit.ts` still costs nearly all.
- **One drawing for a photograph.** The tools drew each view twice. The second was the same to the last pixel in every photograph we held side by side. Views of a walk are still drawn twice.
- **Light capture** had stopped working when the sky's code changed. It runs again.

## Did not work

- Lavapipe, the other software renderer, keeps shaders on disk by itself, but it was slower and grew to 11 GB. It also needs more memory maps than a container allows.
- Leaving out of the sun map what throws no shade into the view: 15 seconds a photograph once shaders are ready. Mirrors look elsewhere and would lose shadows, so it is not worth the risk.
- Sending shapes to the card only when they are first drawn: the page then kept them, and needed more memory in all.
- Keeping compiled shaders by opening a new page in the same browser: nothing is reused.

## Open

- [tools/locate.mjs](../../../tools/locate.mjs) and the measuring tools change with the new renderer. They can move to `openStage` once it is in.
- A view with bent shop glass takes some 80 seconds when it first shows: six faces of 1536 squared for each group of panes.
- The rest of the opening is building the fair in the page: pavilions 32 s, joining 19 s, planting 13 s. No single part stands out.
