# Each picture as it was drawn

30 December 2026 · Prove the new renderer is better

> You really regress something badly about looking around. It's really jittery.
>
> Simon, 30 December 2026, on release 55.82

Moved pictures (`src/app/moved.ts`) are off until they follow an uneven hand. `renderProbe.every = 2` still switches them on for a trial.

**What went wrong.** A picture is drawn for where the eye will be three or five turns of the screen later, told from the last two. What is shown may lie at most 0.02 rad beyond the last two pictures (`within`). A hand on a mouse is uneven: at 120 degrees a second the guess misses by more than that, so the view is held back and jumps with the next picture. A model with the page's own code, the angle shown against the angle asked for, worst twentieth of all turns:

| Speed of the hand | two turns a picture | three turns a picture |
| --- | --- | --- |
| 20 degrees a second | 0 | 0 |
| 120 | 1.1 to 2.1 degrees | 2.6 to 2.8 |
| 250 | 3.5 to 5.5 | 6.6 to 7.8 |

Some turns even step backwards. Rising by the wheel goes through the same limit.

**Why no check showed it.** They all turned at an even pace. From now on a turn with an uneven hand, and a rise with an uneven wheel, belong to the checks of each release: the angle and height in each picture shown against those asked for.

**What it costs.** Fewer turns of the screen show something new: before moved pictures it was 50 to 56 of 60 on the Mac mini, and about half on a laptop.
