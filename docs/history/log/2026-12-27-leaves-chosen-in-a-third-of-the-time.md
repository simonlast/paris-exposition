# Leaves within reach are chosen in a third of the time

27 December 2026 · Make trees and walking faster

Simon, 27 December 2026: "perf still needs to be better. smoother higher fps". On the Mac mini `tools/proof/late.mjs` found most of the late pictures of the live page at Moser's garden, 90 of 263 while walking there. The largest piece of the page's own work in them was making and choosing the leaves within arm's reach.

## Changed

In `src/plants/nearLeaves.ts`, with the same leaves chosen:

- Leaves are passed over in bunches of 32 that hang together, by one distance for each bunch.
- `Math.hypot` is gone from the loop over all leaves. It was the slowest line there.
- To find the nearest 900, or the next 60 to make, only the distances are put in order, not the leaves with a rule of our own.

Four shrubs, 400 steps, in a container: 4.6 to 1.5 ms a step, the slowest twentieth 10.4 to 3.2. The same leaves are held at every step, and the shapes agree to the last value.

## Open

- The times on the Mac mini. The card needs about 23 ms a picture at Moser, so this alone won't make it smooth there.
