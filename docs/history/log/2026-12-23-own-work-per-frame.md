# Less of our own work in each frame of the new renderer

23 December 2026 · Marquetry, `?gpu&core=new`

## Worked

- Whether a thing is visible was asked for each of thousands of things, with all it hangs from, for every camera in every frame. Now `visible` and the mask of the layers tell when they are given another value, and only what hangs on them is looked at again (`src/renderer/roster.ts`).
- A repeated draw is compared with what it was in some hundred names. The names have numbers now, values are compared where they lie, and only what changed is written down, in one list that is used again. The values that go to the card lie in one list too, so nothing is put together for each frame.
- At Cours-la-Reine half of our work went to mirrors in shop windows (20 of 38 ms in software), as each large one was drawn again in every frame while the eye turned. What stands behind the glass only depends on where the eye is. A window now keeps its picture while the eye turns by less than 0.12 radians, draws a little past the edge of the screen meanwhile, and is made sharp once the eye rests (`src/renderer/glass.ts`). In a test turn of half a radian it is drawn at most 9 times instead of 41. Small windows, about 60 at Cours-la-Reine and most of them 30 pixels wide, took turns for ever, two in each frame. Now one is drawn only when what stands opposite can have shifted by a quarter of a pixel since, which a turn alone never does, and while walking one has its turn in a frame, the most wrong first.
- Trees and beds are looked through only when the view has changed. On a walk a bed is asked only once the visitor has gone as far as its nearest limit (`tests/beds.test.mjs` compares 900 steps with beds that are always asked).
- Three shows the first level of every set and hides it again on the way to the right one: 2,400 changes in each frame that were none. `src/renderer/levels.ts` finds the same level and touches only what changes.
- Three looks at every child of the scene for every picture. A mirror gets a list without the thousand that are on none of its layers (`src/renderer/onLayers.ts`).
- Lists of repeated draws were checked again whenever any picture was made or freed, such as the target of a small window. Now only when it is one that a list holds.
- One in 64 of the repeated draws has its turn in a frame, not one in 32. A number that nobody announced may be old for that many frames.
- From the air 305 of the 443 things that three draws one by one were shop windows, each a plane of its own with a mirror of its own, though nearly all are under 5 pixels wide and show plain daylight. Those now go out together, one draw for each of 15 shapes (`glints` in `src/renderer/glass.ts`). Only where the visitor stands decides which they are. In software, before and after on the map: 34.8 and 18.7 ms turning, 31.2 and 19.9 gliding, 10.6 and 7.1 at rest. In runs of their own, so take only the size of it.
- In the garden, beds were looked at again whenever the eye turned: the zoom was worked out from two slanted planes, and rounding made it another number each time. On the mini `advance` took 4.2 of 9.7 ms there. It now has to change by a millionth. How trees rest while only the head turns was written too, but release 38 chooses leaves cluster by cluster, so that was left out at the join. Their cost while turning is open.
- When the card is full, what may go was looked for among all steps on it at once, each time the card told what it uses. Now the line is walked only as far as room is needed.

## Found beside it

- In the new renderer plants stood in their own rough shadow. The 5 cm that keep them clear of it were a `#define` in `src/bedding.ts`, but the shadow code goes in front and had used its default by then. WebGL refuses a name that is given another meaning, so the beds did not draw at all in the old renderer. Our own preprocessor let it pass, and now refuses it too.

## Did not work

- Going through all objects once for each picture, only to see whether `visible` had changed: 2.6 ms, slower than what it replaced. Reading a property of ten thousand scattered objects is the cost, not what is done with it.
- Keeping a window's picture by the size of its panes alone: a pane that runs out of the screen never fitted, so it was drawn every time. The pane is cut at the edges of the screen first.
- One in 128 draws a frame: what moves alone was drawn wrong for up to two seconds.
- Keeping the numbers of draws that three makes one by one (panes, lamps, stained glass, flags: 264 at Cours-la-Reine, 5 of 8 ms at rest) and filling in only what the camera changes. It drew the same in a test film of 260 frames, and in the fair every kept draw had the numbers it would have anew. 252 of 264 were kept, but the draws only went from 7.9 to 7.1 ms on the slow machine, of 15 for the frame. Seeing that nothing changed and telling the card what to bind cost nearly as much as three does. Taken out again: too little for 700 lines that may show something old. What would help is fewer such draws, not cheaper ones.
- Before drawing panes together we left each kind out at Cours-la-Reine, to see what could be won at most. On the slow machine a frame at rest took 7.3 ms with everything, 6.7 without any street lamp or other plain pane and 6.5 without any shop window (the quickest eighth of the frames; the page was not quite clean, see below). So not worth it.
- Such a test must not hide joined groups: their kept lists then went out of use for good on that page. Part of the cause was a real fault, mended here: when a watched draw did not come, every other draw that had changed was held to go its own way for 600 frames. It hardly touches a visitor, as joined groups are always drawn, but it also struck the first draws after opening.
- While walking, by function, of 28 ms: the main picture 13, window mirrors 10, trees and beds 3, the crowd and what it hides behind 1.5. Trees also send some 20 small tables at each step. Nothing single is large any more, so the next step waits for the Mac mini's own list.

## Open

- The times. They are measured before and after on the Mac mini, and belong here.
