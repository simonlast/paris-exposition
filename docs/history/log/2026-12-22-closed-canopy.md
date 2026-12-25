# Closed canopy on both banks, and the Japanese garden regrown

22 December 2026 · Planting

## Worked
- The vertical air photograph of 24 May 1925 (IGN A-145_0002) shows crowns that touch along the Cours-la-Reine, the Quai d'Orsay and the quay front of the station. `src/canopy.ts` lists each row as a line and its spans, with trunks at the 7.45 m pitch measured in A45403.
- Trees inside closed canopy carry fewer, larger leaves beyond 25 m, because their neighbours hide them. The new rows made no measurable difference to frame time.
- A45712S and A46150S show a weeping spruce in open shelves and tall loose bamboo at the Japanese house. `spruce` and `bamboo` in `src/bedding.ts` replace the spiked cone and the clumps.
- The boxed evergreens at the Pavillon du Gant and La Maîtrise are fuller, after A47967S and A47095.

## Did not work
- The river row at its measured offset beside Poland and Sweden. Our pavilions stand up to 3 m nearer the river, so trunks stood in front of both in A45677 and A45691. The row is set back there.
- Smaller blocks for the distant trees. Twice the draw calls saved 3% of their triangles.

## Open
- The first trees behind the Japanese house wait for the house to move about 10 m north.
- The Cours-la-Reine view was already over the 9 million triangle limit on main (9.6 million). It is about 9.7 now.
