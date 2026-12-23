# Comparisons get their pictures in full

23 December 2026 · Open the scene faster as detail grows

Simon opened A47172 and its paintings stayed blurred until "Go here" and a walk up to them.

- **Cause:** pictures open small and the full one is fetched when the view needs it
  (`src/renderer/keep.ts`). The view was judged rightly, by the camera of the comparison. But
  a comparison is drawn only when something asks for it, and the loader asks while a frame is
  drawn. `src/main.ts` forgot what was asked during a frame. A walk draws all the time, so
  there nobody noticed.
- **Worked:** a request made while a frame is drawn now leads to another one. Once nothing is
  lacking, the comparison rests again.
- **Worked:** zooming into a comparison is judged anew. Before, only a new place was.
- **Tests:** `tests/smallPictures.test.mjs` draws a still view only when asked, near and zoomed,
  and `npm run check:quick` counts the frames of a comparison.
- Good to know: tools that draw comparisons over and over never showed this. Click a photograph
  open in a built copy, and wait without touching anything.
