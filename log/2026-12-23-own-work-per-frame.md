# Less of our own work in each frame of the new renderer

23 December 2026 · Marquetry, `?gpu&core=new`

## Worked

- Whether a thing is visible was asked for each of thousands of things, with all it hangs from, for every camera in every frame. `src/renderer/roster.ts` now goes through the objects once, only to see whether one changed, and keeps the answer for each set of layers.
- A repeated draw is compared with what it was in some hundred names. The names have numbers now, values are compared where they lie, and only what changed is written down, in one list that is used again. The values that go to the card lie in one list too, so nothing is put together for each frame.

## Open

- The times. They are measured before and after on the Mac mini, and belong here.
