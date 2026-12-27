# Shapes take the same small share of every picture, also after a jump

27 December 2026 · Open the scene faster as detail grows

Simon, 27 December 2026: "with no loading jitter". After a jump up to 28 MB of shapes went to the card in one picture, and up to 14 ms of the page's time, because a rough picture was thought worse than a late one. Pictures of 106 to 206 ms were measured there.

## Changed

- A picture takes in at most 4 MB of shapes and stops 10 ms after it began, also right after a jump and for two seconds after the last rough picture. Between pictures it goes on only while the next one is not due (`joined.ts`). Only who has stood still for longer gives more.
- No more than 12 MB lie before the card at a time, it was 48.
- The list for shapes drawn one by one (`shows.ts`) has room for 32 million corners from the first picture on. The avenue needs 26, and made its 128 MB in the first picture after a jump.

`renderProbe.untimed` gives the old way for all but the last, to time them against each other in one build.

## Checked

Four jumps in the small test park with files 2 to 10 pictures late (`jumps into what is new`, a new case of `check:motion`): 1,668 rough pieces over 101 pictures, 1,648 the old way, and no wrong dot in either. So nothing stays rough longer there. The times have to come from the Mac mini.
