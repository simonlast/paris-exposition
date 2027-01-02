# Straight onto the page

29 December 2026 · Make trees and walking faster

Every picture was drawn into a picture of its own first, with a depth beside it that nobody used, and then copied dot for dot onto the page. No measurement named that copy. Since the page keeps its full size in motion, it takes 5.9 million dots each time, where it took 2.4.

Now the last step of a walk's picture goes right onto the page (`straight` in `src/marquetry/gl.ts`, used in `src/renderer/contact.ts`). The page has its highest row first, unlike every other picture, so that step draws upside down. Two pictures of the page's size, 48 MB together, are no longer made at all.

- Whoever wants to read a picture calls `readable()` first, as `tools/newWayPage.js` does. Then all is as before. What only looks at the page, such as a screenshot, needs nothing.
- It has to be the only thing drawn to the page. All else in the fair goes into pictures of its own.

In the test garden both ways show the same: brightness 158.48 and 158.48 of 255, .1 to .2 apart on average, as two runs of the same way are. Card time: open, only the Mac mini can tell.

Two steps that fill a whole picture, the smaller sizes of the scene and its depth with one sample a dot, first fetched what they then painted over. They no longer do.
