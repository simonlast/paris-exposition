# Ready-made shapes, and quicker joining

22 December 2026 · Loading

## Worked

- The build runs the workers' jobs once and ships the finished shapes: 179 jobs in 18 files, 33 MB. In a container with four cores, the wait for shapes went from 9.4 to 0.2 seconds.
- Reading numbers straight from their arrays while finishes are evened out and shapes are joined: 10.2 to 6.2 seconds. A checksum of all 279 joined groups is unchanged.
- Together the scene is built after 21 seconds there instead of 36. Pictures from the gate, the Cours, the esplanade and from the air are the same, also when every file is refused and the workers build instead.

## Did not work

- Planting as a file: 40 MB for six seconds of work. The workers still grow it.
- Stronger packing (reordered corners, the newer format): the same size after zipping.
- Plain JSON for the descriptions. A shape that is drawn whole ends at Infinity, which became null, and it would have vanished. `tests/workshop.test.mjs` now goes through the real files and caught it.

## Open

- The first visit downloads more: 113 MB instead of 80. What nobody sees from the gate should come later.
