# Mirrors wait until a leap has landed

On the Mac mini the mirrors of windows and pools took 24 % of the page's time while the picture
after a leap was still rough, and what they lacked was fetched in between what the picture needed.

## Worked

- `landing()` of the joined scene tells whether the eye has leapt and its picture is still rough
  (`unfinished`, the same that puts the picture before its surroundings). Until then only a window
  that has no mirror yet gets one, one every six frames, and none is drawn again because finer
  pieces came. Pools wait altogether. Then all mirrors in sight are drawn once more.
- A photograph goes on as before, since it is drawn only once.

## Open

- The time on the Mac mini. The test in `tests/glass.test.mjs` only counts what is drawn.
