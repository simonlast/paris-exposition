# Why carving came out soft in the scene

22 December 2026 · Statues · branch claude/project-thread-bj2t79

## Worked

- `pack.py` started its rays 8 mm above the skin, so every cut shallower than that was as bright as the surface. They now start at 1.6 mm. Fingers, hair and petals shade themselves. Any statue packed before today gains from being packed again with `--shade 1`.
- Fine carving goes into the pictures only. Keep the vertices from before the carving as `base` in the solid, and `pack.py` builds the triangles from those: a clean outline, and 743 texels per metre instead of a map broken up at every petal.
- Stone grain no longer follows the axes, which looked like a square weave on a bare arm. Pits are round now, not L-shaped.
- Bronze has no pits and little grain, asked for by the thread that rebuilds the other statues.

## Did not work

- Blaming picture compression. The normals lose 3 degrees on average in WebP at quality 90, which does not show.

## Open

- Packed again so far: garland figure, mother and child, both of Italy's niche statues. The others need their solids.
