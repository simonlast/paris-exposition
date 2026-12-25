# Shrubs in pieces: thin twigs and fine tips

New renderer only (`?gpu&core=new`). Seen on shrubs of `gardens.bush` from 9 and 20 m, against today's
renderer.

## Worked

- **Twigs came out twice too thick.** The shader of the beds widens far twigs so that they do not
  break up into dots. It moves a corner along its normal. The lighter plants of today's renderer have
  flat twigs whose normals point out of the ribbon, so there it hardly does anything. Pieces start
  from the finest plant, whose twigs are round, and there it added 4 mm on each side. Pieces no longer
  get it: they keep the width of what they leave out by themselves.
- **Fine tips turned into a few large torn leaves.** `src/marquetry/measure.ts` draws each simpler step
  small and compares it with the whole plant, but it looked at 48 dots round the middle. Of a plant
  100 dots high it never saw the tips. It now also looks at the top and at one side.
- Dots where sky shows between the leaves are judged by themselves. In one sum the thick of a shrub
  hides what changes at its edge. They may be 1.2 times as far off as the card is by itself, the
  others 2 times as before.

It has a price. Nine shrubs from 9 m take 573,000 triangles instead of 315,000, and 135,000 instead of
98,000 are drawn. With 1.5 in place of 1.2 it is 511,000, and at 20 m 142,000 instead of 245,000, but
at 20 m the tips are coarse again. The time on the Mac is still to be measured.

All shapes that count as a mass of leaves are cut again by this.
