// The pavilion of the Alpes-Maritimes, R 56 on plan VI of the official report,
// in metres. x runs east along the avenue, z south towards it, and 0, 0 lies
// under the urn in the ring of pillars. The plan gives every wall, pillar and
// tree. Heights come from two of the ministry's photographs (159126, 159127).
export const alpes = {
  site: { x: 87.71, z: -174.33 },
  turn: 5.71,
  terrace: 0.13,
  // Convex outline of the paved terrace without its bow, and the step to the court. Its
  // kerb towards the avenue lies 0.8 m further out than on the plan (A45538).
  paving: [
    [-16.3, -5.65],
    [5.2, -5.65],
    [7.1, -3.2],
    [7.1, 3.2],
    [4.62, 6.3],
    [-4.7, 6.15],
    [-16.5, 5.75],
  ] as [number, number][],
  step: { x0: -4.3, x1: 5, z: -7 },
  bow: { x: 0, z: 1.82, r: 6.42 },
  // Smaller and 1.3 m nearer the wall than the plan draws it: A46198 shows all of it.
  pool: { x: -13.2, z: -1.82, r: 0.95, lip: 0.28 },
  // Pairs of pillars: middle, and the direction from one to the other in degrees. All
  // sixteen were solved from A45538 and A45539 together, starting from the plan. They
  // agree to 2 pixels in 2000 and lie 0.1 to 0.5 m from their places on the plan.
  ring: [
    [-1.75, -3.15, -4],
    [1.89, -3, 11],
    [4.5, -1.44, 65],
    [4.2, 2.13, 118],
    [1.7, 3.45, 169],
    [-1.94, 3.17, 195],
    [-4.65, 1.65, 228],
    [-4.54, -1.58, -43],
  ] as [number, number, number][],
  // Four pairs east of the pool, under two straight beams. A45538 shows that nothing
  // joins them to the ring.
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
  // East, north and foot. A45538 fixes the western one, 159126 the eastern.
  jars: [
    [-5.11, 5.87, 0.13],
    [3, 9, 0],
  ] as [number, number, number][],
  // Taken from A45538, with the way each one faces.
  chairs: [
    [-8.91, 7.17, 25],
    [-8.2, 7.89, 66],
    [-7.23, 7.35, 25],
    [-4.87, 7.26, -51],
    [-4.15, 7.31, 38],
  ] as [number, number, number][],
  agaves: [
    [-13.2, 6.5],
    [-5.38, 6.66],
    [2.2, 8.7],
  ] as [number, number][],
  // Trunks: the two before the terrace in A45538, and two in the court on the plan.
  // The two behind them are in northTrees.json.
  trees: [
    [-8.68, 5.95],
    [-4.15, 6.23],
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
const { paving, step, bow, pool, ring, walk, jars, trees } = alpes
// From the middle of a pair to each of its pillars.
export const apart = 0.4
export const pillarPairs: [number, number, number][] = [
  ...ring,
  ...walk.flatMap((side) => side.map(([x, z]) => [x, z, 90] as [number, number, number])),
]
const onTerrace = (x: number, z: number, pad = 0) => {
  if (x > step.x0 - pad && x < step.x1 + pad && z > step.z - pad && z < -5) return true
  if (Math.hypot(x - bow.x, z - bow.z) < bow.r + pad && z > 4.8 && Math.abs(x) < 4.8) return true
  return paving.every(([ax, az], i) => {
    const [bx, bz] = paving[(i + 1) % paving.length]
    return ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / Math.hypot(bx - ax, bz - az) > -pad
  })
}
export function alpesHeight(x: number, z: number) {
  if (onTerrace(x, z)) return alpes.terrace
  return onTerrace(x, z, 0.25) ? alpes.terrace / 2 : 0
}
// Tall shrubs that shut the view behind the ring (A45538).
export const shrubs: [number, number][] = [
  [2.6, -8.1],
  [5.9, -6.9],
  [7.9, -3.4],
  [8, 2.6],
]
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
  if (jars.some(([u, v]) => Math.hypot(x - u, z - v) < 0.35 + pad)) return true
  if (trees.some(([u, v]) => Math.hypot(x - u, z - v) < 0.2 + pad)) return true
  // The tall shrubs behind the ring.
  for (let i = 1; i < shrubs.length; i++) {
    const [[ax, az], [bx, bz]] = [shrubs[i - 1], shrubs[i]]
    const [u, v] = [bx - ax, bz - az]
    const t = Math.min(1, Math.max(0, ((x - ax) * u + (z - az) * v) / (u * u + v * v)))
    if (Math.hypot(x - ax - t * u, z - az - t * v) < 0.3 + pad) return true
  }
  // The trough under the relief.
  return Math.abs(x + 13.15) < 2.2 + pad && z > -5.8 && z < -5.2 + pad
}

// Measured in A46198, A45538 and A45539 against the wall and the ring.
export const niche = { x: -12.97, z: -5.75, foot: 0.38, wide: 3.8, high: 2.86, deep: 0.22 }
export const pier = {
  apothem: 0.496,
  corner: 0.527,
  outer: 1.2,
  tip: 1.37,
  panel: { wide: 0.38, foot: 0.63, high: 1.24 },
  // Top of the shaft, over the paving.
  head: 3.05,
}
// Rim of the urn on the pier, above the terrace. Its flowers follow this. The lobes reach
// 0.65 m from the middle, by A45538.
export const urn = { high: 3.85, r: 0.55 }
// Boxes on the corners of the pier: from, to and height.
export const steps = [
  [0.48, 0.78, 1.05],
  [0.78, 1.07, 0.7],
  [1.07, 1.36, 0.36],
] as [number, number, number][]
