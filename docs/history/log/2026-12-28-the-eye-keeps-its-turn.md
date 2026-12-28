# The eye keeps its turn after a jump

28 December 2026 · Keep nearby detail loaded while turning

A jump to Moser's garden 4 s after the door was whole after 18 s with 220 MB over the line, or after 22 s with 274 MB, by chance (Mac mini, 100 Mbit/s). The difference was what stands around, 260 MB on the card. In the first 10 s the sun got about twice as much as the eye, though it counts for a 64th.

- **Read from the code, not yet measured:**
  - The eye went first for 600 pictures at the most, 10 to 17 s by the rate of pictures. Where a place took longer, the surroundings then asked at nearly full weight.
  - What waited for more than 30 pictures was given up, and asked for again only with a later answer of the card. Until then the line had nothing for the eye, and the sun filled it.
- **Changed:** the eye goes first until its picture is whole, or nothing has come for it in 60 pictures, one minute at the most (`eyeFirst` in `joined.ts`). Meanwhile what the card still needs is not given up (`patient` in `store.ts`).
- **Tried and left out:** at most 24 steps for all else at a time. No gain in three visits with it and three without, and paving slabs were missing after 3 s.
- `renderProbe.impatient = true` is as before.
