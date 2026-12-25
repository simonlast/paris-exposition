# The whole fair at eye height in software, with the new renderer

24 December 2026 · tools/newWay

## Worked

- Moser's garden from 1.62 m, drawn with Marquetry in a cloud container of 16 GB with 6 GB of swap: open after 5 minutes, drawn after 12, with nothing else running. It needs the shapes cut (`MARQUETRY=1 WITHOUT_SHADE=1 WITHOUT_WAYS=1 node tools/makeLibrary.mjs`, 40 minutes the first time).
- The card seemed to die while the fair opened ("Device was destroyed"). It was no lack of memory. Software can't make the picture that WebGPU shows on a canvas, and `renderProbe.unseen`, which leaves that out, came too late: `src/renderer/profiling.ts` reads the switches once, as the scene's code is loaded. `preparePage` in `tools/newWay.mjs` now sets them before the page opens.
- `DEBUG=pw:browser` shows what the browser itself says when a card is lost.

## Did not work

- `renderProbe.full` there. It was tried only together with the fault above, so whether it fits into memory is open.
