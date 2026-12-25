# The two streets beside the esplanade

22 December 2026 · Outline

## Worked
- Traced the kerbs of the rue de Constantine and the rue Fabert from the vertical photograph A-145_0002 and replaced today's lines in `public/city/kerbs.webp` (`FLANKS` in `tools/parisCity.py`, rerun with `--streets`). The rue de Constantine was 3 m too narrow south of the rue de l'Université.
- Kerb stones on the house side too, turning into each side street (`src/ground/streetKerbs.json`). Before, the stones of the rue Fabert ran straight across the mouths of the streets.
- One road surface from kerb to kerb. Half of each road had been stone setts from the ground of the fair, the other half the city's. A48046S shows short blocks in rows across the street, only just to be seen, with bands where the wheels run; A47114 shows patches, and slabs a little under a metre square on the footway. Whether the blocks are wood or stone the plate does not say.
- The two mouths of the sewer under the kerb of the rue Fabert, placed by the solved camera of A48046S.
- Gas lamps in rows, 27 m apart, as the pair in A48046S.
- The two lamps of A47114 had stood in the road. On the kerbs that the air photograph fixes they come out 4.2 m high, both of them.

- 27 m of board fence by the Porte Université-Constantine stood in the road. Plan IV puts it well inside the kerb, just past the last row of trees.

## Did not work
- An `InstancedMesh` with one of the shared materials of `src/cours/materials.ts`. The renderer then turned every form of that finish into instances with colours, and boards came out yellow and white walls dark. One plain mesh per lamp works.
- A strip of gravel behind the kerb on the house side, as everywhere in the fair. It hid the slabs. The footway is now part of the kerb's own sweep.

## Inferred, for want of a photograph
- Lamps beyond the four in the photographs, and those on the house sides altogether.
- The footways of the rue de l'Université west of the rue Fabert, about 1.7 m. The street lies in shade from the air, but the garden wall on its north side (z 297.2) and the houses opposite can be placed, so its kerbs moved about 7 m and 3 m south on 23 December. The first guess ran through the garden.

## Open
- The lamps of A48046S solve to 3.4 m against a fence of 2.4 m. If they are the same model as those of A47114, the board fence is nearer 3 m high.
- No photograph shows a tree grille or a tram rail in these two streets, so there is none.
