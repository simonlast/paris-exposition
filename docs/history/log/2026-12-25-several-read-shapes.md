# Several workers read the shapes

25 December 2026 · Prove the new renderer is better

After a leap into Moser's garden it took 5 to over 8 s until the picture was whole. The Mac mini showed that nothing waited to be sent to the card: 512 steps were being read all the time, 80 MB a second. One worker fetched, unpacked, decoded and packed everything.

## Worked

- **Parts are put on the disk together** (`src/marquetry/shelf.ts`). In a container 62 % of the fetching worker's time went into writing some 15 KB at a time for the next visit, and everybody waited. Now up to 16 MB, or a second's worth, go down at once.
- **Reading has workers of its own** (`src/marquetry/steps.ts`, `steps.worker.ts`), one to four by the number of cores. `library.worker.ts` still fetches and keeps the order.
- **Large shapes are shared out** (`sharer`). By shape alone one of three workers had nearly everything, since a few shapes hold most of the steps. Now each rough step goes to a reader with all that is written against it.
- 9,000 steps of the live library, 80 MB, in a container with four cores: 7.4 and 8.3 s before, 3.9 s now, the same numbers in every one.

- On the Mac mini 165 MB a second reach the card, 80 before. The esplanade is whole 1.6 s after a leap instead of 2.9, from the disk 0.95. Moser still takes 6.9 s.
- **Blocks that lie together are read from the disk in one go** (`get` in `shelf.ts`). On the Mac the fetching worker was then busy 83 % of the time, 55 with reading single blocks. A read of 10 KB takes 0.35 ms in a container and one of a megabyte 2.2. The 9,000 steps from the disk with three readers: 2.4 and 2.5 s, before 2.8 to 3.1.
- **While one walks, half a share a picture is taken in, and four while the eye rests** (`src/marquetry/joined.ts`). With faster readers the fast walk along the Cours jerked: 201 frames over 50 ms on the last 1.8 km instead of 96, and taking shapes in cost 3.3 ms a frame instead of 1.6. The slow reader had held it back before. That alone changed nothing either: 198.
- **The time went into finding free places on the card** (`take` in `src/marquetry/room.ts`): 79 % of it lay in 250 of 10,900 pictures, up to 100 ms in one. It looked for a free row one by one and took the first of a `Set`, which passes all that was deleted before. Now rows of one length are a chain, and free rows and parts have a bit each. The places are the very same ones.
- **It looked so often because of 919 pieces a little longer than a row.** Each needs two free rows side by side, and with a full card there are none. So the oldest steps were thrown out one by one until two happened to be free: up to 6,373 in vain for one piece, 28 GB of shapes for 64 MB of long ones on 1.8 km. Now rows that had a long piece stay with those, a few are set aside from the start, and another long piece makes room (`oldestTall` in `src/marquetry/store.ts`). A recording of every call in the real walk showed it; made-up sizes in a small test had not.

## Tried and dropped

- Every reader reads the disk itself (`readwrite-unsafe` lets several in). 3.5 to 3.9 s: neighbours were read twice, and each block still took a call of its own.
- 1,536 steps under way instead of 512, on the Mac: as many bytes a second, and Moser later.

## Open

- Moser gets 1,177 MB for one view, about twice what it holds in the end. Steps in between are sent and soon replaced.
