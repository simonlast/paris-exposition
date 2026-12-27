# Readers always have work

26 December 2026 · Draw extreme detail everywhere efficiently

What the Mac mini measured with `leap.js` at Moser's garden, 55.6 with [the coarse before the fine](2026-12-26-the-coarse-before-the-fine.md): a return takes 1.1 s instead of 1.7. In those rows each picture took in 14 to 20 MB, no matter whether it took 20 ms or 57. So the limit was no longer how fast the readers are. It was that 512 steps are asked for with each picture and the next ones only with the next picture, while at Moser's a picture takes 40 ms.

- While more than 15 % of what is seen is far too rough, shapes go on to the card between pictures as well, 4 ms at a time with pauses, and new ones are asked for (`feedOn` in `src/marquetry/joined.ts`, `feed` in `store.ts`). What is needed is still only judged with a picture.
- A walk is not touched. `renderProbe.unfed = true` turns it off.

No frame of 222 is wrong while leaping about in the test scene. Not timed on the Mac mini yet.
