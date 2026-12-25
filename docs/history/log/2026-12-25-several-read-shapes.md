# Several workers read the shapes

25 December 2026 · Prove the new renderer is better

After a leap into Moser's garden it took 5 to over 8 s until the picture was whole. The Mac mini showed that nothing waited to be sent to the card: 512 steps were being read all the time, 80 MB a second. One worker fetched, unpacked, decoded and packed everything.

## Worked

- **Parts are put on the disk together** (`src/marquetry/shelf.ts`). In a container 62 % of the fetching worker's time went into writing some 15 KB at a time for the next visit, and everybody waited. Now up to 16 MB, or a second's worth, go down at once.
- **Reading has workers of its own** (`src/marquetry/steps.ts`, `steps.worker.ts`), one to four by the number of cores. `library.worker.ts` still fetches and keeps the order.
- **Large shapes are shared out** (`sharer`). By shape alone one of three workers had nearly everything, since a few shapes hold most of the steps. Now each rough step goes to a reader with all that is written against it.
- 9,000 steps of the live library, 80 MB, in a container with four cores: 7.4 and 8.3 s before, 3.9 s now, the same numbers in every one.

## Open

- What it is worth on a Mac.
