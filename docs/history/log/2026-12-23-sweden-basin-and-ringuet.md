# A deep basin for Sweden and the name of the café Ringuet

23 December 2026 · Cours-la-Reine · branch 0ccfr3

A45526 was the weakest comparison here. The museum's own site has it at 2000 pixels, which shows what 960 did not.

## Worked
- The basin looks 15 cm deep without a hole in the ground. The water shader follows the line of sight down to the lower level and draws the stained wall, or its reflection, where the line meets it (`sunk` in `src/cours/pool.ts`). No new shader program.
- Broad pale slabs with hardly a joint. The bold grid was ours, not theirs.
- The urn is taller and slimmer than we had it, with upright ears. Tub, bush and box hedge follow the same scan. Grass also lies outside the hedge.
- A73813X shows Sweden being taken down in winter. Through the bare trees the café Ringuet is clear: two bell windows on the south, an oval over the veranda, the name on two parapets. Its trunks also placed two chestnuts that hid the café's window in A45691. Pictures of the demolition are worth a look for whatever stood behind.
- Limoges: the street lamp behind the garden, one chestnut moved to where A47895S has it.
- Alpes-Maritimes: paler tiles, pinker wall and an oleander in front, from A46198.

## Inferred
- The surface of the urn's figured band. No photograph resolves the figures.

## Open
- The stall behind Limoges in A47895S.

## A trap
- In release 31 the plaster of every pavilion showed stripes, and Sweden a brown band half way up. The park draws its plaster in copies, `joined.ts` then draws all of that finish in copies, and a shader that reads only `modelMatrix` loses its place. Use `siteOf` from `src/renderer/site.ts` for a finish that marks its surface by place.
