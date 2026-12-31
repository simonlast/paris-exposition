# Setting off keeps what is known of the leaves

At the Cour des Métiers the first dozen pictures after a rest went through 25 down to 13 million triangles, and were the slowest of the walk. Which triangles of a piece showed lately is remembered for pictures of one size ([recalled.ts](../../../src/marquetry/recalled.ts)). The sharp picture of a rest has another size, so it wiped that memory, and the walk had to learn it again.

- A picture of another size with the same view as the last one now recalls nothing and wipes nothing (`memoryOf`). The walk goes on with what it knew.
- `npm run test:renderer -- setsOff`: on setting off for the second time 44,000 triangles are drawn at once, where it was 82,000. Up to 2.2 dots in a thousand differ from a picture in which all is drawn, as before.
- `tests/marquetry/recalled.test.mjs` tells when it remembers and when it forgets.
