# Shop windows keep their mirrors for longer while one walks

27 December 2026 · Make trees and walking faster

On the bridge 71 to 89 of 100 pictures came in time while walking, at the entrance 97 to 100. Counted on the live page with a pretend card: over 15 m of the bridge the windows' mirrors were drawn 148 times, each a pass through the fair. On the entrance's walk, the avenue, at Moser's garden and at Lalique's fountain none was drawn.

## Why

- A large window was judged by the step seen in its nearest pane and by the glare of its farthest, which gets the slanted look. Together they allowed one pixel, so along a row it was drawn anew in every picture.
- The pixels counted were the screen's. With two dots a point the same gap counted twice.

## Changed

`lags` in `src/renderer/glass.ts` judges each pane by its own distance and its own glare, in pixels of a picture 1000 high. Two may be missing where the glass sends back all light, eight in clear glass seen head-on.

Walking 1.3 m past a made-up row of clear windows, in 40 steps, 945 pixels high, against true mirrors in every step:

| Look          | drawn before | drawn now | root mean square now, of 255 | dots off by over 6 at worst |
| ------------- | ------------ | --------- | ---------------------------- | --------------------------- |
| along the row | 40           | 13        | 0.23                         | 0.07 %                      |
| aslant        | 40           | 13        | 0.41                         | 0.24 %                      |
| at the panes  | 13           | 13        | 0.50                         | 0.38 %, as before           |

## Open

- Card time on the Mac mini, and a look at the bridge's windows on film.
- To draw none at all while walking: two pictures a window from either side of where one is, taken ahead a part at a time. What one can't see the other does.
