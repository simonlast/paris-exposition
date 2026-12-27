# What stands behind a narrow slit is drawn

23 December 2026 · Renderer

## Worked

- **The fault.** Pieces that stand behind something are left out. What hides them is drawn coarser and in a
  picture of 1024 by 512 dots (`src/marquetry/chooser.ts`). On a large screen a slit of one or two dots falls
  between those dots, or the coarse shapes close it, and what one should see through it was missing.
- **The mend.** The bare picture that tells which triangles show (`src/marquetry/shows.ts`) has every dot and
  all four samples. Now the distance of the farthest thing in ever larger squares is kept from it. In the next
  picture nothing counts as hidden where one saw past it the last time. What that lets in shows by itself from
  then on. A view at rest looks three times more before it stops choosing.
- `tests/marquetry/slits.js`, part of `npm run check:webgpu`, draws slits of half a dot to four dots at 1600 by
  900: 582 dots were missing, now none.

## Did not work

- It was thought to be the cause of the white dots under the caps of the wine towers. It is not: with nothing
  hidden they stayed.

## Open

- A slit that comes into view for the first time lacks what is behind it for one frame.
- What it costs on a Mac: one small step for the card for each picture, and somewhat more pieces.
