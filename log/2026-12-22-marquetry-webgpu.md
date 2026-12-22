# Marquetry draws with WebGPU, and the card chooses the pieces

22 December 2026 · the whole scene · renderer

## Worked

- **`?gpu` in the address opens the fair with WebGPU.** The scene and its materials stay as they are: three.js gets a context that looks like WebGL and hands everything to WebGPU ([gl.ts](../src/marquetry/gl.ts)), and the shaders are translated while the page runs ([glsl.ts](../src/marquetry/glsl.ts)). The esplanade, drawn in software, differs from today's picture by more than 8 of 255 in 0.08 % of its values. Without the switch nothing changes.
- **`npm run check:webgpu`** draws small scenes both ways and compares them.
- **`?gpu&core=new`: the card chooses the pieces** ([chooser.ts](../src/marquetry/chooser.ts)), for the eye, the sun and the mirrors. It leaves out whole chunks, picks each piece by its distance and by what stands before it, and tells which finer ones to fetch. On a scene of 62 shapes no pixel in three views differs by more than 4 of 255 from WebGL, once both choose equally fine.
- A trial with plants alone ran in half the time on two hosted Macs, see [bench.md](../docs/bench.md#tries-on-their-own).

## Did not work

- **Turning the picture round twice.** The translator already turns it, so the first view of the fair was black.
- **The smallest build of the shader compiler** (`web-min-nocompute` of glslang) cannot compile what colours a pixel. The full one works.
- **Fixed lists in the trial.** Ten times the plants did not fit, and I first took that for a limit of WebGL.
- **Testing beside the fair.** With pieces it takes nearly all of a 16 GB container in software. Two of the first four runs were lost to tests that ran at the same time.

## Open

- The whole fair with `?gpu&core=new` has not been seen yet, and nothing of the fair has been timed on a Mac with WebGPU.
- Finding out what is hidden draws rough shapes first. In the small scene that took as many triangles as it left over.
- Shadows are still drawn whole each time they change. Tiles that are kept come next.
