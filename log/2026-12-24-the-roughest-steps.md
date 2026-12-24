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
- Masses of leaves stay as they were. Nobody can follow one leaf, and they are measured in pictures.

## Did not work

- Staying in the box alone. A pierced panel became a curled sheet and a pole kept only its foot, all within the box.
- Comparing each step only with the one before it. Small losses add up: a tower lost all its windows.
- Pictures of 48 dots: a trellis lost its bars between the dots. With 96 it keeps most of them. Its thinnest still go.
- Not making the bad steps at all. A bare tree would never get below 3,000 triangles, however far away.
- No step further off than a tenth of the size at all: six times the triangles in the last steps.
- Gathering corners without looking at the edge: gaps opened to the pieces beside it.
