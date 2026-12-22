// The pavilion of the Alpes-Maritimes, R 56 on plan VI of the official report,
// in metres. x runs east along the avenue, z south towards it, and 0, 0 lies
// under the urn in the ring of pillars. The plan gives every wall, pillar and
// tree. Heights come from two of the ministry's photographs (159126, 159127).
export const alpes = {
  site: { x: 87.71, z: -174.33 },
  turn: 5.71,
  terrace: 0.13,
  // Convex outline of the paved terrace without its bow, and the step to the court.
  paving: [
    [-16.3, -5.65],
    [5.2, -5.65],
    [7.1, -3.2],
    [7.1, 3.2],
    [4.62, 5.5],
    [-4.7, 5.35],
    [-16.5, 4.95],
  ] as [number, number][],
  step: { x0: -4.3, x1: 5, z: -7 },
  bow: { x: 0, z: 1.02, r: 6.42 },
  pool: { x: -13.17, z: -0.52, r: 1.15, lip: 0.34 },
  // Pairs of pillars: middle, and the direction from one to the other in degrees.
  ring: [
    [-1.75, -3.36, -4],
    [1.52, -3.29, 14],
    [4.51, -1.79, 56],
    [4.48, 2.14, 118],
    [1.49, 3.49, 178],
    [-1.88, 3.15, 208],
    [-4.38, 1.61, 236],
    [-4.35, -1.91, -52],
  ] as [number, number, number][],
  walk: [
    [
      [-7.68, -2.23],
      [-10.19, -2.36],
    ],
    [
      [-7.64, 1.6],
      [-10.18, 1.46],
    ],
  ] as [number, number][][],
  jar: { x: 6.1, z: 4.9 },
  agaves: [
    [-13.2, 5.75],
    [-6, 6],
    [5.1, 6.75],
  ] as [number, number][],
  // Trunks inside the plot. The two behind them are in northTrees.json.
  trees: [
    [-0.03, -11.4],
    [4.21, -9.2],
  ] as [number, number][],
  // Closed rooms, for walking and for hiding markers: x0, z0, x1, z1, height.
  rooms: [
    [-15.9, -22.7, -10.05, -5.75, 4.4],
    [-10.4, -24.5, -3.5, -19.3, 6.6],
    [-3.6, -27.1, 7.7, -20.3, 4.2],
    [4.8, -21.4, 7.65, -16.5, 3.3],
    [2.6, -29.5, 7.9, -26.9, 4.2],
  ] as [number, number, number, number, number][],
}
const turn = (alpes.turn * Math.PI) / 180
export const alpesFrame = (x: number, z: number) => {
  const dx = x - alpes.site.x,
    dz = z - alpes.site.z
  return [dx * Math.cos(turn) - dz * Math.sin(turn), dx * Math.sin(turn) + dz * Math.cos(turn)]
}
const { paving, step, bow, pool, ring, walk, jar } = alpes
export const pillarPairs: [number, number, number][] = [
  ...ring,
  ...walk.flatMap((side) => side.map(([x, z]) => [x, z, 90] as [number, number, number])),
]
const onTerrace = (x: number, z: number, pad = 0) => {
  if (x > step.x0 - pad && x < step.x1 + pad && z > step.z - pad && z < -5) return true
  if (Math.hypot(x - bow.x, z - bow.z) < bow.r + pad && z > 4 && Math.abs(x) < 4.8) return true
  return paving.every(([ax, az], i) => {
    const [bx, bz] = paving[(i + 1) % paving.length]
    return ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / Math.hypot(bx - ax, bz - az) > -pad
  })
}
export function alpesHeight(x: number, z: number) {
  if (onTerrace(x, z)) return alpes.terrace
  return onTerrace(x, z, 0.25) ? alpes.terrace / 2 : 0
}
export function alpesHit(x: number, z: number, pad: number) {
  for (const [x0, z0, x1, z1] of alpes.rooms)
    if (x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad) return true
  // The cut corner of the entrance.
  if (x > -10.4 && z < -16.7 + pad && z > -20 && x + z * 1.08 < -25.4 + 1.47 * pad) return true
  for (const v of [-16.2, -13.45, -9.95, -5.95])
    if (Math.abs(x + 7.3) < 0.2 + pad && Math.abs(z - v) < 0.42 + pad) return true
  if (Math.hypot(x - pool.x, z - pool.z) < pool.r + pool.lip + pad) return true
  if (Math.abs(x) < 1.2 + pad && Math.abs(z) < 1.2 + pad) return true
  if (pillarPairs.some(([u, v]) => Math.hypot(x - u, z - v) < 0.5 + pad)) return true
  if (Math.hypot(x - jar.x, z - jar.z) < 0.55 + pad) return true
  // The trough under the relief.
  return Math.abs(x + 13.15) < 2.2 + pad && z > -5.8 && z < -5.2 + pad
}
