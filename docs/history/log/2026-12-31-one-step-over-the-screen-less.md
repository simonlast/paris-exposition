# One step over the whole screen less

31 December 2026

While one moves the scene has six tenths of the dots, and the picture is made of the four samples that each of them holds.
That took two steps over all 5.9 million dots of the screen: one laid the samples out as a larger picture (1.2 ms on the Mac
mini), the next one read that around each dot and steadied it with the pictures before (0.7 ms).

Now the steadying step takes the samples itself (`layingOut` in `src/renderer/steady.ts`), and what lies around a dot is told by
the same samples. Programs may read the samples of a picture for that: `sampler2DMS`, bound like the picture that holds their mean
(`src/marquetry/gl.ts`). The picture in between and the step that made it are gone.

Beside a view drawn sixteen times finer, turning by 0.6 and by 6 dots a picture (`tests/marquetry/endSteps.mjs`):

|           | Two steps   | One step    |
| --------- | ----------- | ----------- |
| Off by    | 4.93 / 4.91 | 4.46 / 4.44 |
| Flicker   | 4.52 / 6.67 | 4.34 / 6.05 |
| Sharpness | 0.39 / 0.42 | 0.41 / 0.45 |

Thin dark leaves before the sky keep more of their darkness. The time on the Mac mini is not measured yet.
