# What one shop window costs while walking

23 December 2026 · Open the scene faster as detail grows

- **Found.** While the visitor walks along the esplanade, 19 to 20 shop windows are in sight, all smaller than
  10,000 pixels, and one of them is drawn again in every frame. That is a whole pass of the scene for a picture of at
  most 97 by 97 dots. In a cloud container it takes 7 to 10 ms of the page's own 21 to 29, as much as the main
  picture. The old renderer has the same rhythm (`plan` in `src/renderer/glass.ts`).
- Of 740 draws in such a pass 710 are repeated from the list. The other 30: 11 have their turn to be checked, 4 are
  watched, 15 are carvings turned left to right.

## Worked

- `tests/marquetry/pieces.js` now has shapes turned left to right, and compares the pieces with what three.js draws by
  itself (0.09 % of the pixels are unlike). Before, a fault that both ways of choosing pieces share went unseen.

## Did not work

Both were timed on one open page, before and after in turn. Runs differ more from each other than these did.

- To repeat solid things that have a `renderOrder`, such as leaves: no more draws were repeated, and no time was won.
- To let the carvings turned left to right stand where all other groups do, so that they repeat too. Three.js only
  learns from the mesh which way round the triangles go. All 30 small scenes stayed the same to the byte, and 15
  instead of 30 groups were drawn one by one. The two passes together took 18.9 and 16.8 ms after, 16.7 and 18.0
  before. No gain that can be measured, so it is not in. Trap: `mesh.clone()` loses a `determinantAffine` that was
  set on its matrix, and the carvings turn inside out.

## Open

- What costs is the pass, not its last few draws. The next thing to try is fewer passes while walking, with no window
  that visibly lags. Each picture now waits up to 20 frames for its turn.
- Trees are set out twice in a frame in which a window mirrors one behind the visitor. At most 1.5 ms, estimated.
