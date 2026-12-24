# The roughest steps look like the shape

24 December 2026 · Renderer

- **Found.** Simon on the live site: "the lowest resolution that we're saving is just bad", and shapes "stick up way more
  than they should". Measured on 73 shapes: half of the last steps reached 4 % beyond the box of the shape, one in ten 31 %,
  the worst 137 % of its size. Where a shape has loose parts, `thin` leaves every other one out and `swell` enlarges the
  rest to cover as much as before, step after step. A few houses then stood for a town, many times too large. The rest
  were halved to 48 triangles whatever became of them: a statue ended as a sliver. All of that is right for a handful of
  dots far away, but it also stands there until finer steps have come.

## Worked

- **Each step is compared with what it stands for.** `src/marquetry/likeness.ts` draws both small, from three slanted
  sides, and counts what is missing, what is too much and how far off the depth is, as a share of what one sees. What
  sticks out counts twice, as it catches the eye. In
  `cut.ts` two or three ways to simplify compete, and the one that looks closest is taken: the usual one, plain collapsing
  of edges, and gathering corners in cells, if that keeps its edge closed. What each step is off adds up over the steps
  it was made from (`unlike`).
- **What no longer looks like the shape is only for far away.** Steps that are off by more than 35 % still exist, or
  thousands of small things in the distance would cost too much. But the steps above them are written with the simplest
  ones, come with the first file and never leave the card (`stay` in `file.ts` and `store.ts`). So there is always
  something to show that looks like the shape.
- A step that is off by a tenth of the shape's size has no parts that grew. Cutting stops with an error if any step
  reaches more than 20 % beyond the box (`beyond`). The worst of the 73 went from 137 % to 9 %.
- No shape keeps more than 1,000 triangles for good (`staying` in `file.ts`), the coarsest steps first. In a town or a tree
  with every twig hundreds of steps are unlike the shape: without a limit the first file had 205 MB and the card 970 MB.
- Masses of leaves are simplified as before, but compared too. Before that, shrubs and flowers began as two or three
  leaves larger than the plant. Only looking at the worst of all 8,000 shapes showed it.
- The stress test in motion (`npm run check:motion`), dots that stick out into the sky: a turn high up as the page opens
  159,882 to 4,398, a walk past a trunk 289,206 to 14,644.
- Where parts have to go, those go first that show least for each triangle they take (`without` in `cut.ts`), and nothing
  that grew may reach out of the box of what it stands for. Before, a house kept three panes and lost its walls.

## Did not work

- Staying in the box alone. A pierced panel became a curled sheet and a pole kept only its foot, all within the box.
- Comparing each step only with the one before it. Small losses add up: a tower lost all its windows.
- Pictures of 48 dots: a trellis lost its bars between the dots. With 96 it keeps most of them. Its thinnest still go.
- Not making the bad steps at all. A bare tree would never get below 3,000 triangles, however far away.
- No step further off than a tenth of the size at all: six times the triangles in the last steps.
- Gathering corners without looking at the edge: gaps opened to the pieces beside it.

## What a visitor sees of it

`check:motion` had two cases that begin while the loading page is still up. They count frames that nobody sees, so two more wait as the fair does, until little in view is rough and the surroundings are there, and then move. A walk past a trunk (111 frames) and a turn high up (61) are right in every frame. They are right even if no step stays for good, and so are the leaps with late files. The limit of 1,000 triangles a shape makes the cases that begin early worse (811,953 wrong dots past the trunk against 318,551 without it), yet costs only 17 MB of files and about 105 MB on the card instead of 1.3 GB. It stays, for slow lines.

All 5,468 shapes against their originals: half are off by 0.11 or less, 99 of 100 by 0.85, the worst by 1.29. The worst are now bare trees whose twigs are missing, all within the outline of the tree. Two are still plainly poor: a pair of curtains of which one edge is left, and a gate with swings.

## With far too little room

Keeping what was read until room is found for it, instead of reading it again, did not help: 115 wrong frames of 261 instead of 107 on the long walk, 101 of 121 instead of 97 in the fast turns, and 9 % more and 4 % fewer wrong dots. One run each, no gain to see, so it is left out. The small valley then has 14 to 24 MB for its shapes. Whether the fair ever lacks room on the Mac (`strain` above 1) is being measured.
