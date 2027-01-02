# No dark ground after a jump

26 December 2026 · Draw extreme detail everywhere efficiently

After a jump to the grove the whole ground went dark for about 0.2 s, between 0.18 and 0.38 s after landing, and the big trunk had flat sides and stretched bark (film of the Mac mini, 55.17 and 55.19). In that moment each tree is the block it begins as, and the crisp shadows are drawn from it.

**What a crown's shadow needs is tiny.** Drawn from the sun in dots of 3 cm, for a shape of 42,000 triangles, whose own shadow covers 95 m²:

| Error left   | Triangles | Covers | Dots that differ | To load |
| ------------ | --------- | ------ | ---------------- | ------- |
| none         | 42,000    | 95 m²  |                  | 1.49 MB |
| 0.2 m        | 10,250    | 96 m²  | 19 %             | 0.48 MB |
| 0.3 m        | 1,340     | 91 m²  | 24 %             | 0.08 MB |
| 0.5 m        | 670       | 92 m²  | 28 %             | 0.04 MB |
| 0.8 m        | 20        | 184 m² | 100 %            |         |
| as it begins | 10        | 231 m² | 160 %            |         |

So the block turns into a crown with the first 40 kB, and all shadows of the fair's 23 trees need about 2 MB.

- **These steps come with the outlines**, before all others as the door opens, and stay (`userData.everywhere.outline`, 0.3 m). No crown throws the shadow of a block from then on, wherever one jumps.
- **The trees stay.** Once every shape has its outline, more of the same shapes comes quietly, after all that a view misses: shadows down to errors of 15 cm, trunks and boughs to be looked at down to 50 cm (`later`). The first trial had this too: the big trunk and the near trees were round and whole from the first picture, even 5 s after the door.

**Tried and dropped: the large map stands in** until the crisp one is good enough (d7cd1c32d). On the Mac mini, 5 s after the door, 58 % of the ground had another pattern at first, and at the limit of 2 s the circle opened onto shapes that were still blocks: dark from 2.18 to 2.85 s, worse than without. Most likely the steps that were missing stood last in line, as they came only after all outlines. At 40 s it was never dark, but the pattern changed at 1.3 s all over the ground.

**Watch for** the first half minute after the door, in case the trees that come make it less even. A crown at 0.3 m throws the right amount of shade with a quarter of the flecks elsewhere, and turns into the finest within the first half second.
