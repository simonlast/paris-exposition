# The goods of six bridge shops came all at once

24 December 2026 · Pont Alexandre III, windows

## Worked

- The Simultané, Émaillés, Kiss, Max, Batik, Herbst and Weil windows filled at one stroke 45 m away, where a dress is some 30 dots tall. `src/street.ts` switched their materials there, a rule from before shapes were drawn in pieces. Now they are always there when drawn in pieces, and get simpler by themselves. The old way of drawing keeps its 45 m.
- `npm run check:walkup -- goods` holds the Simultané goods from 90 to 12 m against the finest shapes with as many dots: right at all fifteen distances.
- Such switches are easy to miss: `keepFinest` (src/renderer/finest.ts) only finds those made with `T.LOD`. This one was found by looking for `visible =` beside a distance in `src`. The others found that way belong to plants, which choose in classes of their own.

## Open

- Held against a picture with 25 times the dots, the goods look alike too, but the dark coat at the left of Simultané shows pale stripes from about 30 m on, where it should be plain. The same happens with the finest shapes, so it is not the pieces. Most likely it is the shared picture of the shop's prints, in whose small sizes neighbours run into the coat (inferred, not looked up in the picture). More room round each print in `simultane.webp`, filled with its own colour, should mend it.

## Worked, later the same day

- Everything that still vanishes at a set distance in the new way was listed from the open scene (the `T.LOD` that `keepFinest` leaves, 665 of them in six kinds) and the largest of its connected parts measured. Toys (0.45 m at most, gone at 180 to 240 m), nails and small leaves are one to three dots when they go. **The Austrian wares were not: among the cups stand shelves of 4 m and panels of 10 m, which went at 78 m, up to 150 dots tall.** Now wood, plaster and cloth stay (some 16,000 triangles at 50 m), and cups, glasses and leaves go at 240 m.
- The measure that finds such things is the largest connected part, not the size of the whole set.
