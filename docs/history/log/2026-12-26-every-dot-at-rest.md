# Every dot of the screen at rest

26 December 2026 · Draw extreme detail everywhere efficiently

Simon found the walk "very low res". The scene was drawn with 2.4 million dots at most, and never more than one and a half to a dot of the page. A 14-inch MacBook has 5.9 million, so 40 % of them were drawn and the browser stretched the picture. The Mac mini that times each release stands at a screen with one dot for each, so nobody saw it there. Found by the review of 26 December.

- 0.15 s after the last change of the view the scene is drawn with every dot, up to 8.3 million, as many as a 4K screen has (`src/renderer/dots.ts`). In motion all stays as it was. Comparisons do the same.
- A view at rest is only drawn again ten to thirty times a second, for clouds and water, so a longer picture shows nowhere.
- What is hidden is known from the picture before, whatever its size, so the change draws no more triangles. Test: `npm run test:renderer -- hard "more dots at rest"`.
- How fine shapes must be still goes by 1,300 rows, so stopping asks for no new shapes. Pictures of surfaces get finer where the card has room.

Not yet timed on a Retina screen: the first large picture after each stop makes new room on the card for everything of the size of the screen.

On the Mac mini every dot came 0.15 s after a stop, in one step and without a shift. But whoever pushed on against a wall counted as standing still: at Moser's garden 40 ms a picture instead of 25. A held key counts as moving now, whatever holds the eye.
