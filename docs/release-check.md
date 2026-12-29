# The release check

One command says whether a version may go live beside the one that is. It runs by itself on the Mac mini and ends in YES, or in NO with the reasons.

    npm run check:release -- --made=dist --live=https://simonlast.org/paris-exposition/

Give it two folders with builds, or addresses. On the Mac mini give the addresses of its two servers, since a plain folder lacks the files of the stored light. Doors compare fairly only if both come from the same place, so build the live commit too. `--only=visits,film,pace` runs a part of it, `--places=moser,flight` fewer places.

## What it looks at

1. **The setting.** The same sum is worked out in the page and in the program, before and after everything. If the page takes over 1.6 times as long, or an empty page gets under 50 pictures a second, nothing can be said and it ends with 2. On 29 December a whole afternoon of numbers was spoilt because the screen was locked and the browser ran on slow cores.
2. **Visits.** Three new visitors with two reloads each, and two for live. A no: any error or warning of the card, a page that stops, says it can't go on or starts again by itself, a black picture, somebody who can't walk behind the door, or a door a tenth and 0.3 s later than live (the middle of all visits).
3. **Film.** [flashes.mjs](../tools/proof/flashes.mjs) walks from the gate, looks behind and back, and leaps to five places. Each picture is held against the finished one from the same spot. What is missing, or has another shape, shadow or light, counts. What only lacks sharpness doesn't. A no: a quarter more of it than live. Look at the sheets it leaves in `.test/release/film`, as a small thing in the wrong place adds little to a sum.
4. **Pace.** The pictures really drawn while one walks at the gate, on the bridge, at Moser's garden and in the Cour des Métiers, turns in the last two, and flies. The visits go made, live, live, made. Two visits of one version differ by up to 2 ms a picture, so slower counts only if both visits are slower than both of live, by over 0.7 ms on average.
5. **Memory.** The peak of all the browser's programs together, as macOS keeps it. A no: 3 % and 0.2 GB more than live.

It compares with live, so a fault that both have passes. Such faults stand in the numbers and need work of their own.

## When a fault gets past it

Add what would have caught it, to [verdict.js](../tools/proof/verdict.js) with a test in `tests/releaseVerdict.test.mjs`, or to the small page in `tests/releaseCheck` with a fault built in. `npm run test:release-check` runs the whole check on that page and takes about four minutes.
