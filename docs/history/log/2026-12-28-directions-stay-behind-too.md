# Directions of surfaces are no longer sent twice

28 December 2026 · Open the scene faster as detail grows

- The recording of 55.48 shows 19 MB of finished shapes before the first picture, 9 MB before that release. One file of 12.7 MB held the directions of about 460 shapes, mostly flower beds, though they also lie in the pieces that are drawn.
- `packScene` rounds the directions of every shape to two bytes, and when the scene is joined they are written in groups of four. The build knew where a list came from for one such step only, so it took these for lists that nobody had cut, and sent them along. It now follows them to the first (`turned` in `src/marquetry/apart.ts`, `tools/libraryPage.js`).
- `packScene` rounds without being counted as somebody who needs the numbers, and on the page it passes over lists whose numbers stayed behind.
- Counted by running that step of the build with the cutting left out: 7.8 MB of finished shapes instead of 20.2. The build stops when they take more than 15 MB. It was 30.
