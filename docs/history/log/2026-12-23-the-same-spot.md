# A corner stands at the same spot each time it is drawn

23 December 2026 · Renderer

## Worked

- **White dots** under the caps of the wine towers and in the lantern's windows, only in the new way on the Mac. They have the colour of the sky (206 213 214): both are hollow, and one saw through them. What shows is found with a bare program ([only what shows](2026-12-23-only-what-shows.md)) and then drawn with its finish. Two programs may round a place differently, and it was thought that a Mac's compiler does. Where a triangle is smaller than a dot, the one that was found then misses its point, and its neighbour was left out.
- Moving the bare corners by one millionth in the container, which rounds alike by itself, makes the same dots in a copy of the lantern's windows.
- `alike` in [glsl.ts](../../../src/marquetry/glsl.ts) marks every corner's place `@invariant`: the card then has to come to the same place wherever the words are the same. No triangle more is drawn and none is left out.
- The shrubs behind the red fence at the esplanade are no fault. Drawn alone, the pieces match the real plant leaf by leaf (cover 0.099 against 0.101). The old way shows a sketch with fewer and larger leaves (0.087).

- **What really cured the dots** (22:39 UTC): the number of a triangle as the card tells it
  (`primitive_index`) is wrong for some of them on an M4, so others than those that show got their finish. With
  the number from the list, as containers have always had it, the dots are gone at the esplanade and at
  Sèvres. That path never ran in a container.

## Did not work

- `@invariant` did not cure the dots: they kept their value to the digit, which a matter of rounding would
  not have done.

- Looking for cracks between pieces of different steps: drawn alone, both shapes are whole.
- Asking for colours where a triangle covers the dot (`#pragma centroid`): no change, the dots were no colour of the shape.

## Open

- Why the card counts otherwise. With its number the bare draws share their corners, which is cheaper.
