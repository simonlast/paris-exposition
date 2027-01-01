# Blocks kept twice

30 December 2026, `src/marquetry/steps.ts`, `src/marquetry/library.worker.ts`

What a visitor has seen of the shapes stays in the page's memory four times: packed as it went to the card (384 MB),
as the blocks that came (192 MB), as those blocks unpacked (128 MB) and as the steps read from them (128 MB).

All that the readers asked for was written down on the live site, in a container and with a card that draws nothing:
the entrance, a turn, the Cour des Métiers, two places at the bridge and back, 22,000 steps from 7,058 blocks. The same
list was then gone through with other limits.

- **Read steps stay at 128 MB.** Each is written against simpler ones, so a missing one takes others along: with 64 MB
  300 MB would be read again instead of 84, with 32 MB 760.
- **Unpacked blocks: 32 MB instead of 128.** 10,076 are unpacked instead of 8,945, some 40 MB more in the whole visit.
- **Blocks as they came: 128 MB instead of 192.** Counted unpacked, so with too little room, 489 of them come from
  the disk again instead of 61.

That is up to 160 MB less for a page that has filled all of them. It is added up, not measured on the Mac mini.
