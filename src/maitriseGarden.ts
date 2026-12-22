import { galerie, walk } from './galerie/layout.ts'
// World metres. The gallery terrace is independent of the pavilion's
// three entrance flights. June stair A45572S, reverse A45532S. A47095
// constrains the south flight. The northern end is provisional.
export const gardenFigure = { x: 35.98, z: 208.12 }
// The lawn round it, with a curved stone edge. Its east side and north point
// are read from A45572S. The rest lies outside that frame and is estimated.
export const figureLawn: [x: number, z: number][] = [
  [36.55, 202.75],
  [37.55, 203.75],
  [37.92, 205.3],
  [37.98, 208.2],
  [37.72, 211.2],
  [37.05, 214.1],
  [36.0, 216.1],
  [34.7, 216.3],
  [33.85, 214.6],
  [33.6, 211],
  [33.6, 206.5],
  [33.85, 203.6],
  [34.9, 202.35],
]
function near(line: [number, number][], x: number, z: number, pad: number) {
  let inside = false,
    close = false
  line.forEach(([a, b], i) => {
    const [c, d] = line[(i + 1) % line.length]
    if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) inside = !inside
    const t = Math.max(
      0,
      Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)),
    )
    if (Math.hypot(x - a - t * (c - a), z - b - t * (d - b)) < pad) close = true
  })
  return inside || close
}
// Rose beds on either side of the path to the great stair. A47206S, plate 193.
export const roseBeds = [
  { x: 22, z: 221.3, w: 16.6, d: 6 },
  { x: 21.6, z: 235.6, w: 15.8, d: 5.4 },
]
export const terrace = {
  head: 44.92,
  axis: 208.1,
  half: 2.77,
  urn: 3.525,
  height: 0.8,
  rear: galerie.wall,
  north: 196.5,
  // The south flight starts at the corner of the pavilion and bows outwards, as
  // on the ground plan and in A47095.
  south: 239.2,
  bow: 0.022,
  // Extend the aisle just past the footing of the last pier at Z235.995.
  aisleEnd: 236.18,
  wall: 218.89,
  west: 37.92,
  turf: 213.3,
  tread: 0.3,
  count: 6,
}
// The planted island before the south flight, read from A47095 to about 2 m.
// Half axes of a rounded oblong, and the lawn under the south wall.
export const frontPlot = { x: 31.6, z: 243.2, w: 7.2, d: 5.6 }
export const lawnPlot = { west: 38.3, east: 44.9, back: 238.89, deep: 3.1 }
export const fountain = { x: 42.75, z: 241.95 }
export function inFrontPlot(x: number, z: number, pad = 0) {
  const u = Math.abs(x - frontPlot.x) / (frontPlot.w / 2 + pad),
    v = Math.abs(z - frontPlot.z) / (frontPlot.d / 2 + pad)
  return u ** 3 + v ** 3 < 1
}
// Front edge of that lawn: it swings out from the column and runs to the steps.
export function lawnEdge(x: number) {
  const t = Math.max(0, Math.min(1, (x - lawnPlot.west) / 4))
  return lawnPlot.back + lawnPlot.deep * Math.sqrt(1 - (1 - t) ** 2)
}
const { north, south, head, axis, half, height, rear, tread, count, wall, turf, west } = terrace
const run = (count - 1) * tread
// A flight closes the south end. To the north the terrace runs on, level, into
// the walk before the arcade.
export const gardenEnds = [{ z: south, sign: 1, left: 45.3, right: 55.6 }]
// How far the top edge of the south flight has bowed out at x.
export const bowed = (x: number) => terrace.bow * Math.max(0, x - gardenEnds[0].left) ** 2
// East outline of the octagon at ground level.
export function terraceEdge(z: number) {
  if (z <= wall) return head
  const dz = Math.abs(z - 228.89)
  return dz <= 2.15 ? 51.38 : Math.min(50.9, 55.05 - dz)
}
export function maitriseGardenHeight(x: number, z: number) {
  if (
    x > rear ||
    x < head - run - tread ||
    z < north - run - tread ||
    z > south + run + tread + bowed(gardenEnds[0].right)
  )
    return 0
  const rise = (d: number) => height * Math.max(0, Math.min(1, 1 + (d - tread / 2) / (count * tread)))
  for (const e of gardenEnds)
    if (x >= e.left && x <= e.right && z - e.z - bowed(x) > -tread) return rise(e.z + bowed(x) - z)
  if (z < north || z > (x >= gardenEnds[0].right ? terrace.aisleEnd : south)) return 0
  if (Math.abs(z - axis) <= half) return rise(x - head)
  return x >= terraceEdge(z) ? height : 0
}
// The gallery controls its own piers and windows. A visitor on either
// approach can pass through the clear width between the stair cheeks.
export function inMaitriseGarden(x: number, z: number, pad = 0.32) {
  if (inFrontPlot(x, z, pad)) return true
  if (x > 33 && x < 38.6 && z > 201 && z < 217 && near(figureLawn, x, z, pad)) return true
  for (const b of roseBeds)
    if (Math.abs(x - b.x) < b.w / 2 + pad && Math.abs(z - b.z) < b.d / 2 + pad) return true
  if (
    x > lawnPlot.west - pad &&
    x < lawnPlot.east + pad &&
    z > lawnPlot.back - pad &&
    z < lawnEdge(x) + pad
  )
    return true
  if (Math.hypot(x - fountain.x, z - fountain.z) < 0.5 + pad) return true
  if (
    x > rear + pad ||
    x < west - pad ||
    z < north - run - 0.5 - pad ||
    z > south + run + 0.5 + bowed(gardenEnds[0].right) + pad
  )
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
    const along = z - e.z - bowed(Math.min(x, e.right))
    // A wall closes the terrace where it runs on past the shops.
    if (Math.abs(x - e.right) < 0.16 + pad && z > terrace.aisleEnd - 0.16 - pad && along < pad)
      return true
    if (along < -0.16 - pad || along > run + 0.22 + pad) continue
    if (Math.min(Math.abs(x - e.left), Math.abs(x - e.right)) < 0.16 + pad) return true
    if (along < pad && x > terraceEdge(e.z) - pad && (x < e.left || x > e.right)) return true
  }
  return false
}
