# A function that reads a shadow map may call another

24 December 2026

The Mac refused the ground's shaders of batch C: `'sunRing' : no matching overloaded function found`.

## Found

- **Cause.** For WebGPU, a function that takes a shadow map is written once for each map (`special` in `src/marquetry/glsl.ts`), the first in the text first. `sunRing` is only called from `sunShadow`, which at that moment still named its own parameter and not a map. So no copy of `sunRing` was made, and it was gone when `sunShadow` was written out.

## Worked

- **Mend.** The last such function goes first. In GLSL it can only call those before it.
- **Checked.** A test with one calling the other fails before and passes now. `npm run check:webgpu` passes.
