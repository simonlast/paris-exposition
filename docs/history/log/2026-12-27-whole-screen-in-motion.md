# The whole screen in motion, from the four samples in each dot

27 December 2026 · Make trees and walking faster

Simon, 27 December 2026: "the loss in quality when you move vs stop is too noticeable right now".

## What changed when one stopped

- In motion 2.4 million dots were drawn, 40 % of a 14-inch MacBook's. The page itself got that small, and the browser stretched it over the screen, which softens everything.
- 0.15 s after the last step the page took on its full size. That dropped the pictures before, so the change came all at once.

## Built

- The page keeps the size it has at rest. Only the scene is drawn with fewer dots in motion (`share` in `src/renderer/contact.ts`).
- Each of those dots already held four samples that lie apart, and they were averaged. Now the full picture is made of them (`stretch` in `src/marquetry/gl.ts`): 9.6 million samples for the 5.9 million dots of the screen. Every picture is clean by itself, nothing is taken from the ones before for it.
- The steadying and the film work in the dots of the screen. So what was seen in motion stays when one stops, and the finer picture comes in over about four pictures.

Example garden with a railing, 1.57 dots of the screen to one drawn, walking, held against a picture twice as fine as the screen:

|                                  | difference | fine contrast |
| -------------------------------- | ---------- | ------------- |
| before, stretched by the browser | 13.6       | 14.2          |
| now, made of the samples         | 12.2       | 21.3          |
| at rest                          | 10.6       | 29.7          |
| first picture after stopping     | 9.6        | 24.5          |

These numbers may be a little off. The test page chose its pieces twice in each picture, which made the stretched version lose plants. The live page chooses once.

A sample reaches 0.88 of a dot of the scene far. With less, level edges had a fine dotted line.

## How many dots, by the card's own time

Simon, the same night, at two places: "frame rate right here moving is bad". On the Mac mini both were nearly in time. But a machine that is slower or warm had nothing to give: 2.4 million dots were the least. More were tried after each good walk, and given up after a dozen late pictures.

- `src/marquetry/clock.ts`: the card notes when it begins a picture and when it ends it. What overlaps the picture before isn't counted twice.
- `stagesOf` in `src/renderer/dots.ts` chooses between 1.6 and 8.3 million by that. Down when the card needs over 15 ms and more than one picture in ten is late, by as many steps as it takes. Up when the next step would still leave it under 13.5 ms. If only the page is late nothing changes, as fewer dots wouldn't help.
- With 1.6 million the picture is as near to the fine one as 2.4 million were when stretched (13.9 and 13.6), and has more fine contrast (17.7 and 14.2).

## Tried and left out

- A better curve for stretching (Catmull-Rom), with and without sharpening: no nearer to the fine picture than the browser's.

## Open

- What it costs on the Mac mini: two steps after the scene now run over all dots of the screen in motion.
- Colours of surfaces are still read as coarsely as the fewer dots ask for. Reading them finer may bring motion nearer still.
