# The far shade is there before the first picture

28 December 2026 · Stop surfaces changing shade while walking

- **Read** in the mini's two visits of 55.43 (visits-5543.tgz): after the first picture behind the shut door 22 more were drawn on a first visit, and 6 on a second, only for the shade. The rough squares of the large shadow map (`farShade.ts`) were asked for by the first picture. One worker then needed 750 ms to make 40 of them, and four went into the map with each picture.
- **Asked for early:** the file of the rough squares comes while the page builds the fair, when the line is half empty, and the full squares close by, which the door waits for, as soon as the map knows how it lies (`expect`).
- **Enlarged on the card:** the worker spent nearly all its time on enlarging each square to a million numbers, which then went to the card, 2 MB each. Now the card gets 128 kB and enlarges them (`depthPainter(true)`). It gives the very numbers of `smoothDepth`, as all steps are quarters, which a float holds without loss. `tests/marquetry/webgpu.mjs` compares them one by one, with WebGL and WebGPU.
- **All at once:** behind the shut door all 40 go into the map with the first picture, and so do the full ones that have come.
- **Pictures after the leaves have their light** count from when they have it, not from the end of everything else. So five more are no longer drawn where that was long ago.
- **Measured** with the live fair 55.44 and its code changed on the way, three visits each in a container: 262, 287 and 288 ms for the shade before, with 9 to 12 pictures. Now none. The mini should gain 0.2 s on a second visit and 0.35 to 0.6 s on a first.
- **To do on a Mac:** the shader file, as there is one new text, and the shadow map's list, as `farShade.ts`, `depthPictures.ts` and `depth.worker.ts` are in it.
