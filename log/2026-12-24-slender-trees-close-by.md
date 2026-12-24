# Slender trees keep their leaves when you stand close

24 December 2026 · all trees, on foot · branch claude/project-thread-f0rpf8

## Worked

- Within 5 m of the eye every leaf is drawn by itself, and the crown leaves those out. The search for them (`armReach` in `src/treeCrown.ts`) took a tree to be as wide as it is tall. In the slim elms on the lower quay it found 300 of 14,902 leaves, and the rest were nowhere. It now goes by the slimmest side of the tree. `tests/foliage.test.mjs` holds it.
- It is an old fault, not one of the new renderer. It showed in a walk past the trunks, never in a photograph, as no camera stands that close to a slim tree.
