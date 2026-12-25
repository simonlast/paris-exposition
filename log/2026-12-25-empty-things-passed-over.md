# Empty things are passed over

Once joined drawing has taken over a shape, what it hung from stays in the scene, so that near and
far forms can still be chosen. Counted on 60 to 150 pictures of the last 1.8 km: the page went through 1,342
things for the main picture, about 1,000 of them such LODs, each measuring its distance to the eye
although `joined.ts` had just done it for them.

## Worked

- `onLayers.ts` gives a camera only what has something to draw beneath it, or chooses in a way of
  its own. 386 things instead of 1,342 for the main picture. As soon as something is hung anywhere
  beneath, it is back.

## Did not work

- The time saved doesn't show in a container: middle of 100 pictures, six times in turns, 44.7 ms as
  before and 43.5 now, while single runs differ by 6. On the Mac all of `projectObject` takes
  0.45 ms, so no more than that can be won. It is kept because it is simple, not because it is large.
- 160 of the 190 draws of the main picture are not joined: shop windows (58, all pictures of a frame
  together) and lamp panes (45) lead. Leaving either out saved under 1 ms of 7 when it was tried
  on 23 December, so they were not touched.
