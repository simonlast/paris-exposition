# Only what moves for the first time is drawn anew

27 December 2026 · Make trees and walking faster

Simon, 27 December 2026: "let's be ambitious and get things buttery smooth". On the Mac mini the bridge, once loaded, had two late pictures in six seconds, and in both the page's own work took 30 ms instead of 10.

## Found

Most of the scene is repeated from a recording, and only some 35 of 791 draws are made the usual way in a picture (`src/marquetry/again.ts`). When a number changed that had never changed before, nobody could say for which draws it holds. So in the next picture all 791 were made the usual way. In nine seconds on the bridge that happened two or three times: when the water first stirred, when a mirror was first used, when leaves first came within reach.

## Changed

Only the draws that have such a number at all are made the usual way in the next picture. If those are more than half, all are, as before.

Live page with this put in, walking on the bridge for nine seconds in a container:

|                                            | before | now |
| ------------------------------------------ | ------ | --- |
| pictures in which all is drawn anew        | 2 to 3 | 0   |
| most draws made the usual way in a picture | 791    | 42  |

A new test changes a number of 12 among 600 draws for the first time. Before, 600 were drawn the usual way in the next picture, now at most 39, and none is wrong once somebody has noticed.

## Open

- As before, it can take up to 64 pictures until a number that belongs to a few draws only is noticed the first time.
- The times on the Mac mini.
