# Shade in every corner

2 January 2027. Since the smooth version everything had looked flat and a little grey. Two causes, both mended for all finishes at once.

- **Corners finer than half a metre had no shade.** The soft light has cells of that size, and the step on the screen that drew what is finer had gone out with the steps of the older drawing. `src/renderer/hollows.ts` is that step anew, at half the dots each way, out of the picture's own depth alone. It works out what share of a dot's light is soft and takes only from that, so a sunlit edge doesn't get dirty. How many looks it takes stands in `quality.ts` (`hollows`).
- **Joints, bark, folds and carving no longer tilted the sunlight.** `plainLight.ts` asked the bare shape. Now it asks the surface.
- **One special case went out:** statues and carvings darkened the soft light with a picture of their hollows (`aoMap`) in `shelter.ts`. Held side by side at the large relief in the Cour des Métiers, the new step does the same. The picture still says where dirt and rain lie.
- No special case came in. Hedges and crowns were a little too dark with the first strength, so it is a fifth weaker.
- `npm run test:mirrors` holds it to a wall with a ledge: shade beside the ledge, less in the sun, none in the open.
- All finishes have new text, so the pack of programs must be recorded anew.
- **Found on the way:** the look panel (key L) could no longer make its last step since the long light went out, as its soft glow asked for a blurred picture that is no longer made. It makes its own now, with the steps of the bloom, and only while it is turned up. `tests/finish.mjs` would have shown it and wasn't run with that change. It draws the soft glow too, and runs with `npm run test:mirrors`.
