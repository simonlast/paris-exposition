# Dense evergreens, plane trees on the quay and soil at the roots

## Worked

- The boxed evergreens at the glove pavilion are full, narrow columns of small nodding sprays round a dark heart (A47967S, A47096S). Clipped heads in boxes carry finer tufts.
- The shrubs behind the red trellis are a new species, `screen`, with leaves of 5 cm. They stand 40 cm further back, so the rosettes show.
- The lane by the wine tower runs under small-leaved trees (A45415).
- Seven great trees rise from the lower quay before the wall (`quayPlanes` in `src/landscape.ts`). Bearings and tops come from A45420S. In 750 a forked tree also stands on the lower quay, on the other side of the bridge.
- The bounced light of the grounds replaces the ambient light, so the shade between the leaves of every bed, hedge and shrub had been lost there. It is applied after that now.
- `src/treeFeet.ts` heaps bare earth over the roots of every tree and under the shrubs of the Japanese garden (`soil` in `src/gardens.ts`). It is one draw call with soft edges.

## Did not work

- The full shade of the bed material after the bounced light turned shaded hedges black. The range is now 0.6 to 1.9.

## Open

- The forked tree of 750 stands on the northern bank to the east, where we have a paved walk. Not planted yet.
- Potted balls on the barge steps in A45420S should be smooth clipped box.
- `tools/treeShade.py` paints the shade of the city's trees. It must follow any tree dropped from `src/backdrop/greenery.ts`.
