# What stands beside and behind you stays in good shape

24 December 2026 · renderer · branch claude/project-thread-f0rpf8

Simon saw shards stick out of trunks and the skyline fall apart after a turn high up. Both happen in a container with the live code: turn round at (0, 160, -60), or walk along the river wall from (152, -88.5).

## Worked

- Nothing was broken in what the card draws. It drew the simplest steps, as finer ones were away. What stood out of view never counted as needed, so it was the first to go when room ran short, and it was not fetched at all while anything in view was missing.
- `about` in `chooser.ts` goes round all that stands about the eye, in parts, and counts it as needed at 8 times the error of what is in view. Where the views leave little room it gets coarser by itself, and never makes them so.
- What is roughest comes first when more is missing than can be asked for at once.
- The page opens once nothing around is more than 4 times too rough, or after 30 seconds.

## Did not work

- Counting the surroundings like the view, or in steps with it: with a full store the view itself got coarser (`strain` 1.8 to 5.6 in `hard.mjs memory`). Now they have a measure of their own (`wide` in `store.ts`), get the room the views leave, begin with the coarsest and are the first to make room.
- One shape of wood for a tree at all distances. The measure is honest, so every far twig stays: 285,692 triangles a tree at 120 m instead of 108, and 22 million in one view along the esplanade.

- Only the room that the views leave. On the Mac a view to the north took 880 of 1,024 MB, what stood behind got 25 times too coarse, and a turn showed 10 % wrong dots with torn walls and spikes (live 5 %). When no room was free it even fell to nothing. Now the views leave it what it needs to be at most 8 times too coarse, up to a quarter of all room, and get a little coarser for it.
  With a store of 12 MB that made the view itself 4.6 % wrong instead of 2.2. So it gives no more than two notches, a
  fifth: now 2.2 and 2.8 %, and on the Mac as before.

## Open

- The simplest steps are wrong themselves. "Draw extreme detail everywhere efficiently" makes them anew and keeps a good one of each on the card.
- A tree still changes between shapes of wood by distance. Its next one could be fetched before the change.
- In a container without a card, mirrors have to keep telling what they need (`tools/soft.js`), or `strain` never falls.
