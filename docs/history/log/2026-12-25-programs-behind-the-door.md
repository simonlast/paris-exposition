# The door waits only for the programs that show

25 December 2026 · Open the scene faster as detail grows

On a computer that has never seen them, the card's programs take most of a first visit: 291 of them, 121 s of work on all cores of the Mac mini, about 6 s of waiting. Asking for them sooner or for more at once gained nothing there. But the page draws every surface of the fair, and the card then finds that many have nothing in view.

- `tools/behind.json` names the programs that put nothing on the screen at the gate, soonest needed first. The build moves them to the end of the file of shaders (`tools/door.mjs`) and says how many the door waits for.
- The page makes the others behind the open door, four at a time. A joined group whose program is still coming is left out of the picture, and is asked for again in the next (`waits` in `src/marquetry/gl.ts`).
- So is all else that goes into the picture of the eye. What is drawn with one sample a dot is never left out, as it may be drawn only once, such as the light of the sky.
- The Mac mini counted for each of the 260 programs of 54.1 whether it shows at the gate, after a turn, on the first 20 m, or only before one can walk. 99 of them (41 of 120 s) show nothing while one stands there. 79 of these (38 s) may wait. First come the 23 that show once one moves, then the 19 that showed only in the first pictures, then the 37 that showed nothing.
- Once all are there, shadows, pools and windows are drawn once more, if anything was left out. Photographs wait until then.
- A program that changed has another mark, so the door waits for it. An old list costs time and never a surface at the gate.

The numbers of the list are from 54.1. When a shader changes, count again on a Mac, or the door waits for all that changed. In a container nothing of this can be timed: software makes one program a second, and it knows most of them by other names.

The mini timed the first attempt (c25d36abc) three times with programs macOS has never seen: one walks after 15.6 s instead of 17.5, and nothing was missing. The programs were ready 2.8 s sooner, but the first view took 3.7 s instead of 2.7, as the others were made meanwhile. So now the card is only asked for them once one can walk. That is 14.96 s in each of three visits, against 17.7 for 54.1, and the first view takes 2.85 s again. After a quick half turn everything is there.

In the picture in which the door opens the page still stood still for 83 to 100 ms. So the first program is asked for ten pictures later, and then one more at a time, 150 ms apart, up to four. Whether that parts the two is not timed yet.

Making first what a draw was left out for is no better order than the list's: the page also draws much that then shows nothing, and that would go before what shows when one turns.
