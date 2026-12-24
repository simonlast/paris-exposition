# One long frame in each visit

24 December 2026, `src/marquetry/keptBeside.ts`, `src/marquetry/kept.worker.ts`, `src/marquetry/store.ts`,

The Mac saw single frames of 180 to 333 ms, half a minute after opening, with two shaders and one way of
drawing made in them. No shader was missing. It was the page getting ready for the photographs.

## Worked

- Found by opening the live site in a container and writing down who asks for a shader module and when:
  after the first steps the page reads the second file of shaders (38 MB, 347 shaders) and puts all
  their texts together at once. Here that takes 264 to 282 ms in one go.
- A worker reads the file now and hands over one text at a time. The longest the page stands still is
  27 to 41 ms, the texts are the same, and they are all there after 3.3 seconds. Nobody waits for them.

## Open

- To be proven on the Mac: whether this was all of the 300 ms frames. Records of draws that are thrown
  away are another cause, which has a mend of its own.
- The first file of shaders is read the same way while the page opens, some 0.2 seconds.

## Files that cannot be read

- Worked: a piece of a shape that failed to come was asked for each second for ever, in silence. It waits
  1, 2, 4, 8 and then 15 seconds now, and the console says it once. After a line that dropped the detail
  is back within 15 seconds. `tests/marquetry/store.test.mjs` holds it.

## The first pool on the way

- The Mac then found the true cause of the frames of 130 to 150 ms at second 31: the first side of the first
  pool. The reading of the shaders above was not in them. The one frame of 267 ms was a pile-up of shapes
  sent, a pool's side, trees and shadows.
- Worked: `ready()` in `src/renderer/around.ts` draws an empty picture for a pool before the door opens, so
  the card has made its two shaders and their ways. A small scene with one pool, drawn in software: the
  longest step falls from 387 to 43 ms, and the finished pictures are the same to the last number.
- Worked: shapes were sent once for every camera of a picture, up to 8 MB each time. Now it is once a
  picture, with the eye's, and half as much if mirrors were drawn before it.
- A pool's side waits up to 12 pictures while more than 2 MB of shapes were sent with the last one.
- Open: times on the Mac, and whether detail comes later at Moser's garden, where a mirror is drawn in
  nearly every picture.
- `check:webgpu` seemed to hang. It drew 700 pictures to see a shadow's room given back after 600 without
  use. `renderProbe.rest` shortens that, and the test draws 40.
