// The paired pavilions and their gallery. World metres. The aerial plan of
// 24 May 1925 gives both outlines, and A45590, A45499S and A45568S solved
// together put the display corners within 30 cm of them.
// Origins are the break between the west wall and angled display.
export const bows = [
  { x: 40.2, z: 159.7 },
  { x: 40.15, z: 194.4 },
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
  // The paving runs on to the river road, level with the gallery. A45571X.
  back: 53,
  tread: 0.385,
  rise: 0.125,
  count: 6,
  half: 0.68,
  entry: 172,
  exit: 171.4,
  piers: [165.4, 170.3, 172.5, 175.2, 177.4],
}
export const level = gallery.count * gallery.rise
// The planted terrace south of the second pavilion. A45499S.
export const terrace = { x: 45.32, east: 51, z: 196.62, south: 201.5, high: 0.828 }
export function inClichy(x: number, z: number, pad = 0.32) {
  if (x < 38 || x > 54 || z < 143 || z > 203) return false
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
  if (x < g.edge - span - pad || x > g.back + span + pad) return false
  // Inclined turf on either side of the steps, then the flower edges.
  if (x < g.west - 0.2 + pad && Math.abs(z - g.entry) > g.half - pad) return true
  if (x > g.east - 0.59 - pad && x < g.east + 0.72 + pad && Math.abs(z - g.exit) > g.half - pad)
    return true
  // A low wall closes either end of the platform beyond the pavilions.
  if (x > bows[0].x + width && Math.min(z - g.north, g.south - z) < 0.2 + pad) return true
  if (x > g.west - 0.2 - pad && x < g.east + 0.2 + pad)
    for (const pier of g.piers)
      if (
        Math.abs(z - pier) < 0.18 + pad &&
        Math.min(Math.abs(x - g.east), Math.abs(x - g.west)) < 0.18 + pad
      )
        return true
  if (Math.hypot(x - figure.x, z - figure.z) < 0.46 + pad) return true
  return false
}
// The seated stone figure behind the entrance bay.
export const figure = { x: 47.6, z: 173.1 }
export function clichyHeight(x: number, z: number) {
  const g = gallery
  if (z < g.north || z > g.south) return 0
  return Math.max(
    0,
    level + (Math.min(0, x - g.edge + 0.5 * g.tread, g.back - x + 0.5 * g.tread) * g.rise) / g.tread,
  )
}
