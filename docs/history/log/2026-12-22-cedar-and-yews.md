# The cedar outside the gate, and yews without a black core

## Worked

- Two more trees in `tools/plants/grow.mjs`. The cedar in 696 is drawn limb by limb: limbs rise, level out and hang, with boughs in flat fans. The clipped yew is a column of steep shoots with sprigs on its face.
- `cone` in `gardens.ts` now plants that yew. It used to wrap blades round a solid black cone, which showed in every garden view (A47957S, A45492, A47058S). The yews use the tree code, so near ones show needles and far ones cost little.
- A small plant judges its distance by its own size, so a yew 3 m high does not draw as many leaves as a chestnut.
- Avenue yews are narrower and further apart, and none stand before the urns.

## Did not work

- Smoothing a grown tree into a clipped outline. Drawing the shoots towards the outline was simpler and looks cut.

## Open

- `src/trees.bin` grew from 2.3 to 4.0 MB.
- The avenue beds beside the yews still lack the hedge behind and the clipped edging of A45492.
