# tools

Build, bakes, photo comparisons, measuring and publishing. [Testing](../docs/testing.md) lists what to use when.

- **Every committed file that a tool makes stands in [assets.mjs](assets.mjs).** One line there, and `bake`, `check:own`, `check:assets` and the join know it.
- **Every maker has `--check`**: it fails, without writing, when the file no longer fits what it is made from.
- A maker gives the same bytes for the same input. No clock, no chance without a fixed seed.
- Trials, screenshots and measurements go to `.test/`, which is never committed.
- Begin a tool with what it is for and how to call it. The maker of a piece of art names the photograph it comes from.
- New tools that draw open the scene with `openStage` ([stage.mjs](stage.mjs)).
- Delete a tool that did its one job and makes nothing that is still used. Git keeps it.
- No new command in `package.json` for something that one person runs once. `node tools/<name>.mjs` is enough.
- `library.mjs`, `makeLibrary.mjs`, `makeFirst.mjs` and `publish/covers.sh` name source files by path. When you move one, change it there: a missed path gives a wrong mark and no error.

## Check

    node tools/<name>.mjs --check
    npm run check:own
