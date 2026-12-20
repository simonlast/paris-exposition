# Cold architecture, square-edge extrusion

**Defer both changes.** A diagnostic per-place split of a cold Node district points to the hall including the British portal (~12 ms), Primavera (~9), boats (~8) and the Petit Palais (~2). The largest single first-use cost was Primavera lettering at about four milliseconds. Directly constructing un-bevelled prisms from the plan outlines avoids the path, frame and bevel calculations of a general extrusion. The renderer still needs Three's extruder later. A second trial reused vectors and precomputed the section of each swept wire in Mold.

All old, prism, and prism-plus-wire runs matched the SHA-256 d0fb9f20dcfe8f8e9d5f2d08a4c95b3a7d0075a8c6029bb613f95c1ef6ed7110 for the selected scene. The Node harness builds bridge, bridgeLights and architecture, flushes, and hashes matrices, colours, indices and vertex buffers. The 81 cached shapes also matched individually. The first prism attempt failed at the Amours fan as the arc and straight edge shared a duplicate endpoint. The candidate removes consecutive equal points. Geometry type would still change and three boat tests discover hull or trough geometry using the extrusion class. Other future profiles might have different closure, scale or winding. Neither candidate is suitable to put in the source tree on the basis of the Node timings.

| Chrome construction | Stock 1 | Prism 1 | Prism 2 | Stock 2 |
| --- | ---: | ---: | ---: | ---: |
| Architecture | 37.2 | 36.7 | 37.0 | 37.7 |
| City | 163.1 | 163.9 | 169.9 | 163.6 |
| Street | 334.8 | 361.6 | 354.0 | 351.5 |

Each entry is the unmodified construction test median in ms across nine new Chrome pages. The ABBA comparison (prismChrome/*.log) gives roughly 0.6 ms difference in architecture and no persuasive total saving. These are development constructions on a working machine during concurrent snapshot capture. The much larger apparent differences in fresh Node process pairs are unreliable. The unaffected bridge fluctuated between 42 and 91 ms. Keep the existing cold and end-to-end gates.
