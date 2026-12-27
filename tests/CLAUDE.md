# tests

`*.test.mjs` are unit tests. `npm test` finds each one by itself, wherever it lies. The other files draw the scene in a browser, or help the tests. [Which test for which change](../docs/testing.md).

- **Test what a visitor would notice**: a gap in a wall, a tree in a doorway, a photograph that no longer matches. Not how the code does it.
- **A mended fault gets a test** that fails without the mend.
- **Never loosen a limit to get past it**, and never skip a test. Mend the cause, or say why the old limit was wrong, next to the new one.
- Name a test for the place or file it covers, so that `npm test -- britain` finds it.
- A unit test needs no browser, no network and no build.
- Over 15 seconds a file is slow: add its name to `slow` in [tools/test.mjs](../tools/test.mjs), or better, make it quicker.
- A test that draws compares pictures of the same machine and moment, and saves both to `.test/` when they differ.
- When something fails, run only that again until it passes: `node --test tests/<name>.test.mjs`.

## Check

    npm test                         all but the slow ones
    npm run test:slow                the slow ones
    npm run test:browser -- --quick  every control, after a build
    npm run test:renderer            the renderer, in motion
