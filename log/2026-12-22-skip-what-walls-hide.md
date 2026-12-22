# Frames leave out what stands behind walls, and loading starts fewer shaders

22 December 2026 · Speed and loading · PR 18

## Worked
- On GitHub's Mac a quarter of the pixels, or 500 MB less free graphics memory, hardly changed a frame. Drawing no meshes did. About half the triangles of a street view stood behind walls.
- `src/renderer/cover.ts` now draws the largest walls into a small depth picture on the processor and leaves out what lies wholly behind them, in the same frame. Over 86 views, most of them random, that is about a quarter fewer triangles.
- The city's trees are chosen in small clusters instead of blocks of 520 m.
- Compared with everything drawn, a view differs at most in hairline seams between walls, where the old picture leaked.
- Shaders the opening view does not need are compiled after the first frame. A new browser had waited 6.9 s behind them.

## Did not work
- Drawing the bridge and shops early to build their pipelines while the workers were busy. Three cores were too few, and the workers lost more than it saved.
- Merging near-identical shader programs. It would take only 116 to about 97.
- Timing passes by reading the canvas alone. It does not wait for other targets, so the scene's cost appeared under the contact pass. The tools now call `gl.finish()`.
- A depth picture with one sample per cell. Narrow gaps between walls closed up. It now takes 32.

## Open
- The merged tiles of city houses are still drawn whole, up to 0.4 M triangles behind walls.
- The first view still uploads thousands of small buffers, about 2 s on that Mac.
