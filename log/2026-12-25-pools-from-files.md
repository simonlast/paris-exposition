# What stands round a pool comes from files

On the fast walk of batch F 7 % of the pictures held a side of a pool. They took 38.9 ms, the
others 21.8. A pool wants 54 passes through the fair, each a sixth of a side, and there are 33.

## Worked

- **The pictures are taken once and shipped.** Nothing round a pool moves, and
  who walks always has the same daylight. GitHub's machines draw the nine sides of each pool
  (`tools/makePools.mjs`, `.github/workflows/pools.yml`) and keeps two pictures: the light, and how far
  away everything is. They lie beside the shapes, and `src/baked/pools.json` names them. A walk past a
  pool draws nothing for it any more.
- `src/renderer/poolFiles.ts` fetches both beside the page within 45 m, unpacks them in a worker
  and puts 128 rows a frame on the card, twelve strips in all, before the mirror fades in. Before, it took 108
  to 160 frames.
- They also stay when something new comes into the fair. Until now each pool in sight was drawn
  again as the last plants arrived.
- `tests/marquetry/pools.js` draws a made-up garden both ways in WebGL and WebGPU: 96 of 256,000
  numbers are more than 4 apart.
- A pool whose place no longer fits its file, or that has none, is drawn as before. So is
  every pool while developing until somebody has run the tool.
- The tool leaves the files of a pool alone if fewer than 0.4 % of its dots changed, so that a release
  only adds what is new.

## Did not work

- Distances in 4,095 steps: 2.2 MB for Moser's canal, the leafiest of them. With 2,047 it is 1.8. Its light takes another 0.8, and Sweden's pool 2.1 in all.
  To level what lies too low for any ray to meet saves another 0.08, which isn't worth it.
- One pool alone can be drawn again: a commit with `[take pools near 153,-185]` in its message. Pools near
  the Élégance were, as its wing changed after the first run, and the ring of Moser's garden from a new seat.

## Open

- The time on the Mac mini.
- With these in files, the tracer that makes the photographs could make them as well.
