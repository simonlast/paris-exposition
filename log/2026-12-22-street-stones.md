# Street stones, and gravel that runs over their edge

22 December 2026 · Ground · north square, Cour des Métiers, Porte d'Orsay, side streets

## Worked

- `settBed` in `src/ground/settStones.ts` lays stones of about 14 by 22 cm in uneven rows. Shape, joints, tone and dust share one grid. The surface is scanned granite, the joints hold scanned dust. It replaces a scan stretched to size.
- What gave the square away was a random tint per stone on a grid that cut across the scanned stones below it. It looked like pixels, and the paving ended in a ruled line that a judge took for a second shadow.
- A45523S shows how dust lies: in runs along the rows, whole patches at a time, with single stones only where a patch thins out.
- Gravel dust fills the joints first, then buries the crowns, over the last three metres.
- The streets of the city use the same stones close by, so the two halves of the rue Fabert meet without a line.
- One dust setting per street: thick before the main gate and the Cour des Métiers (A46338S, A45561S), thin in streets in use (A48046S, A45693S).

## Did not work

- Tint cut per pixel by noise: the dust patches looked like torn paper, and like a cow's hide from the air. Choose per stone, over a wide range.
- Round corners of 26 mm and strong speckle looked like modern concrete pavers. Corners are now knocked off by 7 to 27 mm, each its own.
