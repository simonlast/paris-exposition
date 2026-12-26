# A place can come with only the pieces it shows

26 December 2026 · Draw extreme detail everywhere efficiently

A step of a shape replaces some coarser pieces by finer ones. So whoever fetched all steps that a view needs also fetched, unpacked and laid out every coarser piece on the way, though the finer ones replace it at once. At Moser's garden that is 238 MB for 107 MB that is drawn.

- `store.fill` takes steps of which only the drawn pieces came. What replaces a missing piece counts as `lean`: it is drawn however far away it is, as nothing coarser is there.
- What is missing comes later, once nobody waits for anything else (`mend`). Then the shape is like any other.
- With too little room, such a shape goes back to its simplest pieces as a whole, but only if nobody uses it.

Tested in the scene of examples (`node tests/marquetry/hard.mjs "only the pieces"`): 842 pieces instead of 1,938. The picture is the same with the gaps, from a second place far off, and after they were filled: at most 0.07 % of the dots differ, as between any two runs.

A fault on the way: a step that was on its way when it also came by `fill` was given up later and counted as away, though it was there. It stays now.

Nothing on the site uses this yet. The file for one place has to hold such pieces first, coded alone, without the coarser ones they are otherwise read from.
