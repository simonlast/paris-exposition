// The paired pavilions and their gallery. World metres. The aerial plan of
// 24 May 1925 gives both outlines, and A45590, A45499S and A45568S solved
// together put the display corners within 30 cm of them.
// Origins are the break between the west wall and angled display.
export const bows = [
  { x: 40.2, z: 159.7 },
  { x: 39.95, z: 194.06 },
]
export const turn = 2.13,
  depth = 15.7,
  width = 11.7
// The bronze pylon on the west wall, from its corner to its axis.
export const pylon = -6.4
const north = bows[0].z + turn,
  south = bows[1].z + turn - depth
export const gallery = {
  north,
  south,
  // Axes of the two rows of piers.
  west: 46.62,
  east: 50.05,
  // Broader bays join it to either pavilion, on a line further west.
  porch: 45.36,
  porches: [165.4, 177.4],
  edge: 44.42,
  // The paving runs on to the arcade, level with this gallery. A45571X, A47098.
  back: 52,
  tread: 0.385,
  rise: 0.125,
  count: 6,
  half: 0.68,
  entry: 172,
  exit: 171.4,
  piers: [165.4, 170.3, 172.5, 175.2, 177.4],
  // The bay south of the way through is open towards the shops in A45571X.
  eastPiers: [165.4, 170.3, 172.5, 177.4],
}
export const level = gallery.count * gallery.rise
// The planted terrace south of the second pavilion. A45499S.
// It is the northern bank of La Maîtrise's terrace. Only the jar by the
// window and the row of flowers behind the turf belong to this plot.
export const terrace = { x: 44.92, east: 51, z: 196.62, south: 200.95, high: 0.8 }
export const jar = { x: 44.62, z: 197.4 }
export function inClichy(x: number, z: number, pad = 0.32) {
  if (x < 38 || x > 56 || z < 143 || z > 203) return false
  for (const bow of bows) {
    const u = x - bow.x,
      v = z - bow.z,
      w = 2 * turn - depth - v
    if (
      u > -0.22 - pad &&
      u < width + pad &&
      v > turn - depth - pad &&
      v < turn + pad &&
      v < u + 0.2 + 1.415 * pad &&
      w < u + 0.2 + 1.415 * pad
    )
      return true
    // The low block at the foot of the pylon.
    if (u > -1.25 - pad && u < 0 && Math.abs(v - pylon) < 2.1 + pad) return true
  }
  const t = terrace
  if (x > t.x - 1.55 - pad && x < t.east + pad && z > t.z - pad && z < t.south + pad) return true
  const g = gallery
  if (z < g.north - pad || z > g.south + pad) return false
  const span = g.tread * g.count
  if (x < g.edge - span - pad || x > g.back) return false
  // Inclined turf on either side of the steps, then the flower edges.
  if (x < g.west - 0.2 + pad && Math.abs(z - g.entry) > g.half - pad) return true
  if (x > g.east - 0.59 - pad && x < g.east + 0.72 + pad && Math.abs(z - g.exit) > g.half - pad)
    return true
  if (x > g.west - 0.2 - pad && x < g.east + 0.2 + pad)
    for (const [row, piers] of [
      [g.west, g.piers],
      [g.east, g.eastPiers],
    ] as const)
      if (Math.abs(x - row) < 0.18 + pad && piers.some((at) => Math.abs(z - at) < 0.18 + pad))
        return true
  if (Math.hypot(x - figure.x, z - figure.z) < 0.46 + pad) return true
  return false
}
// The seated stone figure behind the entrance bay.
export const figure = { x: 47.6, z: 173.1 }
export function clichyHeight(x: number, z: number) {
  const g = gallery
  if (z < g.north || z > g.south) return 0
  if (x > g.back) return 0
  return Math.max(0, level + (Math.min(0, x - g.edge + 0.5 * g.tread) * g.rise) / g.tread)
}
