// The Pavillon de l'Élégance by Robert Fournez, R 58 on plan VII of the official
// report, in metres. x runs east along the front and z south, out of the door. 0, 0
// is the middle of the wall behind the porch. The plan gives the walls. Heights come
// from the ministry's photograph 159174 of the front, scaled on its two columns.
type P = [number, number]
export const elegance = {
  site: { x: 54.9, z: -168.4 },
  turn: 2.8,
  top: 9.72,
  // Front block over the porch, on two columns.
  block: { half: 4.65, front: 5.23, under: 4.05, ceiling: 4.6 },
  columns: { x: 4.19, z: 4.85, r: 0.385 },
  step: { half: 5.35, front: 5.9, rise: 0.16 },
  hall: { half: 8.45, front: -0.4, back: -21.1 },
  apse: { x0: -4.82, x1: 4.28, back: -24.2 },
  annex: { x1: 7.5, back: -23.5, top: 4.2 },
  // Edges of the white barrier between the columns, and the pots behind it.
  barrier: [-3.65, -2.4, -1.15, 0.05, 1.3, 2.5, 3.65],
  pots: [-3.5, -2.55, -1.5, 1.65, 2.4, 3.55],
  potsAt: 4.4,
}
const turn = (elegance.turn * Math.PI) / 180
export const eleganceFrame = (x: number, z: number): P => {
  const dx = x - elegance.site.x,
    dz = z - elegance.site.z
  return [dx * Math.cos(turn) - dz * Math.sin(turn), dx * Math.sin(turn) + dz * Math.cos(turn)]
}
// The hall, the room behind it and the block over the porch, for shade and flight.
export const eleganceSolids = [
  [0, -10.75, 16.9, 20.7],
  [-0.27, -22.65, 9.1, 3.1],
  [0, 2.4, 9.3, 5.6],
].map(([u, v, w, d]) => ({
  x: elegance.site.x + u * Math.cos(turn) + v * Math.sin(turn),
  z: elegance.site.z - u * Math.sin(turn) + v * Math.cos(turn),
  w,
  d,
  h: elegance.top,
  rot: -elegance.turn,
}))
const { step, hall, apse, annex, columns, barrier } = elegance
export const eleganceHeight = (x: number, z: number) =>
  Math.abs(x) < step.half && z > 0 && z < step.front ? step.rise : 0
export function eleganceHit(x: number, z: number, pad: number) {
  const inside = (x0: number, x1: number, z0: number, z1: number) =>
    x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad
  return (
    inside(-hall.half, hall.half, hall.back, hall.front) ||
    inside(apse.x0, apse.x1, apse.back, hall.back) ||
    inside(apse.x1, annex.x1, annex.back, hall.back) ||
    // The two piers of the west side.
    inside(-8.87, -hall.half, -15.35, -14.43) ||
    inside(-8.87, -hall.half, -7.07, -6.15) ||
    inside(-4.6, 4.6, hall.front, 0) ||
    // The ledges under the panels, the barrier with its pots, and the columns.
    inside(-7.4, -4.65, hall.front, 0) ||
    inside(4.65, 7.4, hall.front, 0) ||
    inside(barrier[0], barrier[6], 4.15, 4.9) ||
    [-1, 1].some((s) => Math.hypot(x - s * columns.x, z - columns.z) < columns.r + pad)
  )
}
