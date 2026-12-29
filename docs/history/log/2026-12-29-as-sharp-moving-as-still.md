# As sharp moving as still

29 December 2026 · Make trees and walking faster

Simon, 29 December: "when you turn and turn back it loses then regains detail." On the Mac mini nothing was unloaded. In motion the picture had 2.4 of the screen's 5.9 million dots and kept 30 to 50 percent of its fine detail, at all five places measured. It had it back 0.3 to 0.5 s after stopping.

## Changed

- The picture always has every dot of the screen. The scene is drawn with as many as before in motion, and each of those holds four samples that lie apart. Together they are more than the screen has dots.
- One picture alone still leaves gaps. The fair stands still, so where a dot was in the picture before is known to a fraction of a dot, at any speed. Each dot adds a quarter of the new picture to what the ones before have shown, less where no new sample lies near. Until now anything that moved faster than seven dots a picture began from nothing each time (`src/renderer/steady.ts`).
- Whoever stops keeps what was gathered until all dots are drawn, then the full picture comes in over a quarter of a second, and what the moving picture was sharpened goes in step with it. The page no longer changes its size on starting and stopping.
- The contact shade, the small shadows of far fronts and the nearest depth around are found once for each dot of the scene (`calming` in `src/renderer/contact.ts`), and the wide veil of light at an eighth of it. That is from a version of 27 December that was never timed. About 35 reads are left for a dot of the screen where there were 95.

- What a dot's surroundings show is told by four looks between the dots in place of eight, and which way an edge runs by five in place of nine. Same picture, nine reads fewer.
- The scene is drawn with 2.1 million dots in motion, for 2.4. As earlier pictures fill in, the contrast is .95 to .98 of the view at rest. With 1.6 million thin posts get rough.

## Measured

Example garden, 800 x 500 dots, turning by 16 dots a picture. "Off" is the difference to a picture drawn twice as fine, of 255. "Detail" is the contrast between neighbouring dots against the view at rest, "true" the part of it that is the same detail.

|                                  | off  | detail | true |
| -------------------------------- | ---- | ------ | ---- |
| at rest                          | 9.3  | 1      | 1    |
| live, in motion                  | 12.6 | .42    | .14  |
| the samples of one picture alone | 15.4 | 1.26   | .57  |
| now, in motion                   | 11.9 | 1.02   | .55  |

It is about the same at 5, 16 and 40 dots a picture. After stopping the detail stays between .99 and 1.08.

## Open

- What it costs on the Mac mini.
- Water, flags and leaves in the wind move by themselves. What the surroundings of a dot don't show is thrown away, as before.
