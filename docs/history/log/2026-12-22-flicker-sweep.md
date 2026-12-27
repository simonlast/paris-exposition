# A sweep for flicker

22 December 2026 · Sources and record

Simon found three flickers in ten minutes: Poland's glass, the floor of its painted hall and the roof of the Grand Palais. `tools/restless.mjs` now moves past every pavilion, through the public rooms and round from the air, and marks what flashes or crawls. The [list](../../critique/restless.md) has 15 causes, with his three among them.

## Worked

- A hosted Mac does all 287 stops in under ten minutes. A container needs 30 to 60 seconds for each.
- Two measures: `flash` is a pixel brighter or darker than anything near it a step before and after. `crawl` is a pixel that changes and changes back within a tenth of a pixel of movement.
- Looking for solid patches of red finds surfaces that share a plane, even where they cover a tiny part of the picture. Ranking by total red does not: leaves and grass always win.

## Did not work

- Counting `flash` for things within a metre or two. A step moves their edges farther than the search reaches, so every nearby edge looked like a fault. It is now left out there, and `crawl` still counts.
- Judging gravel in a container. It showed up to 9 % crawl there and next to none on the Mac.

## Open

- The flash of a whole tree crown at plot 59 showed on the Mac, not in a container. The cause given in the list comes from reading the code.

## Second version, the same day

Simon still saw squares at the edge of the Grand Palais roof and flicker on top of Pomone. The sweep had called the first cured and never seen the second. Three reasons:

- It never looked at roofs from close above. It now circles every roof.
- It drew a small picture at a small scale, so that a square of a few pixels blurred away. It now draws what a visitor's screen shows.
- It ranked by the share of the whole picture. It now ranks by the worst patch of 40 by 40 pixels.

The two places had to come out on top before we trusted it. The Grand Palais scored 113, 89, 84, 65 and 49, and Pomone 7, where calm places score below 2.
