# A log that outlives a crash, 29 December

Simon's laptop lost its graphics card and nobody could say why. The page now keeps a log in the browser's own storage (`src/app/logbook.ts`), and `log.html` shows it as plain text. That page needs no graphics card, so it also opens when the fair does not. Nothing is sent anywhere.

- For each visit: when the version was published, browser, card and its limits, computer, window, how the page was opened, and whether the visit before ended without a goodbye.
- Each second, for the last two minutes: pictures and the longest wait between two, how long the card takes to answer, what it holds by kind, what was sent to it, programs made and waiting, memory of the page, dots of the picture, and where the visitor stands.
- At once: the card lost, with reason, message and what it held; what the card refuses, each text once; warnings and errors; jumps; a page that stood still for half a second or more.
- Six visits stay, those that fell longest, or a row of reloads would push out the crash that began it.

The card is watched from outside, by what is asked of it, so the renderer and its shaders are untouched. What the card holds is the sum of what was asked for and not given back. What the browser adds for itself, such as compiled programs, is not in it. A refused picture counts as held.

Tested by ending the browser's card process twice: both falls stand in the log with their last seconds. Chrome no longer opens `chrome://gpucrash` from a script, so the test ends the process that `SystemInfo.getProcessInfo` names.

It goes live with release 55.69, on top of the smaller store and the poster that stays.
