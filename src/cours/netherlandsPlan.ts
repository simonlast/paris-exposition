// The Dutch pavilion by J. F. Staal, in metres. x points to the river, z west
// along the plot towards visitors, and z = 0 is the front wall. Read off
// Staal's plan, whose scale (2.04 cm to a pixel of the scan) follows from the
// bricks and from four photographs solved together. See docs/places/cours-la-reine.md.
export const holland = {
  // The gable end stands at the Concorde end of plot 67.
  east: 13.57,
  // Paving lies a little above the gravel, so that the pools can hold water.
  lift: 0.1,
  floor: 0.25,
  wall: 5.45,
  sill: 2.69,
  box: { half: 3.98, out: 0.84, low: 1.575, top: 4.3 },
  eave: { low: 4.3, top: 4.56, half: 5.47, out: 2.86 },
  gable: { front: -9.45, back: -10.3, foot: 4.3, half: 4.62, spring: 12.74, neck: 2.21, apex: 13.84 },
  annex: { back: -11.9, inner: 2.65, low: 0.42, top: 3.06 },
  screen: { near: -13.1, back: -13.55, half: [4.47, 4.38] },
  porch: { half: 1.24, clear: 0.84, out: 1.86 },
  pool: { x0: 2.75, x1: 7.1, z0: 2.7, z1: 11.5, wall: 0.4, top: 0.24, water: -0.07 },
  planter: { x0: 2.75, x1: 7.65, front: 2.76, back: -10.3, top: 0.95, shoulder: 1.7, low: 0.8 },
  steps: [
    [3.85, 0.13],
    [3.35, 0.25],
  ],
  piers: { x0: 1.17, x1: 2.66, deep: 0.5, top: 0.27, west: [10.72, 9.06, 7.4, 5.74, 4.08] },
  // Inside faces of the hall.
  hall: { half: 5.04, front: -0.42, back: -9.3 },
}
const box = (x: number, z: number, x0: number, x1: number, z0: number, z1: number, pad: number) =>
  x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad

export function hollandHit(x: number, z: number, pad: number) {
  const { pool, planter, piers, hall, porch, wall, annex, screen } = holland
  const u = Math.abs(x)
  // Through the porch into the hall, whose furniture stands along the walls.
  if (z > hall.back && z < porch.out + 0.2) {
    if (u < porch.clear - 0.8 * pad && z > hall.front - pad) return false
    if (z < hall.front - pad && z > hall.back + pad && u < hall.half - pad) {
      return (
        // Sofa on its podium, long benches and the cupboards beside the door.
        box(u, z, 0, 1.75, -8.4, -7.05, pad) ||
        z < -7.35 + pad ||
        box(u, z, 3.5, 4.1, -6.5, -2.2, pad) ||
        box(u, z, 4.2, hall.half, -1.35, 0, pad)
      )
    }
  }
  return (
    box(u, z, pool.x0, pool.x1 + pool.wall, pool.z0, pool.z1 + pool.wall, pad) ||
    box(u, z, 1.62, pool.x1, pool.z1, pool.z1 + pool.wall, pad) ||
    piers.west.some((w) => box(u, z, piers.x0, piers.x1, w - piers.deep, w, pad)) ||
    box(u, z, planter.x0, planter.x1, planter.back, planter.front, pad) ||
    box(u, z, planter.shoulder, planter.x0, 2.25, planter.front, pad) ||
    box(u, z, 0, wall, annex.back, 0, pad) ||
    box(u, z, porch.clear, porch.half, 0, porch.out, pad) ||
    box(u, z, 0, 4.45, screen.back, screen.near, pad)
  )
}
// Paving, two steps, porch and hall.
export function hollandHeight(x: number, z: number) {
  const { lift, steps, floor, pool, planter } = holland
  const u = Math.abs(x)
  if (u > planter.x0 || z > pool.z1 + 1.6 || z < -9.4) return 0
  if (z > pool.z1 + 1.2) return (lift * (pool.z1 + 1.6 - z)) / 0.4
  const [low, high] = steps
  if (z > low[0] + 0.15) return lift
  if (z < high[0] - 0.15) return lift + floor
  return lift + (floor * (low[0] + 0.15 - z)) / (low[0] - high[0] + 0.3)
}
