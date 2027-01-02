# Lists of groups, side by side

Everything that is drawn belongs to one of up to 1,024 groups. Several times a picture the card goes through them to give each its place in a list: how many it has, and where it begins after all before it. Those steps ran as one single thread that waited for the card's far memory at every group.

The Mac mini timed each step of a picture in motion on 55.30 (`proof/passes/walkpasses-5530.json`): "pieces: all" 0.46 ms, "shows: plan" 0.42, "pieces, second go: all" 0.16, "shows: place" up to 0.09. That is 1.0 to 1.3 ms of a picture that may take 16.7, the same at Moser's garden and on the bridge.

Now 256 threads fetch the numbers into the card's near memory, one adds them up there, and all write the results (`addUp` in `chooser.ts` and `shows.ts`). The results are the same numbers.

## Seen

- `npm run test:renderer -- webgpu` says the same as the live version, line by line.
- `motion`: past a trunk, a window that changes, a random way and leaps, no picture wrong.

## Tried, not kept

- **Forgetting what showed after 6 pictures in place of 12** (`recalled.ts`). Walking at Moser's garden 1.30 million triangles for 1.45, but 0.28 % of the dots visibly wrong for 0.21. After 3 pictures no fewer triangles than after 6, and 0.41 %.

## Open

- The time on a Mac.
