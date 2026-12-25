import { courtFloor } from '../clichy/clichySites.ts'
import { galerie, walk } from '../galerie/layout.ts'
import { bankHeight } from '../../ground/bank.ts'
// World metres. The gallery terrace is independent of the pavilion's
// three entrance flights. June stair A45572S, reverse A45532S. A47095
// constrains the south flight. The northern end is provisional.
// The whole plot stands where the air photograph of 24 May 1925 shows it.
export const maitriseAt = { x: 40.9, z: 226 }
export const gardenFigure = { x: 36.2, z: 205.45 }
// The great clipped lawn round the pavilion of Crès, plot 42, with a broad stone edge. Its outline is
// read from the same air photograph, to about 30 cm. By summer the south side reached the kerb
// of the avenue (ministry photograph 00158918).
export const figureLawn: [x: number, z: number][] = [
  [30.7, 192.8],
  [37.05, 200.3],
  [37.15, 208.4],
  [28.65, 216.8],
  [9.4, 216.8],
  [9.4, 213.7],
  [10.6, 212.2],
  [12.2, 211.25],
  [14.4, 211.1],
  [14.4, 212.6],
  [23.6, 212.6],
  [23.6, 198.2],
  [12.4, 198.2],
  [10.4, 196.3],
  [10.4, 192.8],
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
  { x: 21.6, z: 232.3, w: 15.8, d: 4.6 },
]
export const terrace = {
  head: 44.92,
  axis: 205.21,
  half: 2.77,
  urn: 3.525,
  height: 0.8,
  rear: galerie.wall,
  north: 196.5,
  // The south flight starts at the corner of the pavilion and bows outwards, as
  // on the ground plan and in A47095.
  south: 236.31,
  bow: 0.022,
  // Extend the aisle just past the footing of the last pier at Z235.995.
  aisleEnd: 236.18,
  wall: 216,
  west: 37.92,
  turf: 210.41,
  tread: 0.3,
  count: 6,
}
// The planted square before the south flight stands on its corner. Read from the
// air photograph. Its south edges fall on the edge of the grass in A47095.
export const frontPlot: [x: number, z: number][] = [
  [31.2, 239.7],
  [35.9, 243.6],
  [32.6, 247.1],
  [26.8, 244.4],
]
// A pointed lawn between the roses and the kerb, from the air photograph.
export const pointLawn: [x: number, z: number][] = [
  [13.4, 235.9],
  [26.6, 235.7],
  [27.5, 236.7],
  [22.4, 242.9],
  [20.6, 242.4],
  [16.4, 239.6],
]
// Both rise from the gravel in a low shoulder. At the chairs of A47095 it is
// about half as high as before the Studium Louvre.
const rise = 0.1
export const frontTurf = (x: number, z: number) => bankHeight(frontPlot, x, z, rise, 0.6)
export const pointTurf = (x: number, z: number) => bankHeight(pointLawn, x, z, rise, 0.6)
export const lawnPlot = { west: 38.3, east: 44.9, back: 236, deep: 4.1 }
export const fountain = { x: 42.3, z: 240.2 }
// The jar at the pavilion's corner, A45532S. A mast stood on the walk at 51.6,
// 205.8 in May and June. A47099 of 24 September shows open ground there.
export const thirdJar = { x: 45.5, z: 215.32 }
// Shrubs fill the square, set back behind a strip of grass on the south side.
export function inFrontShrubs(x: number, z: number, pad = 0) {
  return frontPlot.every(([a, b], i) => {
    const [c, d] = frontPlot[(i + 1) % frontPlot.length]
    const inward = ((c - a) * (z - b) - (d - b) * (x - a)) / Math.hypot(c - a, d - b)
    return inward > (i === 1 || i === 2 ? 1.35 : 0.45) - pad
  })
}
// Front edge of that lawn: it swings out from the column and runs to the steps.
export function lawnEdge(x: number) {
  const t = Math.max(0, Math.min(1, (x - lawnPlot.west) / 4))
  return lawnPlot.back + lawnPlot.deep * Math.sqrt(1 - (1 - t) ** 2)
}
const { north, south, head, axis, half, height, rear, tread, count, wall, turf, west } = terrace
const run = (count - 1) * tread
// The grass before the north wall runs in a straight slant from the stair to the
// marble box at the foot of the column. A45572S and A45532S agree to 0.3 m.
const slant = { x: 43.42, far: 214.5 }
export const turfFront = (x: number) =>
  turf + ((slant.far - turf) * Math.max(0, slant.x - x)) / (slant.x - west)
// A flight closes the south end. To the north the terrace runs on, level, into
// the walk before the arcade.
export const gardenEnds = [{ z: south, sign: 1, left: 45.3, right: 55.6 }]
// How far the top edge of the south flight has bowed out at x.
export const bowed = (x: number) => terrace.bow * Math.max(0, x - gardenEnds[0].left) ** 2
// East outline of the octagon at ground level.
export function terraceEdge(z: number) {
  if (z <= wall) return head
  const dz = Math.abs(z - 226)
  return dz <= 2.15 ? 51.38 : Math.min(50.9, 55.05 - dz)
}
export function maitriseGardenHeight(x: number, z: number) {
  if (z > 239 && x > 26 && x < 37) return frontTurf(x, z)
  if (
    x > rear ||
    x < head - run - tread ||
    z < north - run - tread ||
    z > south + run + tread + bowed(gardenEnds[0].right)
  )
    return 0
  const rise = (d: number, low = 0) =>
    low + (height - low) * Math.max(0, Math.min(1, 1 + (d - tread / 2) / (count * tread)))
  for (const e of gardenEnds)
    if (x >= e.left && x <= e.right && z - e.z - bowed(x) > -tread) return rise(e.z + bowed(x) - z)
  if (z < north || z > (x >= gardenEnds[0].right ? terrace.aisleEnd : south)) return 0
  if (Math.abs(z - axis) <= half) {
    // Its lowest tread is level with the avenue. A hair more keeps it from
    // reading as open ground.
    const y = rise(x - head, courtFloor)
    return y > courtFloor + 0.01 ? Math.max(0.001, y) : 0
  }
  return x >= terraceEdge(z) ? height : 0
}
// The gallery controls its own piers and windows. A visitor on either
// approach can pass through the clear width between the stair cheeks.
export function inMaitriseGarden(x: number, z: number, pad = 0.32) {
  // The grass before the shrubs, where the chairs stand, can be walked on.
  if (inFrontShrubs(x, z, pad)) return true
  if (x > 10 && x < 38 && z > 192 && z < 218 && near(figureLawn, x, z, pad)) return true
  for (const b of roseBeds)
    if (Math.abs(x - b.x) < b.w / 2 + pad && Math.abs(z - b.z) < b.d / 2 + pad) return true
  if (
    x > lawnPlot.west - pad &&
    x < lawnPlot.east + pad &&
    z > lawnPlot.back - pad &&
    z < lawnEdge(x) + pad
  )
    return true
  if (Math.hypot(x - thirdJar.x, z - thirdJar.z) < 0.56 + pad) return true
  if (Math.hypot(x - fountain.x, z - fountain.z) < 0.5 + pad) return true
  if (
    x > rear + pad ||
    x < west - pad ||
    z < north - run - 0.5 - pad ||
    z > south + run + 0.5 + bowed(gardenEnds[0].right) + pad
  )
    return false
  // A45499S was taken from right beside the end of the bank.
  if (z > turfFront(x) - pad && z < wall + pad && x > west - Math.min(pad, 0.1) && x < head + 0.18 + pad)
    return true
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
