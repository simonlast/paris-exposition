# Water and leaves go on evenly for whoever stands still

30 December 2026

On the Mac mini the pictures after a jump to Moser's garden fell from 60 views a second to 39 in most runs. It was no
slowness: an old rule in `src/app/main.ts` gave whoever stands still one new picture in 100 ms, except over the river.
So leaves, jets and clouds went in ten steps a second, also right in front of the Lalique fountain, and changed their
pace a few seconds after each stop.

There is one pace now: every second turn of the screen at most (`stirs`), wherever one stands. `tests/browser.mjs`
counts it, about 30 pictures in 60 turns. Who asks the system for less motion still gets none, and a page that nobody
looks at still draws nothing.

It costs more work for the card while one stands. How much is still to be measured on the mini.
