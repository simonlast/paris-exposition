# The door opens once nothing is missing, and the finest steps follow

26 December 2026 · Open the scene faster as detail grows

On a line of 100 Mbit/s the Mac mini let a new visitor to 54.1 walk after 31.2 s, and again after 18.2 s on the second visit. From its own disk it took 13 to 15 s and 9 s. So the line is the largest part of the wait.

- **Full pictures waited for the whole file of the first view**, 47 MB. What the eye misses most comes first in it, so they now begin after 14 MB and the rest comes beside and behind them (`most` in `src/marquetry/library.worker.ts`).
- **Whoever wants to walk waits 2.5 s for full pictures instead of 4**, and no longer for the last fine steps once no more than 2 % of what is seen is too rough.
- **The pictures of the way ahead** (2.4 MB for each step) come when somebody walks towards them, two in advance instead of four.
- **The file of the first view came anew on every visit.** A browser keeps no file that would take more than an eighth of its store, about 40 MB. Such files, and those of places, now go to our own store (`src/marquetry/wholeFile.ts`).

Counted here at 100 Mbit/s without a card: 98 MB come before the first shapes of the view, then 14 and 17 MB of pictures: about 130 instead of 190 MB before the door. Not timed on a card yet.

The 98 MB are the next thing to cut: heads of all shapes 15, stored light 11, pictures of the way round 13, the ground's two pictures 10, wood of the trees 8, small versions of all pictures 5, scripts 9.

The two pictures of the ground (10 MB) now come at half their size first, in 1.3 MB beside the other small versions, and in full once the door is open (`sharpen` in `src/ground/textures.ts`). Held against each other layer by layer in a browser: the mean of each layer differs by 0.2 to 1.9 of 255. Not looked at yet on a card: whether the change shows, and how long the frame is in which the full ones go to the card.
