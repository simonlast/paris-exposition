# Branches without a place

24 December 2026 · Renderer

- **Found.** The squares of the large shadow map in the middle of the fair never got all their shapes on a hosted machine
  ([shadow map from a Mac](2026-12-23-shadow-map-from-a-mac.md)). One sixteenth of square 27 asked for 270 million triangles, 99 in
  100 of them branches (`Trees 0 · wood`). A set of trees that is filled again for each place of the eye has room for
  hundreds of copies. Until it is filled they all stand at the origin in full size, and the card was told of them at
  once. A visitor's first picture fills the sets before anything is chosen. The build draws no picture, so there they
  stayed. In the map one sees a tangle of branches over the river at the origin.

## Worked

- `travel` in `src/marquetry/joined.ts` tells the card where such copies stand as soon as it knows them, and once more
  before the map is drawn at build.
- Each square is drawn in 16 pieces at build, so that no list can be too short for one.
