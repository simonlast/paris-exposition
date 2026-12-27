# After a jump the shadows are drawn again sooner

26 December 2026 · Open the scene faster as detail grows

- **Seen** by the Mac mini's films of 55.15: after a jump to the entrance a long dark wedge lies across the road from 0.3 to 1.1 s, where the
  leaves' shadow belongs.
- **Read in the code, not measured:** the sun's map is drawn at once from what is there, and again when the first finer shapes have
  come. After that it waited for 120 pictures of any camera, mirrors included, while more was on its way: close to a second. What came
  in between lay on the card unused.
- **Now** (`recast` in `src/marquetry/joined.ts`): in the first 300 of these pictures after a jump the pause is 15. The map is drawn in four parts, one with each
  picture, so each round is through before the next begins.
- That the eye goes before the sun after a jump is older (the-eye-first). The rule of the opening
  (the-eye-opens-the-door) ends when the door opens.
