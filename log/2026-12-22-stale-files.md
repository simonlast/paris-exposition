# A check that opens a release as a returning visitor

22 December 2026 · loading · after release 12

## Worked
- Release 12 stopped with "Unable to start 3D" for people who had visited in the last four hours. Their browser still held `city/houses.bin` from the release before, under the same address, and the new code misread it.
- `npm run test:stale <last release>` opens the build while every address without a content mark answers with the last release's file. It fails on release 12 and passes with every folder marked. It takes under a minute in a container, so run it on each release before publishing.
- The browser checks also fail on any scene file asked for without a mark, including from a worker.
