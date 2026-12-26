# The river stairs lead somewhere

22 December 2026 · River and city

Simon, on release 14: there are steps from beside the bridge down to the boats, but you can't walk down them.

## Worked

- Nobody lists obstacles by hand. `tools/quayWalk.py` takes the finished scene, fills a grid of 25 cm cells, and lets a walker spread from the open paving: steps up to 32 cm, 1.9 m of headroom, a hand's breadth from every edge. It found all four stairs, both quays, the terrace steps of the British pavilion and the gangways of the three Poiret barges.
- `tests/quayWalk.test.mjs` walks every stair down and up at three stride lengths and fails when a step catches, when the eye jumps, or when a stride leads over the street wall.
- A click from the air goes on past the edge of the street down to the quay. Low flight over the edge follows a softened slope instead of dropping six metres.

## Did not work

- One flood alone went under the street wherever the quay runs below it. Street-level paving now wins where both exist.
- Old links to a camera low over the river name a height from the street. They keep it until the first step.

## Open

- The passages under both ends of the bridge join the quays east and west of it. They need a visitor who knows which floor they are on.
