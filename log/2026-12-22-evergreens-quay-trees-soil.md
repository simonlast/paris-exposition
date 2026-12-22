# Dense evergreens, plane trees on the quay and soil at the roots

## Worked

- The boxed evergreens at the glove pavilion are full, narrow columns of small nodding sprays round a dark heart (A47967S, A47096S). Clipped heads in boxes carry finer tufts.
- The shrubs behind the red trellis are a new species, `screen`, with leaves of 5 cm. They stand 40 cm further back, so the rosettes show.
- The lane by the wine tower runs under small-leaved trees (A45415).
- The trees of the lower quay (`quayGrove` in `src/quayGarden.ts`, placed from the air photograph) are loose elms now, each with its own height up to 25 m. A45420S shows separate crowns of very different heights. In 750 one stands with two great limbs on the northern bank.
- The bounced light of the grounds replaces the ambient light, so the shade between the leaves of every bed, hedge and shrub had been lost there. It is applied after that now.
- `src/treeFeet.ts` heaps bare earth over the roots of every tree and under the shrubs of the Japanese garden (`soil` in `src/gardens.ts`). It is one draw call with soft edges.

## Did not work

- The full shade of the bed material after the bounced light turned shaded hedges black. The range is now 0.6 to 1.9.

## Open

- The forked tree of 750 stands on the northern bank to the east, where we have a paved walk. Not planted yet.
- Potted balls on the barge steps in A45420S should be smooth clipped box.
- `tools/treeShade.py` paints the shade of the city's trees. It must follow any tree dropped from `src/backdrop/greenery.ts`.
