# What stands beside and behind you stays in good shape

24 December 2026 · renderer · branch claude/project-thread-f0rpf8

Simon saw shards stick out of trunks and the skyline fall apart after a turn high up. Both happen in a container with the live code: turn round at (0, 160, -60), or walk along the river wall from (152, -88.5).

## Worked

- Nothing was broken in what the card draws. It drew the simplest steps, as finer ones were away. What stood out of view never counted as needed, so it was the first to go when room ran short, and it was not fetched at all while anything in view was missing.
- `about` in `chooser.ts` goes round all that stands about the eye, in parts, and counts it as needed at 8 times the error of what is in view. With too little room it gives way before the view does.
- What is roughest comes first when more is missing than can be asked for at once.
- The page opens once nothing around is more than 4 times too rough, or after 30 seconds.

## Did not work

- Counting the surroundings like the view: 317 MB at 160 m made the view itself coarser (`strain` 1.6 to 2.85). Hence `yieldsAside`: one notch of strain, a tenth, and the surroundings are 64 times coarser than the view.
- One shape of wood for a tree at all distances. The measure is honest, so every far twig stays: 285,692 triangles a tree at 120 m instead of 108, and 22 million in one view along the esplanade.

## Open

- The simplest steps are wrong themselves. "Draw extreme detail everywhere efficiently" makes them anew and keeps a good one of each on the card.
- A tree still changes between shapes of wood by distance. Its next one could be fetched before the change.
- In a container without a card, mirrors have to keep telling what they need (`tools/soft.js`), or `strain` never falls.
