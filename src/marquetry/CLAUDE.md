# src/marquetry

The renderer library: it draws any three.js scene from small pieces chosen on the graphics card. Its [README](README.md) has the interface, the files and the limits.

- **Knows nothing of Paris.** It imports nothing of ours from outside this folder, and no name of the exposition stands in it. `tests/marquetry/general.test.mjs` fails otherwise.
- **Some files are expensive to touch.** Any changed byte in `shape.ts`, `cut.ts`, `measure.ts`, `likeness.ts`, `exposed.ts` or the writing half of `file.ts` has all 8,000 shapes cut again, over half an hour for each release. That goes for comments and import lines too. Change them only when shapes are meant to be cut differently, and say so in the handover.
- **Test in motion.** A still picture proves nothing about a renderer. Turn, leap, fly, fill the store, and let files come late.
- **Nothing goes missing, and loading only sharpens.** [arriving.md](arriving.md) has the four rules and what breaks them. With too little room everything gets coarser together.
- **A picture writes nothing that the last one's dots still read**, or the card can't work on both at once. Give it a second copy and change sides, and have dots claim only what they read.
- Two programs that must agree on where a corner lies both mark it `@invariant`.
- A fault found in the fair gets a small case in `tests/marquetry` that shows it without the fair.

## Check

    npm test -- marquetry
    npm run test:renderer -- webgpu        a minute
    npm run test:renderer -- motion        every frame, twelve ways to move; part of a name runs one
    npm run test:renderer -- hard          fifteen minutes; part of a name runs one case

Try things by hand in `/examples/marquetry/` under `npm run dev`.
