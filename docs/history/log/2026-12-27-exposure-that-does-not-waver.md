# An exposure that does not waver under trees

27 December 2026 · Stop surfaces changing shade while walking

Simon, 27 December 2026: "there's some bad jittering on the plant pots where they change shade a lot ... we need to eliminate this sort of bug and get our rendering extremely smooth and lifelike".

## Found

`tools/jumps.mjs` walked the Provence court (A46192S) in steps of ten centimetres. Hundreds of places on the ground jumped at the same step, all by about 8 of 255. The shade went 88, 92, 96, 86: not a surface, but the exposure of the whole picture. The ochre house (A45553) did the same.

The rule read 96 spots of the frame. A spot was left out as soon as one of its four depth points met the sky, which under trees changes at every step. The brightest parts were one single spot in the order of all, which jumps from one to the next. The rule worked out again from the pictures of the walk gives the same ups and downs as the picture shows.

## Mended

`lookExposures` in `src/light/look.ts` reads 384 spots, counts each by how little sky it holds, and reads the brightest parts from a histogram of 32 soft steps. What is hardly off, the eye makes up for in 1.5 seconds and not in .3. How far the rule wavers from step to step, worked out from the same pictures, in parts of a hundred, before and after:

| Walk | whole frame | most | where one looks | most |
| --- | --- | --- | --- | --- |
| Provence court | 5.4, 2.5 | 16.9, 5.9 | 5.0, 1.4 | 16.0, 4.4 |
| Ochre house | 5.3, 1.1 | 14.9, 2.6 | 3.2, 0.7 | 12.2, 1.2 |
| Moser's garden | 5.9, 1.6 | 16.0, 4.6 | 2.6, 0.9 | 5.9, 2.4 |
| Bridge | 1.1, 0.6 | 2.7, 1.0 | 0.6, 0.3 | 1.4, 0.7 |

The mean exposure stays within six parts in a hundred of what it was.

It also reads every spot once for both rules, where the frame was read and its spots were compared 96 times 96 twice over.

## Rule

What is measured from the picture must change little when the picture changes little: shares and soft steps, never in or out, never the one at a place in an order.
