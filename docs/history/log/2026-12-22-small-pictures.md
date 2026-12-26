# Pictures open small

22 December 2026 · Loading

## Worked

- A build now makes a small version, at most 256 dots wide, of every large picture and puts all 262 in one file of 3.2 MB (`tools/smallPictures.mjs`). The site opens with those. While the shaders are prepared it fetches in full what the opening view can show, and what it cannot judge. The rest comes when a visitor gets near enough to see more, those in view first (`src/renderer/keep.ts`).
- Nothing names any picture. The scene itself says where each one hangs and how large it can appear, so new pictures take part without being told.
- Pictures of late statues are now held by the same rule. Before, they stayed on the card in full for good.
- Compared with the version before from eight views, among them a jump into the Polish hall and one to the bridge: six are the same to within 4 of 255.

| Before the first picture, from the main gate | Before | Now |
|---|---|---|
| Downloaded, besides ready-made shapes | 117.3 MB | 99.3 MB |
| Picture files among them | 54.0 MB | 32.7 MB |
| Room made for pictures on the card | 1,142 MB | 668 MB |
| The same after visiting all eight views | 2,664 MB | 1,101 MB |

The last two rows count each picture as it is sent, also those that were let go again later.

## Did not work

- Halving a picture in plain loops with small arrays took 4.5 minutes for all of them. With flat arrays it takes 20 seconds, and nothing when no picture has changed.
- Counting every small difference as a fault. Tree edges at the gate differed in 4,000 pixels: the version before does the same once it has drawn twelve frames instead of one, because edges are steadied over several frames. And one window of the south esplanade differs between two visits of the same version.

## Open

- 73 to 94 pictures still come in full before the first picture. Most are read in ways that cannot be judged: uniforms, cut-out leaves, coordinates worked out in the shader.
- Shapes. The opening time on a Mac.
