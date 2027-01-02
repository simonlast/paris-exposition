# Trees are drawn like everything else

31 December 2026

**Why.** Simon: "it's probably worth just like burning this down so we get to a better state", about things that choose their detail by rules of their own. Trees had the most of those: the page listed each bunch of leaves for the visitor, once more for each mirror, had a coarse crown of its own for the river and another for the sun, and swapped trunks.

**What is new.** A tree is one shape of leaves and one of wood. Both bring their own levels, and the chooser on the card takes them a branch at a time, for the visitor, each mirror and the sun. The worker that listed bunches, `standIns.ts`, the coarse crowns, and the trees' part in the layers for mirrors are gone, some 1,900 lines. Only the leaves within 5 m of the eye are still listed one by one.

**Why their own levels.** The cutter simplifies surfaces. A crown has none, and a chestnut kept all its 506,000 triangles up to 27 m. Its wood is ten thousand thin tubes and kept 159,000 at 60 m. Triangles for one chestnut now, leaves and wood, counted on a bench in a container:

| Distance | Leaves  | Wood    |
| -------- | ------- | ------- |
| 4 m      | 684,000 | 202,000 |
| 9 m      | 556,000 | 112,000 |
| 25 m     | 322,000 | 11,700  |
| 60 m     | 138,000 | 352     |
| 130 m    | 14,000  | 108     |
| 300 m    | 3,500   | 46      |

**What looks different.** Mirrors and the sun see the leaves that a visitor would see from there, not a rough crown. Side by side from 4 to 300 m the picture differs no more than two pictures of leaves do that move in the wind.

**Traps.**

- The list of directions in a geometry has to be called `normal`. With another name three.js lit each leaf flat, and far trees went dark.
- Levels have to get further off one after the other. Plainer leaves and fewer leaves are two ladders, so they are put in one order.
- A page without WebGPU has nobody to choose pieces, so `plain.ts` gives each tree one level by its distance there. Only we see such pages. The sun and the mirrors have a plainer one than the eye, or each of them drew every leaf of the nearest trees and a first picture took eight minutes.

**Not measured here:** frame times, which only the Mac mini can tell. `shape.ts` has changed, so all shapes are cut anew, and the shaders of trees have changed, so the pack of programs is made anew.
