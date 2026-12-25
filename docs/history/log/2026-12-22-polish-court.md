# The Polish court gets its eagle, gravel, marble and gate

22 December 2026 · Poland

## Worked

- The eagle over the court door follows A45678S: slab wings with round shoulders that roll into a ball beside the neck, low folded scales, a spread tail and a straw-coloured ground.
- The court is pale gravel, drawn by the ground itself inside `gravelCourt` in `src/ground/layout.ts`. It costs no extra material.
- `src/cours/marble.ts` paints dark brecciated marble into the vertex colours of a fine mesh. Use it for small blocks only, since it takes a vertex every 18 mm.
- The fans above the door lost their hard folds and their bronze wedges are wider.

- The floor of the painted hall no longer flickers. The base course was one solid block whose top lay in the plane of the floor, and the dark triangles lay 4 mm above the pale ones. The base now runs round the walls only and the slabs meet edge to edge. `npm run test:flicker` strolls through the hall.
- `Form.steady` gives thin bars one tone all round, so that no bright edge narrower than a pixel is left to spark. It made little difference at the lantern: the panes were the cause, not the bars.

## Did not work

- An eagle built from separate raised facets on the bare ground. It read as studs, not as one carved bird.

## Open

- The head of the eagle is about twelve pixels tall in the photograph, so its beak is inferred.
- Kuna's Rhythm is still a stand-in. The dark panels along the court walls should carry pale painted stems with tulips and hearts (A45678S, left).
- The photograph shows one low step with a mat and a paving slab before the door. Ours has two steps.
