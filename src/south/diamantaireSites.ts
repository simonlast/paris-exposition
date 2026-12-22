import type { Move, Solid } from './solid.ts'
import { gateSolids } from './ironGateSites.ts'
import { rail } from './brickSites.ts'
import { kioskSolids } from './kioskSites.ts'

// The round roof in the aerial of 24 May 1925, 33 m north of the wine tower.
// The plan's number 36 in the eastern trees marks something else. Its size comes
// from a joint fit of A47961S, A47963 and A47092S, median 3.7 px.
export const dome = { x: -50.5, z: 267.5, corner: 3.55, wall: 3.39, step: 0.12, terrace: 5 }
export const moves: Record<string, Move> = {
  '36': { x: dome.x, z: dome.z, w: 7.4, d: 7.4, h: 9.4 },
}
export const solids: Record<string, Solid[]> = {
  '36': [{ x: 0, z: 0, r: 3.75 }, ...gateSolids(dome.x, dome.z), ...kioskSolids(dome.x, dome.z),
    { x: rail.x - dome.x, z: rail.z - dome.z, w: rail.w, d: rail.d }],
}
