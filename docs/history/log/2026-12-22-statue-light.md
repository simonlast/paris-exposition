# Statues lit as if they faced south

22 December 2026 · Outline thread · `src/renderer/joined.ts`

## Worked
- Every cast in `src/sculptureSites.ts` has been lit from the wrong side since joined drawing went live. Its fine normals are stored in the directions of the cast, and Three turns them in the pixel with the matrix of the drawn object. A joined object has no turn, so each cast was lit as if it faced south, while its outline and its shadow were right. The turn of each piece now goes along to the pixel, and a test keeps it so.
- It was found by painting the direction of each pixel's surface as a colour. That took one picture. Moving the relief and switching its shadows off had taken four and showed nothing.

## Did not work
- Judging a statue by its shape alone. The mother and child and the Belgian frieze passed several looks in this state, because the light on them was plausible, only not that of the sun beside them. Check that the bright side of a statue agrees with the bright side of the wall next to it.
