# One sampler too many on the Mac

24 December 2026

With the walk's stored light, batch B drew nothing on the Mac: "The number of samplers (17) in the Fragment stage exceeds the maximum per-stage limit (16)".

## Worked

- **Cause.** In WebGPU each picture came with a sampler of its own. A Mac allows 16 in a program, and `fineIndex`, `fineTiles` and `fineMore` made it 17. The software card in a container allows more, and the renderer asked for all it could get, so nobody saw it there.
- **Mend.** A picture of whole numbers can't be filtered, only fetched dot by dot, so `src/marquetry/gl.ts` no longer gives it a sampler. The renderer now asks for 16 samplers at most on every machine, so a container refuses what a Mac refuses.
- **Checked.** `npm run check:webgpu` and types. The fair itself is drawn on the Mac.

## Open

- **Left.** There is no room for another filtered picture in the fullest programs. The next one has to share a sampler with a picture of the same settings, or be read with `texelFetch`.
