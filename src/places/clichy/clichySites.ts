import { clichyFloor } from '../../ground/clichyFloor.ts'
// Height of the court's paving, where it is level.
export const courtFloor = clichyFloor(40, 185)
// The paired pavilions and their gallery. World metres. The aerial plan of
// 24 May 1925 gives both outlines, and A45590, A45499S and A45568S solved
// together put the display corners within 30 cm of them. The northern one is set by
// A45568S, A45590, A45571X and A45499S solved in one go, with the woman with the
// sword and Lambert's fence between them.
// Origins are the break between the west wall and angled display.
export const bows = [
  { x: 40.4, z: 160 },
  { x: 40.1, z: 194.36 },
]
export const turn = 2.13,
  depth = 15.7,
  width = 11.7
// The gilded pylon on either west wall, from its corner to its axis. The
// northern one from A45571X, A45590 and A45568S together, the southern one from
// A45499S.
export const pylons = [-5.2, -6.4]
const north = bows[0].z + turn,
  south = bows[1].z + turn - depth
export const gallery = {
  north,
  south,
  // Axes of the two rows of piers. A45590 from the avenue and A45571X from the
  // shops, solved together, and the roof in the air photograph agree on them.
  west: 47.8,
  east: 50.55,
  // Underside of the beams, and top of the roof over them, both from the level of
  // the court. A47098 gives the same heights, level with the heads of the windows.
  soffit: 3.34,
  roof: 4.02,
  // Broader bays join it to either pavilion, on a line further west. No plate
  // shows a pier between the one by the way through and the southern bay.
  porch: 46.3,
  porches: [165.4, 177.4],
  edge: 44.46,
  // Front of the kerb at the foot of the bank. The steps run out 70 cm beyond it.
  // A45568S and A45590 agree to 10 cm, and the threshold stones of A45590 end there.
  bank: 43.02,
  // The paving runs on to the arcade, level with this gallery. A45571X, A47098.
  back: 52,
  tread: 0.36,
  rise: (0.58 - courtFloor) / 6,
  count: 6,
  half: 0.68,
  entry: 172.2,
  exit: 171,
  piers: [165.4, 169.95, 172.05, 177.4],
  // The bay south of the way through is open towards the shops in A45571X.
  eastPiers: [165.4, 169.95, 172.05, 177.4],
}
// The flower beds take in the piers. Each runs from either pavilion to the way
// through, with a stone edge toward the walk. A45571X.
export const beds = [
  { from: 45.25, to: 48.42, gap: [169.72, 172.9] },
  { from: 50.36, to: 50.94, gap: [169.74, 172.26] },
] as const
// The gallery's floor where it meets the arcade, above the avenue. It falls towards the
// steps: their six noses in A45590 end at 0.55 to 0.58 m, the foot of the piers in A45571X
// lies at 0.66, and the walk behind, level with it, at 0.75. The court is lower still:
// see `courtFloor`.
export const level = 0.75
const head = 0.58
export const fall = (level - head) / (gallery.back - gallery.edge)
export const floorAt = (x: number) =>
  level - Math.min(level - head, Math.max(0, gallery.back - x) * fall)
// The planted terrace south of the second pavilion. A45499S.
// It is the northern bank of La Maîtrise's terrace. Only the jar by the
// window and the row of flowers behind the turf belong to this plot.
export const terrace = { x: 44.92, east: 51, z: 196.62, south: 200.95, high: 0.8 }
export const jar = { x: 44.8, z: 197.36 }
export function inClichy(x: number, z: number, pad = 0.32) {
  if (x < 38 || x > 56 || z < 143 || z > 203) return false
  for (const [i, bow] of bows.entries()) {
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
    if (u > -1.25 - pad && u < 0 && Math.abs(v - pylons[i]) < 2.1 + pad) return true
  }
  const t = terrace
  if (x > t.x - 1.55 - pad && x < t.east + pad && z > t.z - pad && z < t.south + pad) return true
  const g = gallery
  if (z < g.north - pad || z > g.south + pad) return false
  const span = g.tread * g.count
  if (x < g.edge - span - pad || x > g.back) return false
  if (x < g.bank - pad && Math.abs(z - g.entry) > g.half + 0.27 + pad) return false
  // Inclined turf on either side of the steps, then the flower beds.
  if (x < beds[0].from + pad && Math.abs(z - g.entry) > g.half - pad) return true
  for (const { from, to, gap } of beds)
    if (x > from - pad && x < to + pad && (z < gap[0] + pad || z > gap[1] - pad)) return true
  if (x > g.west - 0.2 - pad && x < g.east + 0.2 + pad)
    for (const [row, piers] of [
      [g.west, g.piers],
      [g.east, g.eastPiers],
    ] as const)
      if (Math.abs(x - row) < 0.18 + pad && piers.some((at) => Math.abs(z - at) < 0.18 + pad))
        return true
  if (Math.hypot(x - figure.x, z - figure.z) < 0.36 + pad) return true
  return false
}
// The seated stone figure behind the entrance bay, where the lines of sight of A45571X and A47098 cross.
export const figure = { x: 49.14, z: 171.16 }
export function clichyHeight(x: number, z: number) {
  const g = gallery
  if (z < g.north || z > g.south) return 0
  if (x > g.back) return 0
  // The lowest tread lies just below the avenue, though above the court.
  // Beside the steps the bank climbs from its kerb.
  if (x < g.bank && Math.abs(z - g.entry) > g.half + 0.27) return 0
  const y = floorAt(x) + (Math.min(0, x - g.edge + 0.5 * g.tread) * g.rise) / g.tread
  return y > courtFloor ? y : 0
}
