# A changed shader makes the shaders ready ahead out of date

26 December 2026

Release 55.8.1 changed the mirror of the pools in `src/renderer/around.ts`. The Mac mini built it and packed the shaders of 55.8 without a word: a build takes the kept ones over as long as the shapes and nine named files are the same, and `around.ts` was not one of the nine. Somebody noticed that three files had the same names as before. Published like that, each new visitor's browser would have translated the changed shaders itself.

- `tools/shaderTexts.mjs` now collects every text of a shader in `src`: 1,096 in 124 files. Any change in one makes the kept shaders out of date, as a change of the translators does. The code around them doesn't count, so a release that changes none still needs no new file.
- What it doesn't see: a number that is made elsewhere and only written into a gap of a text.
- A hosted build stops when `tools/shade` fits other texts, and names the command that makes it again.
