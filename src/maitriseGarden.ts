import { galerie, walk } from './galerie/layout.ts'
// World metres. The gallery terrace is independent of the pavilion's
// three entrance flights. June stair A45572S, reverse A45532S. A47095
// constrains the south flight. The northern end is provisional.
export const gardenFigure = { x: 35.98, z: 208.12 }
export const terrace = {
  head: 44.92,
  axis: 208.1,
  half: 2.77,
  urn: 3.525,
  height: 0.8,
  rear: galerie.wall,
  north: 196.5,
  south: 235.8,
  // Extend the aisle just past the footing of the last pier at Z235.995.
  aisleEnd: 236.18,
  wall: 218.89,
  west: 37.92,
  turf: 213.3,
  tread: 0.3,
  count: 6,
}
// The planted island before the south flight, read from A47095 to about 2 m.
export const frontPlot = { x: 31.4, z: 243.6, w: 7, d: 3.6 }
// Eight small rounded plots in two rows beside the way to the west steps, from
// the air photograph of 24 May 1925. That photograph sets the whole pavilion
// 2.3 m farther north than the scene, so the plots keep their distance from
// its axis. A47206S agrees to half a
// metre, and shows them grown together by summer.
export const shrubPlots = [-5.85, 5.95].flatMap((side) =>
  [
    { x: 13.7, w: 2.5, d: 2.1 },
    { x: 16.5, w: 2.6, d: 2.9 },
    { x: 19.35, w: 2.95, d: 3.2 },
    { x: 22.9, w: 3.5, d: 3.3 },
  ].map((p) => ({ ...p, z: 228.89 + side })),
)
// A wedge of lawn between the southern row and the curve of the road.
export const wedgeLawn: [x: number, z: number][] = [
  [13.8, 238.3],
  [25.6, 237.9],
  [27.4, 239.2],
  [21.6, 243.3],
  [18.4, 242.2],
]
const { north, south, head, axis, half, height, rear, tread, count, wall, turf, west } = terrace
const run = (count - 1) * tread
// A flight closes the south end. To the north the terrace runs on, level, into
// the walk before the arcade.
export const gardenEnds = [{ z: south, sign: 1, left: 48.27, right: 55.6 }]
// East outline of the octagon at ground level.
export function terraceEdge(z: number) {
  if (z <= wall) return head
  const dz = Math.abs(z - 228.89)
  return dz <= 2.15 ? 51.38 : Math.min(50.9, 55.05 - dz)
}
export function maitriseGardenHeight(x: number, z: number) {
  if (x > rear || x < head - run - tread || z < north - run - tread || z > south + run + tread) return 0
  const rise = (d: number) => height * Math.max(0, Math.min(1, 1 + (d - tread / 2) / (count * tread)))
  for (const e of gardenEnds)
    if (x >= e.left && x <= e.right && (z - e.z) * e.sign > -tread) return rise((e.z - z) * e.sign)
  if (z < north || z > (x >= gardenEnds[0].right ? terrace.aisleEnd : south)) return 0
  if (Math.abs(z - axis) <= half) return rise(x - head)
  return x >= terraceEdge(z) ? height : 0
}
// The gallery controls its own piers and windows. A visitor on either
// approach can pass through the clear width between the stair cheeks.
export function inMaitriseGarden(x: number, z: number, pad = 0.32) {
  if (Math.abs(x - frontPlot.x) < frontPlot.w / 2 + pad && Math.abs(z - frontPlot.z) < frontPlot.d / 2 + pad) return true
  if (shrubPlots.some((p) => Math.hypot((x - p.x) / (p.w / 2 + pad), (z - p.z) / (p.d / 2 + pad)) < 1)) return true
  if (
    Math.abs(x - (gardenFigure.x - 0.419)) < 1.78 + pad &&
    Math.hypot(
      (x - (gardenFigure.x - 0.419)) / (1.78 + pad),
      (z - (gardenFigure.z + 0.526)) / (3.02 + pad),
    ) < 1
  )
    return true
  if (x > 38.2 - pad && x < 44.6 + pad && z > 238.89 - pad && z < 241.71 + pad) return true
  if (x > rear + pad || x < west - pad || z < north - run - 0.5 - pad || z > south + run + 0.5 + pad)
    return false
  if (z > turf - pad && z < wall + pad && x < head + 0.18 + pad) return true
  if (z > terrace.aisleEnd - 0.16 - pad && z < terrace.aisleEnd + pad && x > gardenEnds[0].right - pad)
    return true
  // The railing along the north edge, up to the walk.
  if (Math.abs(z - north) < 0.16 + pad && x > head - pad && x < walk.west + pad) return true
  const flank = Math.abs(z - axis)
  if (z > north - pad && z < wall + pad && flank > half - pad) {
    if (x > head - run - 0.25 - pad && x < head + 0.18 + pad) return true
    if (x > head - 0.46 - pad && x < head + 0.73 + pad && flank < half + 1.33 + pad) return true
  }
  for (const e of gardenEnds) {
    const along = (z - e.z) * e.sign
    if (along < -0.16 - pad || along > run + 0.22 + pad) continue
    if (Math.min(Math.abs(x - e.left), Math.abs(x - e.right)) < 0.16 + pad) return true
    if (along < pad && x > terraceEdge(e.z) - pad && (x < e.left || x > e.right)) return true
  }
  return false
}
