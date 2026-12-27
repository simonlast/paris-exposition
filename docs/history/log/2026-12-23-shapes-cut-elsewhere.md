# A new build reads back what an earlier one has cut

23 December 2026 · Open the scene faster as detail grows

GitHub keeps the cut shapes of a pull request for that pull request alone. So every new one cut the whole fair again, in 33 minutes.

## Worked

- The finished files lie at the address of the shapes anyway. `cuts.json` now goes with them. It says under which mark a shape was cut and where in the files its pieces lie. `tools/cutBefore.mjs` reads them back, and `tools/pieces.mjs` cuts only what nobody has cut. The mark holds the numbers of the shape and the code that cuts, so a change of either is cut anew.
- On all 7,981 different shapes of the fair, what came back from the files was the same as what was cut here, byte for byte. Reading them all took 10 s from the disk.

## Did not work

- Nothing was tried and dropped. Without the list, or with files that can't be fetched, a build cuts everything itself, as before.

**Open:** the list is sent for the first time by the next build that sends shapes. The one after it is the first to save time. How much is not measured on GitHub.
