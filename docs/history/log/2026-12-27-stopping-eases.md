# The finer picture comes in softly when one stops

27 December 2026 · Make trees and walking faster

Simon, 27 December 2026: "the loss in quality when you move vs stop is too noticeable right now", and that far trees change when one looks back at the bridge. The thread for near detail found that the trees are the same to the last dot. What changes is the number of dots: 0.15 s after the last step the screen's full number is drawn, and everything seen in motion was dropped for it at once.

## Changed

The picture before keeps its size when the number of dots changes, and is read as it was (`src/renderer/steady.ts`). So whoever stops sees the last moving picture turn into the full one, two thirds in 80 ms and nearly all in a quarter of a second. The same holds when one sets off, and when the number of dots changes on the way. No picture is drawn twice for it, and no shader changed.

Example garden, 40 % of the dots in motion, root mean square of 255 from one picture to the next after stopping:

|        | largest step | dots that change by over 16 in it |
| ------ | ------------ | --------------------------------- |
| before | 15.0         | 21 %                              |
| now    | 4.3          | 1.3 %, then under 0.1 %           |

After 0.2 s it is within 1.7 of the full picture, and at the end the same.

## Open

- Whether it looks like a slow focusing on the Mac mini's film.
