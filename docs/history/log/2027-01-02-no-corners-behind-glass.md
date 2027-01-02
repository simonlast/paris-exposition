# No shade of corners on what a pane mirrors

2 January 2027. The shade in corners (`src/renderer/hollows.ts`) goes by the depth of the picture. Clear glass tells none, so the folds of the curtain behind a shop window lay as dark stripes over the sky that it mirrors.

- **First try, out again:** glass wrote its depth. The eye knows the sky by its depth too (`spotSeen`), took the pane for land and opened up to twice as far: a view through a window under a roof became a quarter brighter (-129.8, 134.1, yaw 340.7, pitch 28.7), and the sun's glare would have gone out behind a pane.
- **Not by how much of a dot the glass covers:** the mirrored sky is many times brighter than the curtain, so a share of 8 % of the dot can be most of its light. And the picture has no fourth number to keep a share in: it packs its colour into 32 bits.
- **Now:** `seenThrough` in `hollows.ts`. All panes are drawn once more into the small picture of that shade, which then holds none wherever a pane stands before what was found. It is one draw of some hundred rectangles at half the dots. The picture's depth, the eye and the sun stay as they were, and no order of panes matters.
- What stands behind clear glass has no such fine shade, as before this step came in.
- Tests: behind a pane all light is left, a pane behind the wall changes nothing (`npm run test:mirrors`), and glass stays out of the depth (`tests/reflections.test.mjs`).
- Special cases: none out. In: the list of panes for this one step.
