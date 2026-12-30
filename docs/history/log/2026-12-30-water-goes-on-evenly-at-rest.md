# Water and leaves go on evenly for whoever stands still

30 December 2026

On the Mac mini the pictures after a jump to Moser's garden fell from 60 views a second to 39 in most runs. It was no
slowness: an old rule in `src/app/main.ts` gave whoever stands still one new picture in 100 ms, except over the river.
So leaves, jets and clouds went in ten steps a second, also right in front of the Lalique fountain, and changed their
pace a few seconds after each stop.

The first try drew at every second turn of the screen. That looked right, 30 pictures a second at the fountain and
steps of 33 instead of 100 ms, but the card was busy for 87 to 98 % of the time while somebody only stood there, as
a picture at rest has all dots of the screen and takes it 29 to 48 ms. On a laptop that is heat.

So the pace goes by that now (`src/app/calm.ts`): 20 even steps a second, as while one walks, and fewer where the card
would be busy for more than 80 % of its time, down to the old ten. `tests/calm.test.mjs` holds the pace, and
`tests/browser.mjs` counts the pictures. Who asks the system for less motion still gets none, and a page that nobody
looks at draws nothing.
