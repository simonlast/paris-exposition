// The plan of the Grand Palais, from IGN LiDAR HD (3 March 2023). Numbers only,
// so that walking can ask for it without loading the building.

export type Point = [x: number, z: number]
export const middle = -270.3

// A quarter of the outline, from the portal to the middle of the river front.
// The eastern corner is cut back in a hollow below the bronze horses.
export const cx = -92.5
export const arc = (dx: number, inset = 0) => -(151.9 + inset + (dx * dx) / 133)
export const arcs = [28.5, 24.2, 19.9, 15.6, 11.3, 7]
export const river = [
  [-43.4, -175.9],
  [-43.4, -167.4],
  [-46.4, -166.7],
  [-48.6, -165.4],
  [-51, -163.4],
  [-52.9, -161.2],
  [-54.2, -158.9],
  [-54.4, -156.7],
  [-62, -156.7],
  [-62, arc(30.5)],
  ...arcs.map((dx) => [cx + dx, arc(dx)]),
  [cx + 7, -151.4],
  [cx - 7, -151.4],
  ...[...arcs].reverse().map((dx) => [cx - dx, arc(dx)]),
  [-123, arc(30.5)],
  [-123, -156.7],
  [-130.3, -156.7],
  [-130.3, -159.6],
  [-133.6, -163.6],
  [-136.5, -165.3],
  [-136.5, -175.5],
] as Point[]
const mirror = ([x, z]: Point): Point => [x, 2 * middle - z]
export const front = -44.3,
  back = -134.2
export const porchEdge = 33.4

export const antinEnd: Point[] = [
  [-232.1, -204.5],
  [-231.8, -200.1],
  [-231.3, -197],
  [-229, -197.3],
  [-228.7, -194.8],
  [-219.8, -195.9],
  [-219.5, -193.4],
  [-218.8, -192.6],
  [-195.4, -195],
  [-194.7, -196.2],
  [-194.9, -198.3],
  [-186.1, -199.4],
  [-185.9, -201.8],
  [-185, -201.9],
  [-186.1, -212.4],
  [-187.1, -213.2],
  [-187.6, -213.3],
  [-187.8, -217],
  [-187.3, -218.7],
]

// Walls of the main building, walked with the building on the left.
const north = river.map(mirror)
const east: Point[] = [
  [front, -175.9],
  [front, middle + porchEdge],
  [front, middle - porchEdge],
  [front, 2 * middle + 175.9],
]
export const outline: Point[] = [
  ...east,
  ...north,
  [back, 2 * middle + 175.5],
  [back, -321.4],
  [-199, -321.4],
  [-200.5, -340],
  [-234.3, -340.6],
  [-244.6, -333],
  [-240.2, -280.6],
  [-243.6, -276.9],
  [-241, -253],
  [-236.8, -250],
  ...antinEnd,
  [back, -218.7],
  [back, -175.5],
  ...[...river].reverse(),
]

// The curved front towards the river: columns stand where its bays meet, in a wall set back by
// `recess` under the beam. Whether a stretch of the outline is one of those bays.
export const recess = 0.6
const onCurve = ([x, z]: Point) =>
  arcs.some((d) => Math.abs(Math.abs(x - cx) - d) < 0.01) && Math.abs(z - middle) > 100
export const curved = (i: number) => {
  const [a, b] = [outline[i], outline[(i + 1) % outline.length]]
  const along = Math.abs(a[0] - b[0])
  return onCurve(a) && onCurve(b) && along > 1 && along < 5
}

const sides = outline.map((a, i) => [a, outline[(i + 1) % outline.length]])

// Whether a visitor would stand in the palace or closer than `pad` to its walls.
export function palaisHit(x: number, z: number, pad: number) {
  let within = false
  for (const [[ax, az], [bx, bz]] of sides) {
    const dx = bx - ax,
      dz = bz - az
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
    if (Math.hypot(x - ax - t * dx, z - az - t * dz) < pad) return true
    if (az > z !== bz > z && x < ax + ((z - az) / dz) * dx) within = !within
  }
  return within
}
