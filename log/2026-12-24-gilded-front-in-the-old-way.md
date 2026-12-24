# The gilded front in the old way of drawing

24 December 2026 · Renderer

## Found

- **Fault.** With `?core=old`, which visitors without WebGPU get, the long gilded front of the Galerie des boutiques was a
  bare beige band: "'color' : redefinition".
- **Cause.** `src/marquetry/blend.ts` writes one shader for several finishes. The far city's finish
  (`src/backdrop/mass.ts`) names the colours of the corners itself. Since the front's finish changed, the two were put
  together, and three.js named the same colours once more.

## Worked

- **Mended** in `blend.ts`: a shader for several leaves that line to three.js. A test in `tests/blend.test.mjs` has such a
  pair. Drawn in software before and after: the same error before, none after, and the front is there.
- **Good to know.** Only the old way puts finishes together like this, so a look at the new way alone does not find it.
  Whatever changes a finish needs one opening with `?core=old` and an eye on the console.
