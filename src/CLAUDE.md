# src

The site. [Architecture](../docs/architecture.md) says how it fits together. `src/places`, `src/renderer` and `src/marquetry` have rules of their own.

## Order

A file may import what stands below it here, never above:

app → archive → places → kit, plants, ground → renderer, light, loading, geometry → world → marquetry

- `src` never imports from `tools` or `tests`.
- One place never imports another. What two places need moves to a shared folder.
- Shared parts and drawing code know no place by name.
- `tests/tidy.test.mjs` lists today's exceptions. Take lines out of it, never add one.

## Files

- New files go into the folder of their place or subject, never loose into `src`.
- Name a file for what it holds: `portal.ts`, `roof.ts`. No `utils.ts`, `misc.ts` or `new.ts`.
- Split a file when it holds two subjects, not when it reaches a length.
- Measurements go into one plan file per place, with the photograph or plan they come from.
- Delete what you replace, in the same commit. No old copies, no switches for ways that nobody uses.
- No new dependency without a strong reason.

## Building

- Every carved relief is real 3D shape: figures that rise from the stone, turn, and cast their own shadows. Never a flat cut-out, a shaded picture or a bump map. Look along the wall, steeply from the side, before you hand one over.
- Give a finish of its own to nothing that can use a shared one. [Why](../docs/rendering.md#graphics-pipelines)
- Load pictures and large shapes [the usual way](../docs/loading.md#adding-pictures-and-shapes), so that nobody waits for them at the gate.
- Before you hand over: the [note](../notes/README.md) of every photograph that shows the thing is right, and what you could not see is marked as inferred on the [place page](../docs/README.md#places).

## Check

    npx tsc --noEmit
    npm test -- <place>
    npm run test:geometry
    node tools/closeups.mjs .test/around <photo> --around
