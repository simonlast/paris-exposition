# Gardens by the bridge, and period furniture

Lambert's gardens, the Ganterie, Pomone and the Place Clichy court. Furniture is in `src/life/`, and `sites.ts` lists every position with its photograph. Evidence: [furniture](../../research/reviews/life.md) and the atlas pages for [Pomone](../../research/atlas/pomone.md).

## Settled positions (x, z)

| What | Where |
|---|---|
| Ganterie | 14.9, 137.07, glass roof hipped at both ends, tiles 86.5 by 55.25 cm ([evidence](../../research/atlas/gant.md)) |
| Pomone, centre | 41.28, 117.42 |
| Clichy displays | 40.2, 159.7 and 40.15, 194.4, each 11.7 by 15.7 m |
| Lambert gardens | mirrored about -1.05, 172.4 |
| Archer | 36.42, 170.3 |
| Small pale woman | 37.1, 172.4 |
| Seated figure | 47.6, 173.1 |

## Who does what here

The trees owner grows the plants, the statues owner makes the figures, and this page's furniture is chairs, stands, pots and signs. Fill pots through `src/gardens.ts`.

## Traps

- `landscape.ts` plants avenue trees only where a visitor could walk. A new obstacle there deletes a tree and reshuffles the rest. `tests/life.test.mjs` checks it.
- A whole number written into shader text (58, not 58.0) breaks the shader, and the surface vanishes without a word. Wrap it in `float()`. `perf:check` reports it as WebGL error 1282.
- The Ganterie's plaster is the `coat` finish in `src/finishes.ts`, named by its four colours. Vertex paint with zero alpha gets the same clean white (`src/gantTile.ts`).
- `simplify()` in `src/renderer/tiers.ts` thins loose parts at random, which tears a cut face open far away. Such a template hands in its own distance shapes with `keepTiers`.

## Open

The order to take these in is in [the record](../../critique/views/gardens-by-the-bridge.md).

- A45499S puts La Maîtrise's garden figure near (36.4, 202.8). The scene has it at (35.98, 208.12). That garden may stand about 5 m too far south.
- The mannequins in the Ganterie windows are simple up close. Swap in the full-size ones of the bridge shops when they are ready. The windows on the garden side are copies, because no photograph shows them.
- Not placed yet: the bicycle in A45506, notice boards in A45579S, the Polish kiosk in A47242S and A47243S, hedges behind the chairs in A45594S and A47095.
