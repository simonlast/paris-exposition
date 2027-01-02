# Leaves keep their outline from step to step

27 December 2026 · Stop surfaces changing shade while walking

## Found

`tools/jumps.mjs` in Moser's garden: three metres from the clipped yew its leaves changed part by part, from bright specks to larger, darker leaves. Yews and elms share a leaf (`leafShape` in `src/plants/crownNumbers.ts`, species 1). Close by it is oval with a point. From 12 metres on, or 3 for a yew, as its leaves are smaller, each was one triangle with its broad end outwards.

## Mended

The triangle now has its foot by the stalk and its point outwards, and as many leaflets as the near leaf. One tree was drawn alone with both shapes from the same place. Difference between patches of 9 dots, of 255:

| | before | now |
|---|---|---|
| Yew, first step (12 m for a large tree) | 7.5 | 2.9 |
| Elm, first step | 8.2 | 5.3 |
| Yew, second step (20 m) | 3.0 | 3.3 |
| Elm, second step | 5.7 | 5.7 |

Chestnuts and locusts are between 2.3 and 5.8 at both steps and stay as they are.

It costs two more triangles for each elm or yew leaf between 12 and 20 metres. Five leaflets would cost nothing more, but leave 4.6 and 6.7 at the first step.
