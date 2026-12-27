# Performance

## Targets

On the Mac mini, taken together: a gain in one may not cost another, and no visible detail is removed.

| What | Target |
|---|---|
| Frame rate | 60 a second (16.7 ms) at every usual place, and for 95 % of frames on the fast walk through the whole fair |
| Hitches | No frame over 50 ms while walking or flying |
| Opening over the internet | 5 s on a first visit, 2 s on later ones |
| Loading while moving | No change a person can see. After a leap, finished within half a second |
| Quality | A moving picture as close to full detail as a still one |
| Memory | 4 GB in all, no growth while walking |

## How to measure

| Question | Way |
|---|---|
| Did my change make the scene slower? | `npm run perf:check`, below |
| Is one version faster or better than another? | [Proof](proof.md), on a graphics card |
| How good is the renderer? | [Benchmark](bench.md), at fixed places |
| Where does a frame's time go? | `node tools/proof.mjs cost`, `node tools/frameCost.mjs` |
| Where does the opening go? | `node tools/proof/holds.mjs` on a build with its shapes, and [loading](loading.md) |

Only the Mac mini gives true times. The release thread runs it, once per release. The browser pane of the Claude desktop app stops near 30 frames a second, so it shows no headroom.

## Without a Mac: perf:check

Merge main into your branch, then run this before you merge:

```
npm run perf:check
```

It takes about two minutes in a cloud container, needs no GPU or build, and includes uncommitted changes. It exits with an error on a failure and writes `.test/perf/report.md`. Run it without other heavy work.

- `-- --all` adds the slower views. `-- --views=garden,avenue` picks some. Views are in [perfModel.mjs](../tools/perfModel.mjs).
- `-- --base=<commit>` compares with something other than the point where you left main.

Each merge that touches the scene also runs all views on a free GitHub Mac runner with a real Apple GPU. Read the table in the summary of the "Performance on a Mac GPU" run on main, or start one by hand for a branch. It compares the combined scene with M95 only, because three copies do not fit in that machine's memory. Use the container for your own change against main.

The whole fair no longer fits beside a second build in a container of 16 GB. If the check runs out of memory there, leave it out and name in your handover the places to time and what was added to them. Each release is timed on a Mac mini before it goes out, and what is slower is mended or stays behind.

### Reading the result

- **Fail**: a view is estimated over 28 ms on the M5 (30 fps is 33.3 ms) and your change adds to it, or draw calls, triangles, textures or geometry pass their ceiling, or a view goes over 80 graphics pipelines ([why, and how to stay under](rendering.md#graphics-pipelines)), or the scene takes more than four times as long to load as M95. Reduce the cost before merging.
- **Warning**: your change takes more than 2.5 ms, loads over 30% slower, or main was already over. Merge if the result is worth it, and say so in the pull request.

### How the estimate works

The check draws your checkout, main and M95 at the same moving views. M95 is the last build timed on the M5. Its logged GPU time per route, scaled by your build's cost relative to M95, is the estimate. Three views had no logged route and use 15 ms, the top of the M94 range.

In a container the cost is processor time in software rendering. Two identical builds usually agree within a few percent. The software pays far more for texture filtering than a GPU, so only 30% of the relative change is counted. That weight is a least-squares fit over six views drawn on both renderers after the ground and building surfaces landed.

### What it cannot tell you

- It does not measure frame rate. It misses stutter, shader compilation while walking, heat and display pacing.
- It sees fixed views only. A slow spot elsewhere goes unnoticed.
- The Mac runner is a virtual M1 with slow draw call submission and noisy timing, around 15% per view.
- The Mac mini has the final word.
