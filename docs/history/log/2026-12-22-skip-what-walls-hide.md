# Frames leave out what stands behind walls, and loading starts fewer shaders

22 December 2026 · Speed and loading · PR 18

## Worked
- About half the triangles of a street view stood behind walls.
- `src/renderer/cover.ts` now draws the largest walls into a small depth picture on the processor and leaves out what lies wholly behind them, in the same frame. Over 86 views, most of them random, that is about a quarter fewer triangles.
- The city's trees are chosen in small clusters instead of blocks of 520 m.
- Compared with everything drawn, a view differs at most in hairline seams between walls, where the old picture leaked.
- Shaders the opening view does not need are compiled after the first frame. A new browser had waited 6.9 s behind them.

## Did not work
- It did not speed up GitHub's Mac as much as hoped: whole frames went from 89, 57, 43 and 24 ms (delza, garden, esplanade, gallery) to 85, 54, 39 and 21, and runs differ by more than that. Hidden triangles were not the main cost there. `tools/frameCost.mjs` looks for what is.
- Drawing the bridge and shops early to build their pipelines while the workers were busy. Three cores were too few, and the workers lost more than it saved.
- Merging near-identical shader programs. It would take only 116 to about 97.
- Timing passes by reading the canvas alone. It does not wait for other targets, so the scene's cost appeared under the contact pass. The tools now call `gl.finish()`.
- A depth picture with one sample per cell. Narrow gaps between walls closed up. It now takes 32.

## Open
- The merged tiles of city houses are still drawn whole, up to 0.4 M triangles behind walls.
- The first view uploads thousands of small buffers. The tool counts about 2 s for them, but it also waits for the card after each one, so the real cost is unknown.
