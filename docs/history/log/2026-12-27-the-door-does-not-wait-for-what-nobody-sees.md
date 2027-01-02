# The door does not wait for what nobody sees

27 December 2026 · Open the scene faster as detail grows

A first visit took 17.5 s in 55.33, after 16.9 s in 55.32. The Mac mini wrote down every request and stage of one visit each (`proof/first-visit/visit-5532.json` and `visit-5533.json`).

## Read

- Up to 14.9 s both are the same but for 0.05 s. Shapes in motion get a smaller share and the view of a second ahead is asked for only behind the door, so neither was the cause, though both had been suspected.
- Four surface pictures (oak, foliage, a stucco arm, sprays, 1.9 MB) were asked for at 15.7 s. They hang on things that are made after the first look at all pictures. Since pictures are judged by where they show, these were fetched at once in place of behind the door. The surroundings took 0.85 s for 0.66 s.
- As the door opens, mirrors, the sun's map and all that is behind one ask together: 95 pieces, 5.4 MB, 0.7 s of the line. The pictures of the way in still hang before the scene at that moment and fade in a quarter of a second. In both visits they were gone just as the last of those pieces came: 0.45 s after the last stage in 55.32, 0.8 s in 55.33.

## Changed

- A picture that is made later stays small until the first view has its shapes (`shapesFirst` in `src/app/world.ts`). It is done there and not in `keep.ts`, as a change of that file has all shapes cut anew.
- That wave starts 0.4 s after the door, when the pictures have faded, or as soon as somebody moves (`shows` there). Until then shapes for the first view go on coming with all the room there is, as nobody sees a late picture.

## Not measured

How long a first visit takes now has to come from the Mac mini. Why the fading seems to wait for the line is not known; that both ended together is read off two visits.
