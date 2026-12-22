# The Cours Albert I<sup>er</sup>

The right bank from the avenue Victor-Emmanuel III to the Pont de l'Alma: the French village, the Horticulture hall and the colonial pavilions round their court. Its gate, fences and trees are on [the outline page](outline.md).

## Evidence

- Plans IX and XI of the [official report](https://cnum.cnam.fr/pgi/redir.php?ident=GDFOLXAE11&onglet=c) draw every wall, pew, grave, bed and stair at 1:400. They may be measured and linked, not published.
- Every outline is traced in [`src/albert/plan.ts`](../../src/albert/plan.ts), in metres of the plate, with `toSite` and `toPlate`. Build in the frame of the plate, whose axes run along the buildings.
- About 100 autochromes of the Musée Albert-Kahn show this bank. Ids ending in S are often one of two near-identical plates.

`python3 /mnt/project-files/outline/tools/albert_plan.py` holds `crop(plate, x0, z0, x1, z1, pixels per metre, file)`, which enlarges any part north up on a metre grid.

## Buildings, in the order a visitor notices them

| Plan | Building | Outside views, best first | Owner |
|---|---|---|---|
| A140 | Horticulture hall, 61 × 22 m | A46205. Inside A47150S | Outline |
| A146 | French West and Equatorial Africa | A45405, A45695S, A45694S | Outline |
| A142 | Algeria, Tunisia and Morocco | A45695S, A48005S, A48006S, A47100, A47101S. Inside A47660 | Outline |
| A148 | Colonial Art, over the quay | A46139S, A46140S, A48001S, A48002S, A46203S | Outline |
| A150 | Indochina | A46141S, A46142S, A46202 | Outline |
| A120 E | Church, Jacques Droz | A47985, A47107, A45617, porch A47901SX to A47906S | French village |
| A120 F | Town hall, Hector Guimard | A47117S, A47996S, A45617, A47999 | French village |
| A120 E120 | Maison de Tous, Agache | A47987S, A47995, A45438, back A47106S | French village |
| A120 C, B | Pharmacy and bazaar | A45698S, A45651S, A45652XS | French village |
| A120 DD | Clog-maker's house | A45701S, A45700S | French village |
| A120 H, G | Bourgeois house, weaver's house | A45619S, A45441, A45436X, A48011 | French village |
| A120 I | Inn La Potée lorraine | A45621S, A45613S, A47989S | French village |
| A120 J | Bakery Au Pain de France | A47999, A48000, A45440, A45610S | French village |
| A120 Q | Graveyard | A45615S, A45616S | French village |
| A132 | School, Paul Génuys | A47054S, A47053S | French village |
| A124 | Maison de Bretagne | A45689S, A47993, A45610S | French village |
| A128 | Village restaurant, seen between trees | None known | French village |
| A142bis | Souks below the quay wall | None known | Outline |
| A150bis | Maison isotherme | None known | Outline |

No photograph is known of the small stands: K, L, N, R and S 120, A130, A134 and the Cochu glasshouse. Keep those plain, with the outline of the plan.

## Built

- The church (E 120, `120a` in `src/places.json`): [measurements](../../research/atlas/eglise.md). Code in `src/albert/eglise*.ts`. Open: colours of the choir, the pictures and statues of the side chapels, the altar relief.
- The transformer tower (A136A, plate CNAM-II-42), the house A136 beside it and the lower quay behind the village: see [the outer pavilions](italy-and-outer.md#transformer-tower-and-the-lower-quay-plot-136).

## Traps

- The village lies west of the ground chart, which used to turn it into dark setts. `villageCourt` in `src/ground/layout.ts` makes it trodden sand.
- The row of trees through the court is on plan IX, but the trees were slim: `src/albert/egliseTrees.ts` draws those before the church on stems of their own.
- The other houses of the village are still one plain block, plot 120. Shorten it as each house is built.
- A136 and A136A have each other's number on plate IX. The big one is the house of Carde, the small one the transformer.
- North is at the foot of plates IX and XI.
- The frames of both plates are tied to our older plots by a scale of 0.079 m a pixel. Neighbours on one plate agree to about 0.2 m. The whole bank may still be several metres off along the river, up to 7 m at the Pont de l'Alma. The fences and trees use the same tie, so nothing drifts apart.
- The plates have a fold near x = -4 (IX) and x = -20 (XI). Walls bend there on paper only.
- The plan names the pavilions by their number in the report (A140), `src/places.json` by the number of an earlier map (123).
