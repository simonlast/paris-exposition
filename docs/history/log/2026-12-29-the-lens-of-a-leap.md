# A leap was judged with the sun's lens

29 December 2026 · thread "Keep nearby detail loaded while turning"

**Fault.** Before a leap `expect` in `joined.ts` asks for the outlines that would look badly wrong at the new place. It measured the error with the first camera that ever drew, and in the scene that is the sun's: a dot was .0031 wide per metre for .0004, so each error counted eight times too small and most of what looks wrong was never asked for early. `fetchAhead` did nothing at all, as it takes no camera without perspective.

**Change.** Both take the visitor's own camera. `renderProbe.firstLens` brings the old way back, to time both in one build.

**Still open.** Not timed. More outlines come early now, which may help the first second after a leap or hold up the finer steps.
