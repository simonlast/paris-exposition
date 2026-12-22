# A way to prove one version draws faster or looks the same as another

22 December 2026 · Renderer · no pull request yet

Guide: [docs/proof.md](../docs/proof.md). All times are from a hosted Mac (a virtual M1), so ratios carry over to Simon's M5 only roughly.

## Worked
- Speed, looks, detail and loading of any two commits or switches, measured by one tool that knows nothing about how they draw.
- Joining many parts into fewer draws (911b34e1) is as close to a slow reference as drawing each part alone, in every view and movement. A blind judge saw a difference in 5 of 16 worst places and preferred the joined picture in all 5.
- 911b34e1 against 36675529: garden, Cours-la-Reine and river views take about a third less time, the map a quarter less. The two hold different things, so this is not joining alone.

- The new core, `?core=ready` at f1f6fa7e: ten views and three walks as close to the slow reference as today's drawing. Of the 13 places that differ most a blind judge preferred it in 6, saw no loss in any, and called 5 of 5 identical pairs the same.

## Did not work
- The same comparison is 28% slower at the crossing, shows its first picture 28% later and holds 740 MB of shapes instead of 406.
- Joining alone, on the same content: river, Cours and map take a third less time (0.67 to 0.69), but the first picture comes 23% later, 32% on a second visit, and the slowest frames along the Cours take 23% longer.
- Around the garden, joining showed no gain at 1, 4, 9 or 25 times the triangles. Four visits a step is only a hint. Five times the triangles in view cost about 15% a frame either way.
- Four times the triangles everywhere (188 million) ran out of memory when joined, in a 15 GB container without a graphics card.
- `?core=ready` at a2123231 does not pass on looks: a torn striped awning at the crossing, a softened Redfern relief, a missing roof ridge on the map and a dark smudge in the gallery. With the repairs in f1f6fa7e those four views match today's drawing: the worst patch differs by 0.008 to 0.020 (16 pictures a pixel, drawn in software, no movements).
- `?core=new` at today's detail is not faster: Cours 126 to 194 ms, map 155 to 214 ms, crossing 72 to 64 ms (4 visits, a hint).
- Release 19 against 36675529: the first picture takes 2.3 times as long (95% range 1.4 to 3.8, 8 visits on two Macs), most of it in the sun's shadow stage.
- Under 25 minutes a speed run gets four visits and shows nothing. All six movements of a looks run do not fit in 75 minutes.
- Moving finer corners by a hash of their exact position opened seams. Round the position first.
- GitHub had no Mac free three times on 22 December, each after half an hour of waiting. The input `mac` picks another kind; macos-26 came through first.
- Keeping every picture open while judging ends in "Failed to fetch". Close them.

## Open
- The new core with many times the detail, which is what it is for. Its looks in the flights.
- A visible change while walking is not measured, only while standing still.
- Far versions of some trees, a clipped hedge and an esplanade flower bed have wrong shapes. Their owners know.
