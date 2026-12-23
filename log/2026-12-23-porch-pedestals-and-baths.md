# Leaves on the Petit Palais pedestals, and two floating baths

23 December 2026 · Views out of the fair

## Worked
- **The corner leaves of the two pedestals** beside the porch of the Petit Palais looked like crumpled cloth. Plate 6 of Guérinet's album has one in raking sun: long flutes leave the lip together, swing outwards and end in hooked tips along the foot, and a smaller leaf curls off the last of them into two tendrils. `cornerLeaf` in `src/petit/basement.ts` holds each ridge as a line with a width and a height. The sheet over the bowl bends its upright lines along the flutes, so no ridge is cut into steps.
- **The two floating baths** upstream of the Pont de la Concorde are `src/river/baths.ts`: the Bains Deligny, 86 by 27 m, and a smaller one of 52 by 18 m nearer the bridge. A-144_0005 of 24 May 1925 gives their plans, roofs, the arcade of 24 arches, the footways hung across the pool, the posts and the ties. A roof or a waterline is not on the plane that the photograph was laid on, so each was moved by its height, in the scale of the obelisk.

- **A line of light across the porch's foot.** At z -277.7 everything to the right was warmer and brighter, wall, steps and pedestal alike. The box of probes for the porch also held the outer faces of its piers, so they took the light of the porch. It now ends between the jambs of the arch and gives way to the street's light there (`shapes` and `fronts` in `src/renderer/bounce.ts`, no new bake).

## Learned
- The list of open things asked for a band of putti on the pedestals. The plate shows a plain bowl between the leaves, so there is none.
- Inferred: the river side of both baths, which goes on with the plain boards of their ends, and the colours.

## Open
- The group of figures on each pedestal belongs to the statues thread.
