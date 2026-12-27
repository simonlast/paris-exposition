# Stray triangles from the rest of a division

Pictures of the whole fair showed one long triangle now and then: an orange plank over the esplanade, a dark beam, a slab across the sky. Each time another one, and mostly where little was left out.

## Worked

- **Cause.** `naga` writes `a % b` for numbers with a sign as `a - floor(float(a) / float(b)) * b`. From 12 to 17 million on, depending on how the card divides, the last corner of a block of 48 came out as -1 and so belonged to the block before. That is reached at some 262,000 blocks, or about 4 million triangles drawn bare.
- **Not on the site.** Only the lists of blocks (fe2a67d65) count so far, and they have not been released. The other places in `src` that take a rest of numbers with a sign count copies, dots or corners of one shape. By reading them none seems to come near such numbers, but that was not measured.
- **Mend.** `remainders` in `glsl.ts` writes every such rest in whole numbers. The bare draw counts without a sign.
- **Test.** The small scenes were far too small to see it. `check:webgpu` now begins its lists at block 400,000 (`listsFrom` in `switches.ts`). Without the mend, lists from block 300,000 and from 480,000 gave 0.17 to 2.08 % of differing dots in the four scenes of pieces. With it, from 400,000, they give 0.01 to 0.04 %, as lists from 0 do.
- **In the fair:** the esplanade is clean, also with 15.4 million triangles drawn bare, where they were seen before.
- **Ruled out on the way:** damaged shapes on the card (46,291 pieces compared with their files, all the same), and large numbers rounded between a corner and its dots (exact up to 70 million).

Shaders change, so `tools/shade` has to be made anew.
