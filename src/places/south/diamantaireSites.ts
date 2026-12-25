import type { Move, Solid } from './solid.ts'
import { gateSolids } from './ironGateSites.ts'
import { rail } from './brickSites.ts'
import { kioskSolids } from './kioskSites.ts'

// The round roof in the aerial of 24 May 1925, 33 m north of the wine tower.
// The plan's number 36 in the eastern trees marks something else. Its shape was
// drawn from A47961S, A47963 and A47092S, which stand too close to tell size from
// distance. A45560S sees it with the Louvre and the wine tower. Fitted together
// with A47963 (median 1 px) it is 8.3 m across, as in the aerial. `scale` and
// `rise` bring the drawn shape to that size.
export const dome = {
  x: -49.31,
  z: 267.32,
  corner: 3.55,
  wall: 3.39,
  step: 0.12,
  terrace: 5,
  scale: 1.17,
  rise: 1.105,
}
export const moves: Record<string, Move> = {
  '36': { x: dome.x, z: dome.z, w: 8.6, d: 8.6, h: 11.3 },
}
export const solids: Record<string, Solid[]> = {
  '36': [
    { x: 0, z: 0, r: 4.38 },
    ...gateSolids(dome.x, dome.z),
    ...kioskSolids(dome.x, dome.z),
    { x: rail.x - dome.x, z: rail.z - dome.z, w: rail.w, d: rail.d },
  ],
}
