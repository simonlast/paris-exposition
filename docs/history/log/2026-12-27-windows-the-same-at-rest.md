# Shop windows show the same at rest as in motion

27 December 2026 · Make trees and walking faster

Simon, 27 December 2026: "the loss in quality when you move vs stop is too noticeable right now". On the Mac mini's film of release 55.28 the row of shop windows on the bridge still went from 106 to 50 in brightness in one picture, 165 ms after the last step.

## Found

A window under 240 pixels shows a picture of the street that its neighbours share, one over 360 only a mirror of its own. Those pixels were the ones being drawn: 1248 rows in motion and 1964 at rest. A window 2.5 m across, 12 m away, has 237 in motion and 373 at rest. A row shares one large mirror, which counts from the first picture on. So the whole row changed at the moment when all dots of the screen came back.

## Changed

How large a window looks is counted for a picture 1000 pixels high, whatever is drawn (`counted` in `src/renderer/glass.ts`). The limits are 120 and 180, for silvered glass 18 and 36, which is what they were at rest on a MacBook. So in motion a window has the mirror that it will have at rest.

Logged on the live page with these numbers put in, walking north on the bridge from z 30: the row has its own mirror from the tenth picture on, before from the forty-ninth, and keeps it when one stops.

More windows have a mirror of their own in motion now. With the longer lag of large ones (see "Shop windows keep their mirrors for longer") it is still less work than before, walking at a Mac's pace:

|           | mirrors | in pictures | the page's work in a picture, in a container |
| --------- | ------- | ----------- | -------------------------------------------- |
| 55.28     | 101     | 157         | 45.0 ms                                      |
| with both | 62      | 164         | 42.3 ms                                      |

## Open

- The film on the Mac mini.
- Why the shared picture is so much brighter at a flat angle. It is taken 40 cm before the glass, so the pillar beside it most likely fills it on that side.
