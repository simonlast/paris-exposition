# Audit of what really happens (31 December 2026)

Unpack over a checkout that has node_modules. All on LIVE (or its copy), nothing else running, one at a time.

| | Command | Which question it answers |
|---|---|---|
| 1 | `node tools/audit/audit.mjs --run=trace --out=.test/audit/trace` | Page, browser, card's process: what each does in and between pictures at rest, looking around, walking, trackpad, wheel, after a jump, in flight, in a glide, while opening. Is any of them, and not the card, what makes a picture late? Nothing in the page is changed. Each part is read at once, only small files stay (`--keep` keeps whole ones) |
| 2 | the same with `--run=passes --out=.test/audit/passes` | Every step on the card in every picture, with what the page hands over, makes or reads meanwhile. Which steps are in late pictures |
| 3 | the same with `--run=passes --only=court,moser --slow=<load of the gate> --out=.test/audit/slow` | The same on a busy card |
| 4 | `node tools/proof/replayKept.mjs --url=<live> --out=.test/audit/replay --only=air,court,moser,birds --dry --parts --short` | `kinds` in each file: what each kind of draw costs in the main picture and in the step before it, whole beside without, in turns, so that a changing clock doesn't count. The number of dots is held at 0.212 of the screen (`--dots=`) |
| 5 | the same with `--direct --out=.test/audit/direct`, without `--parts` | Does finding out beforehand what shows pay at all on a Mac's card, which hides by itself? |
| 7 | `node tools/audit/kinds.mjs --url=<build> --out=.test/audit/kinds` | What each kind of thing costs by itself: trees, grass, hedges, flowers, statues, water, buildings, the rest. `--alone` for two ways to draw one kind, `--set` for a switch, `--beside=<old>,<new>` for the table, `--list` for the names |
| 6 | `node tools/proof/replayKept.mjs --url=<live> --out=.test/audit/mirrors --only=air-river,pool --short`, WITHOUT `--dry` | `mirrors` in each file: why a strip of a mirror with 2 % of the picture's dots costs 7 to 12 ms, and 5 more for its corners. Triangles by finish, and times in one colour, with a sixteenth of the dots, with eight rows |

`--only=` takes opening, court, moser, bridge, entrance, flight, glide. Memory at each place is in memory.json.
Tried in a container: 1 through the opening on the live page with a pretended card; the times of 2 with two made-up steps; 4 and 5 only by syntax beyond what ran tonight.
