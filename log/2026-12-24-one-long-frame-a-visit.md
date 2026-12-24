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
