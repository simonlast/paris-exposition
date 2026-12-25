# Black soil in the flower beds from above

Page: [renderer](../ENGINE.md). Files: [tiers.ts](../../../src/renderer/tiers.ts).

## Worked

- The dug soil turned black as the eye rose. Its simpler shapes for distance had normals of zero: `simplify` read normals and colours as packed bytes, and the soil keeps its normals as loose fractions. It now reads any kind. Packed shapes come out the same as before.
- Counted, not only looked at: the mean upward part of the normals was 0.00 on all four simpler shapes and is 0.87 to 0.94 now, against 0.92 to 0.95 on the finest one.

## Did not work

- Looking for a hole in the sheet. No area was missing.
