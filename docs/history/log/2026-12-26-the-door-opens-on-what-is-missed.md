# The door opens once nothing is missing, and the finest steps follow

26 December 2026 · Open the scene faster as detail grows

On a line of 100 Mbit/s the Mac mini let a new visitor to 54.1 walk after 31.2 s, and again after 18.2 s on the second visit. From its own disk it took 13 to 15 s and 9 s. So the line is the largest part of the wait.

- **Full pictures waited for the whole file of the first view**, 47 MB. What the eye misses most comes first in it, so they now begin after 14 MB and the rest comes beside and behind them (`most` in `src/marquetry/library.worker.ts`).
- **Whoever wants to walk waits 2.5 s for full pictures instead of 4**, and no longer for the last fine steps once no more than 2 % of what is seen is too rough.
- **The pictures of the way ahead** (2.4 MB for each step) come when somebody walks towards them, two in advance instead of four.
- **The file of the first view came anew on every visit.** That was a private window, which keeps little. With a profile on the disk the mini's second visit took 9.2 s and the file didn't come again. Large files, and those of places, now go to our own store (`src/marquetry/wholeFile.ts`), which does no harm and doesn't depend on how much room a browser gives one file.

Counted here at 100 Mbit/s without a card: 98 MB come before the first shapes of the view, then 14 and 17 MB of pictures: about 130 instead of 190 MB before the door. Not timed on a card yet.

The 98 MB are the next thing to cut: heads of all shapes 15, stored light 11, pictures of the way round 13, the ground's two pictures 10, wood of the trees 8, small versions of all pictures 5, scripts 9.

The two pictures of the ground (10 MB) now come at half their size first, in 1.3 MB beside the other small versions, and in full once the door is open (`sharpen` in `src/ground/textures.ts`). Held against each other layer by layer in a browser: the mean of each layer differs by 0.2 to 1.9 of 255. Not looked at yet on a card: whether the change shows, and how long the frame is in which the full ones go to the card.

## The gate's file in the form of a place's

Whoever built the first view's file wrote whole steps, 47 MB. In the form of the files of places (only the pieces that are drawn, each written alone) the same list takes 31 MB, and the first 7.5 of them give a complete picture. Full pictures begin after those and not after 14 MB, so `writeFirst`, `readFirst` and the reading by `lies` are gone.

A list that was made with other code is used now instead of failing the build. It may name a few steps too many or too few, and the page asks for what is missing by itself.

## What building waits for comes first

The street needs 29 MB, but began only once 51 to 59 MB had come, as everything was asked for at once and shared the line. Tried here with 33 Mbit/s, which is about 100 on the mini with its faster processor:

| Order                                                                                   | Street begins | Pavilions begin | Everything built | Files of the first view begin |
| --------------------------------------------------------------------------------------- | ------------- | --------------- | ---------------- | ----------------------------- |
| As it was                                                                               | 15.8 s        | 22.6 s          | 29.9 s           | 23.8 s                        |
| Only the street's files at first                                                        | 12.2          | 21.1            | 26.6             |                               |
| Those and the houses                                                                    | 13.5          | 22.2            | 28.4             | 30.2                          |
| Those and all that takes long to prepare; the trees (8 MB) next, then light and library | 13.9          | 20.9            | 26.7             | 25.9                          |

The last one stays. The second and third left the line idle while workers prepared houses, reliefs and cloth. One run each, so a second more or less means nothing.

The file of small pictures (6.9 MB) hands out each picture as soon as it is there, and the ground's, which are its largest and needed last, are at its end.

In such a trial the page also loads 2.6 MB of builders (`jobs-*.js`), because the stored shapes are older than the code and three beds are missing. A release has them all.

The first form of this kept the page from opening. `behind` handed what it had waited for to the function it was given, so the light of the walk took the trees for its list of places and failed. I had taken the missing stage in my own trial for the end of the time I had given it. **A trial of the opening counts only once it has reached the door.**
