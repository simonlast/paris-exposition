# A shorter check before a release

22 December 2026 · Publishing

## Worked
- Chrome on a hosted Linux machine took 25 to 38 seconds for each frame after opening. With `--use-angle=swiftshader` most take 2 to 4 (three machines each way).
- Most of a walk is the opening, so the places are now spread over four walks side by side, and only the first comes in through the poster. Lost workers have their own check.
- A timing on a Mac that is running for main now finishes. Only the newest release waits behind it.
- The worker check opens the scene twice. On a hosted machine it lost 113 seconds between the two, waiting for the first page to answer. Now that page reports by itself and is closed: 2:44 instead of 3:17 here, where the wait is short.

## Did not work
- The flag alone: the two walks still took six minutes, because the first picture waits for the finishes of the whole fair.
- Drawing the worker check smaller, 480 by 300: it opened no sooner. Opening took 59 to 66 seconds here at either size.
- A 90 second limit on opening in the worker check. Hosted machines differ about twofold, and a slow one ran past it. It now waits as long as the walks do.

## Open
- A visitor's machine prepares the same finishes after the first frame.
