# Street stones, the lanes of the Cour des Métiers and the village fence

22 December 2026 · Ground · north square, Cour des Métiers, Porte d'Orsay, city streets, French village

## Worked

- `settBed` in `src/ground/settStones.ts` lays stones of about 14 by 22 cm in uneven rows. Shape, joints, tone and dust share one grid. The surface is scanned granite, the joints hold scanned dust. It replaces a scan stretched to size.
- What gave the square away was a random tint per stone on a grid that cut across the scanned stones below it. It looked like pixels, and the paving ended in a ruled line that a judge took for a second shadow.
- A45523S shows how dust lies: in runs along the rows, whole patches at a time, with single stones only where a patch thins out.
- Gravel dust fills the joints first, then buries the crowns, over the last three metres.
- The streets of the city use the same stones close by, in a darker tone. The rue Fabert and the rue de Constantine keep the small dark blocks of A48046S.
- One dust setting per street: thick before the main gate (A46338S), thin in streets in use (A45693S).
- A45561S has the stones on the east lane, behind a kerb, and smooth pale ground up to the steps. We had it the other way round. Its stones are nearly square, with wide dark joints between rows that run straight across the traffic.
- Both lanes are read from the air photograph of 24 May 1925. They pass between the theatre, the library and the gates, which other sources had placed. The chart now ends at z 576, so the kerbs no longer stop in a wedge.
- The village fence stood on a strip of city footway that was made to flake away over good gravel. Without the strip both sides meet. The hole behind the fence was a sheet of ground that turned with a bend of the parapet and left a gap.
- Trees shaded the gravel but not the kerbs and the verges behind them, which glowed. `treeLight` now takes both.
- `tools/groundZones.mjs` measures in four workers: about 85 s instead of 143 s, with identical files.
- Kerbs were one cream strip. A45551 shows grey stones, darker than the road, with dark ticks at the joints. Each stone now has its own tone, and corners and edges are chipped.

## Did not work

- Rows that wander by 2 cm every few metres. A judge called the stones melted. They now sag over 25 m only.
- Tint cut per pixel by noise: the dust patches looked like torn paper, and like a cow's hide from the air. Choose per stone, over a wide range.
- Round corners of 26 mm and strong speckle looked like modern concrete pavers. Corners are now knocked off by 7 to 27 mm, each its own.
- Raising the sky light on half of a street to hide a seam between two materials. It moved the seam from the shade into the sun.
- A narrower flaking strip along the village fence. Two gravels that match need no transition at all.

## Inferred

- The stones of the west lane, where stones begin at the avenue, and their run from the curved walks to the gates. The air photograph shows one even tone there.
