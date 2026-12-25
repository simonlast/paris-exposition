# Tree shadows soften with distance

22 December 2026 · Light and trees

## Worked
- The edge of every sun shadow now widens with the distance from caster to wall or ground (`sunShadow` in `src/renderer/shadow.ts`). Three depth comparisons ask whether the caster is 1, 3 or 7 m away, and the filter widens to suit. No extra pass or texture.
- Small gaps in a crown throw round spots of light on walls, as they do in life.
- The widest radius is 10 cm, twice what the sun's disc gives. Our crowns cast from fewer, larger leaves, and the 1925 plates were long exposures.
- Fully lit ground takes fewer lookups than before, which pays for the wide filter.

## Did not work
- Eight lookups in the wide filter: the round spots broke up into dots on plain walls. Sixteen are clean. Leaves use five, because their own texture hides the grain.

## Open
- Beyond 38 m the fixed map of the whole site has one width for all casters.
