# Shop windows keep their mirror while one walks

27 December 2026 · Make trees and walking faster

Simon, 27 December 2026: "the loss in quality when you move vs stop is too noticeable right now". On the bridge the shop windows showed a bright, smeared street while one walked, and turned dark and sharp on stopping: one window went from 107 to 47 in brightness.

## Found

Windows of middling size take turns: one mirror is drawn every four to eight pictures. A mirror counted as too old once it was 40 pixels off beside an edge. On a screen 1964 pixels high that is a quarter of a metre, which one walks in less than a fifth of a second. So each window faded towards its own mirror and away again before its next turn, and mostly showed the picture of the street that its neighbours share. When one stopped, all of them changed to their own.

Logged on the live page, bridge, walking north from z 30: the window at z 21 went 0.9, 0.1, 0.3, 0, 0.2, 0, 0.2, 0 and to 1 after the stop.

## Changed

A mirror now stays until the eye has gone half as far as the glass is away (`outlived` in `src/renderer/glass.ts`). It knows how far away everything in it is, so what it shows stays in place. The same walk with this line changed: that window goes from 0.9 to 1 and stays there.

Test street, 16 windows each with its own mirror, three metres of walking, root mean square against the true mirror of 255 over the whole picture:

|                              | walking along | walking across |
| ---------------------------- | ------------- | -------------- |
| shared picture of the street | 1.33 to 1.60  | 0.63 to 0.95   |
| before                       | 1.06 to 1.26  | 0.20 to 0.66   |
| now                          | 1.04 to 1.19  | 0.17 to 0.52   |

The number of mirrors drawn is the same, and no shader changed.

## Open

- Why the shared picture is so much brighter than the mirror on the bridge. Windows under 240 pixels still show it, also at rest. In the test street both are equally bright.
- The film and the times on the Mac mini.
