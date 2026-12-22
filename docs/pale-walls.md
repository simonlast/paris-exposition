# Pale walls: plaster that does not look like a 3D model

Most pavilions of 1925 were temporary. Their white walls were plaster or cast plates of staff on a timber frame, not stone. This page is what worked on Belgium, for anyone with another pale building.

> something's off with like the texture of the stone. It looks way too, something looks off, like it looks too fake and like a 3D model
>
> Simon, 22 December 2026, on the Belgian front in release 12

For the grain, joints and rain that all pale walls share since 22 December 2026, see [the shared method](materials.md#stone-cement-and-plaster-the-shared-method).

## Find out what it was first

La Construction moderne of 28 February 1926 says that Belgium was "de grandes plaques de staff sur une charpente en bois", with no imitation of stone. Our walls showed stone blocks, so no texture could have made them right.

## What made it look real, largest effect first

1. **Depth in the shapes.** Every shadow line of the plate is a real step: pilaster 20 cm before the wall, lining set back 9 cm, a second row of piers, a lobby behind the open doors. Read them from two photographs at once. One frontal plate alone puts everything that stands further back too low and too small.
2. **No sheen.** Roughness 1 and a third of the usual reflection.
3. **Plates that do not quite line up.** About 2.4 by 1.45 m, each tilted by up to a degree and slightly different in tone.
4. **Joints that are mostly stopped.** Some open for part of their length. Even thin dark lines all round look like a grid.
5. **Hollows and float strokes** that only show in raking light.
6. **Rain.** Soot streaks that start and stop, separate tails under a ledge, damp and splashed grit in the lowest metres.
7. **Edges knocked about**, at arm's length only.
8. **Darkness where the photograph is dark.** Windows and doorways must not show a pale wall or a glossy brown sheet.

## How to use it

Colour a part `0xdad0bf` (walls), `0xe2dac9` (ledges and blocks) or `0xcdc3b1` (sunk fields), or wrap parts of any colour in `finish('staff', …)` from `kit.ts`. The finish is a branch of the one facade program in `src/renderer/facade.ts`. Do not give a building a material of its own: the Cours-la-Reine is at the limit of what the hosted Mac draws fast.

## Look at it

At 2, 10 and 40 m, in raking sun and in shade, with a photograph beside it.

## Tried and dropped

- Pure white. It burns out in the sun and hides the surface.
- One cloudy tone over everything. A blind critic saw the same beige pattern on every plate.
- Joints of one width all round each plate.
