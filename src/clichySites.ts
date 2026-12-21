// The paired bows and gallery in A45590 and A45499S. World metres.
// Origins are the break between the west wall and angled display.
export const bows = [
  { x: 37.8, z: 149.45 },
  { x: 36.9, z: 176.5 },
]
export const turn = 2.13,
  depth = 8.7,
  width = 10.56
export const gallery = {
  north: bows[0].z + turn,
  south: bows[1].z + turn - depth,
  west: 42.5,
  east: 46.1,
  edge: 42.08,
  back: 46.76,
  tread: 0.385,
  rise: 0.125,
  count: 6,
  half: 0.68,
  entry: 159.45,
  exit: 161.05,
  piers: [155.06, 160.16, 161.94, 166.84],
}
export const level = gallery.count * gallery.rise
export function inClichy(x: number, z: number, pad = 0.32) {
  if (x < 31 || x > 50 || z < 139 || z > 181) return false
  for (const bow of bows) {
    const u = x - bow.x,
      v = z - bow.z
    if (
      u > -0.45 - pad &&
      u < width + pad &&
      v > turn - depth - pad &&
      v < turn + pad &&
      v < u + 0.2 + 1.415 * pad
    )
      return true
  }
  if (x > 31.41 - pad && x < 34.99 + pad && z > 151.62 - pad && z < 161.5 + pad) return true
  if (x > 39.8 - pad && x < 45.64 + pad && z > 178.6 - pad && z < 179.78 + pad) return true
  const g = gallery
  if (z < g.north - pad || z > g.south + pad) return false
  const span = g.tread * g.count
  if (x < g.edge - span - pad || x > g.back + span + pad) return false
  // Inclined turf on either side of the steps, then the flower edges.
  if (x < g.west - 0.2 + pad && Math.abs(z - g.entry) > g.half - pad) return true
  if (x > g.east - 0.59 - pad && Math.abs(z - g.exit) > g.half - pad) return true
  if (x > g.west - 0.2 - pad && x < g.east + 0.2 + pad)
    for (const pier of g.piers)
      if (
        Math.abs(z - pier) < 0.18 + pad &&
        Math.min(Math.abs(x - g.east), Math.abs(x - g.west)) < 0.18 + pad
      )
        return true
  if (Math.hypot(x - 43.6, z - 161.55) < 0.46 + pad) return true
  return false
}
export function clichyHeight(x: number, z: number) {
  const g = gallery
  if (z < g.north || z > g.south) return 0
  return Math.max(
    0,
    level + (Math.min(0, x - g.edge + 0.5 * g.tread, g.back - x + 0.5 * g.tread) * g.rise) / g.tread,
  )
}
