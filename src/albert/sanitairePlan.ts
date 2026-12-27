import type { P } from '../outer/alsace.ts'

// The washrooms of the French village, L 120 on plate IX, in metres of that plate: x runs east,
// z south to the river. A45619S shows the east end and the side to the street, A47999 the west end.
// The two cameras put the wall to the street 0.5 m further south than the plate draws it.
export const walls = { west: -23.55, east: -17.2, north: -8.1, south: -4.62, cant: 0.48 } as const
export const heights = {
  step: 0.07,
  flare: 0.55,
  wall: 2.76,
  slab: [2.93, 3.16],
  tier: 3.37,
  upper: 3.6,
  lip: 3.66,
} as const
// The outline with its corners cut, `out` metres outside the walls, against the clock.
export function ring(out: number, cant: number = walls.cant): P[] {
  const [w, e, n, s] = [walls.west - out, walls.east + out, walls.north - out, walls.south + out]
  const c = Math.max(0.01, cant)
  return [
    [w + c, s],
    [e - c, s],
    [e, s - c],
    [e, n + c],
    [e - c, n],
    [w + c, n],
    [w, n + c],
    [w, s - c],
  ]
}
export function sanitaireHit(x: number, z: number, pad: number) {
  const { west, east, north, south, cant } = walls
  if (x < west - pad || x > east + pad || z < north - pad || z > south + pad) return false
  const u = Math.max(0, west + cant - x, x - (east - cant)),
    v = Math.max(0, north + cant - z, z - (south - cant))
  return u + v < cant + pad * 1.42
}
