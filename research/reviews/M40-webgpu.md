# M40 · Does transient multisampling help on this M5?

**No stable timing advantage in the first two trials.** Keep the WebGL renderer. The experiment verifies a narrow WebGPU capability. Neither run establishes release timings. Other CPU testing overlapped both runs, and adjacent pass timestamps can overlap on a tile renderer.

## Reproduce

From the repository root run `node tests/transient.mjs --check` to verify the capture transform without a browser. Then run `QA_DIR=.test/transient/one node tests/transient.mjs` alone on the Apple M5. Choose a new directory for each subsequent run. [The standalone experiment](../../tests/transient.mjs) starts a private Vite server and headless Chrome. Inspect `result.json` for raw timestamp intervals, dimensions, adapter architecture and the two source words at the centre. No production renderer hook or downloaded fixture is needed.

The input is a frozen walk at DELZA, x 11.25 m, z −2.8 m, eye 1.72 m, yaw 0°, pitch 4°. A test hook at the final contact pass extracts linear RGB11/11/10 and 24-bit depth from the same resolved WebGL frame. The script uploads both images to WebGPU once. It replays their values on one fullscreen triangle, tests and writes depth and resolves 4× colour into a normal single-sample HDR texture. All 2,398,550 colour words matched the original capture in both variants and both studies. The retained-depth test also checks every pixel of depth sample zero outside timing. Dividing a 24-bit code by 16,777,215 introduced a one-code round-trip difference. Transport as exact binary fractions of 16,777,216 preserved every source code. A real contact implementation would need the original normalization.

[Chrome's rules](https://developer.chrome.com/blog/new-in-webgpu-149-150?hl=en) require the resolve destination to remain persistent. Both colour sources clear and discard. The [WebGPU format feature](https://gpuweb.github.io/gpuweb/#rg11b10ufloat-renderable) allows the packed HDR render target. The sole changed variable within each pair is the [transient usage flag](https://developer.chrome.com/blog/new-in-webgpu-146).

- **Depth retained** changes the multisampled colour attachment only. Both paths store a separate, sampleable depth32float attachment. At 1925 × 1246, each 4× attachment logically holds 38,376,800 bytes.
- **Depth discarded** changes both multisampled attachments, 76,753,600 logical bytes in total. The persistent resolved colour is 9,594,200 bytes in either study. These are format sizes. They cannot establish actual memory traffic or allocation savings.

## Observations

Chrome 159.0.8154.108, Apple M5, Metal. Each study warmed one batch of 64 passes, then measured two batches in repeated ordinary, transient, transient, ordinary order. Each cell below is in milliseconds. The paired median is calculated from successive matched draws, so it can differ from the subtraction of the two column medians. Negative means transient was faster.

| Run | Depth | Ordinary p50 | Transient p50 | Paired median | Ordinary first | Transient first |
|---|---|---:|---:|---:|---:|---:|
| 1 | Retained | 4.456 | 4.588 | 0 | +0.262 | −0.262 |
| 1 | Discarded | 5.243 | 5.571 | 0 | +0.066 | −0.131 |
| 2 | Retained | 3.277 | 3.015 | 0 | +0.131 | −0.131 |
| 2 | Discarded | 3.015 | 3.211 | 0 | +0.066 | −0.066 |

All observed intervals were multiples of 65,536 ns. Opposite orders gave opposite effects. Within the first retained batch ordinary intervals rose from 0.262 to over 5 ms despite identical geometry. Do not add the intervals to estimate frame time. Repeat without competing CPU or GPU work and time whole batches with one beginning and one ending timestamp before considering an efficiency claim.

The draw reproduces resolved input values. It does not reproduce subpixel coverage, geometry cost, material shading, mirrors or overdraw. The discarded-depth branch cannot support the current contact shader. Even the retained branch would need a depth selection or resolve stage. Measure it and contact lighting together, including depth discontinuities at fine gold letters, before judging a port.

An isolated rerun on the same Mac with the updated ceiling retained a paired median of zero for both modes. With 16 draws between timestamps and a drain between batches, the median change per draw was +0.0205 ms retaining depth and zero discarding depth. This small experiment gives no reason to switch the walk over.
