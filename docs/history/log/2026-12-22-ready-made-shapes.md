# Ready-made shapes, and quicker joining

22 December 2026 · Loading

## Worked

- The build runs the workers' jobs once and ships the finished shapes: 179 jobs in 18 files, 33 MB. In a container with four cores, the wait for shapes went from 9.4 to 0.2 seconds.
- Reading numbers straight from their arrays while finishes are evened out, and boxes for detail from the air. `drawAlike` went from 2.3 to about 1 second, with the same checksums for all 279 joined groups. The same change to joining itself is in the drawing thread's release 19.
- With both, and quicker joining, the scene is built after 21 seconds there instead of 36. Pictures from the gate, the Cours, the esplanade and from the air are the same, also when every file is refused and the workers build instead.

- After the jobs the build puts the whole fair together once, as `npm run test:geometry` does, and keeps every relief and whatever passes through `made()` in [made.ts](../../../src/workshop/made.ts): the rooms and cases of the bridge, the crowns of the gallery, one slow pattern. The bridge then took 1.7 seconds instead of 4.8, and the rest 7 instead of 11.
- The plants had grown to 247 MB and 15 seconds in one worker, longer than everything else. Seven jobs now share them, after the files.
- `npm run check:ready` puts the fair together with and without the files: all 16,649 parts are the same to the last bit, in 25 seconds instead of 85.
- Shapes go to the card in parts while the shaders compile, not in the first picture.

## Did not work

- Planting as a file: 40 MB for six seconds of work. The workers still grow it.
- Stronger packing (reordered corners, the newer format): the same size after zipping.
- Plain JSON for the descriptions. A shape that is drawn whole ends at Infinity, which became null, and it would have vanished. `tests/workshop.test.mjs` now goes through the real files and caught it.

- The limbs and crowns of trees as files: 13 MB for under two seconds of work.
- A first version lost the lighter versions that some reliefs bring themselves, because their maker no longer ran. `check:ready` found it: 35 meshes differed.

## Open

- The first visit downloads more: about 150 MB instead of 80, with release 19. What nobody sees from the gate should come later.
