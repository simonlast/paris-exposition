# A shorter check before a release

22 December 2026 · Publishing

## Worked
- Chrome on a hosted Linux machine took 25 to 38 seconds for each frame after opening. With `--use-angle=swiftshader` most take 2 to 4 (three machines each way).
- Most of a walk is the opening, so the places are now spread over four walks side by side, and only the first comes in through the poster. Lost workers have their own check.
- A timing on a Mac that is running for main now finishes. Only the newest release waits behind it.

## Did not work
- The flag alone: the two walks still took six minutes, because the first picture waits for the finishes of the whole fair.
- Drawing the worker check smaller, 480 by 300: it opened no sooner. Opening took 59 to 66 seconds here at either size.
- A 90 second limit on opening in the worker check. Hosted machines differ about twofold, and a slow one ran past it. It now waits as long as the walks do.
- Closing the first page of the worker check at once, for its second visit. It went from 5:41 to 5:13 on hosted machines. The browser is still busy for 99 seconds before the second page opens, against 113 before.

## Open
- A visitor's machine prepares the same finishes after the first frame.
