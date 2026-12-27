# Light leaf by leaf

## Worked

- `tools/plants/grow.mjs` traces the sky and the sun past single leaves for the first metre, and through the average crown beyond. A crown keeps its mean light but has bright top leaves beside dark hollows. This made more difference across a street than any change of leaf shape. It costs nothing at run time.
- The forms grow in parallel, 25 seconds in place of 95.
- Shrubs do the same when they are built (`hollow` in `src/weave.ts`), with the same mean light at every distance.
- Outer chestnut leaves hang more, so a crown shows its lit upper faces to someone in the street.
- Leaves of one shoot slope like tiles, with little scatter from leaf to leaf, so they no longer cut through each other.
- A stalk now leaves its twig nearly level and the leaf hangs from its end. Before, stalks hung in parallel like a comb.
- A limb swells outside the bark of its parent. The old collar sat inside the trunk, where nobody could see it. Limbs have smoother, greyer bark than the bole.

## Did not work

- More leaves and two-sided leaflets out to 32 m: twice the triangles, no visible gain past 20 m.
- Giving the leaf shadows the two-sided leaflets as well. It nearly doubled the first frame. They keep the plain shape.

## Open

- A fresh critic, before the stalks were fixed, still told all four pictures from photographs, 95 to 99% sure. The crown across a street came closest. It names elm leaves cut to triangles near by, single leaves glowing yellow, and shrub leaves without gloss or shadows on them.
- `src/trees.bin` changed again, so the tree shade and the light need baking.
- The frame time has not been estimated.
- Rows of the west bank poplars and the north bank positions belong to the trunk survey.
