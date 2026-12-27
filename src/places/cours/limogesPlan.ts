// The pavilion of Limoges, R 28 on plan VI of the official report, in metres.
// x runs east to the garden, z south, and 0, 0 lies on the ground under the middle
// of the carved pier. The plan gives the walls; heights and the garden come from
// the colour plates A45563S and A47895S, whose cameras agree within 5 cm.
import { site, turn as degrees } from '../../world/limogesSite.ts'

type P = [number, number]
export const limoges = {
  site,
  turn: degrees,
  floor: 0.6,
  // Faces of the hall, and of the lower room of show windows behind it.
  hall: { x0: -11.2, x1: -2.9, half: 5.6 },
  rear: { x0: -21.4, half: 5.35, cut: 2.3 },
  pier: { z0: -1.85, z1: 1.8, deep: 0.45 },
  porch: { x0: -2.9, x1: 0, half: 5.55, post: 0.6 },
  // Steps at both ends of the porch: from, to, and how far they come out.
  stair: { x0: -2.4, x1: -0.85, tread: 0.25 },
  basin: {
    half: 1.88,
    end: 4.52,
    wall: 0.24,
    // To where each step of the side walls runs, its height, and the water behind it.
    steps: [
      [2.3, 0.66, 0.53],
      [3.27, 0.52, 0.4],
      [4.52, 0.41, 0.27],
    ] as [number, number, number][],
  },
  // Lawns beside the basin, mirrored, and the one before it.
  lawn: [
    [0.75, 2.02],
    [4.62, 2.02],
    [11.2, 5.52],
    [0.02, 5.52],
    [0.02, 5],
    [0.75, 5],
  ] as P[],
  island: [
    [6.62, -1.2],
    [14.25, -5.5],
    [14.25, 5.5],
    [6.62, 1.2],
  ] as P[],
  bays: [
    [13.31, 4.39],
    [13.41, -4.27],
  ] as P[],
  balls: [
    [9.19, 4.75],
    [3.7, 2.2],
    [7.1, 0.6],
    [9.31, -4.85],
    [5.5, -2.7],
    [7.05, -0.65],
    [3.75, -2.75],
  ] as P[],
  peacock: { x: 11.4, z: -0.1 },
  // Kiosk R 42b, an octagon: half its width, half of each long side, and the eave.
  // It stands midway between two trunks, where the sight line of A45563S crosses their row.
  kiosk: { x: -2.92, z: -9.5, half: 2.09, flat: 1.23, eave: 2.6 },
  // The café south of the garden, by its boards. Plan VI gives its size, A47895S its place.
  cafe: { from: -7.95, to: 2.15, north: 12.15, south: 15.3, top: 3.3 },
  // A low fence of laths before it.
  laths: { from: -5.6, to: -3.2, v: 9.7 },
}
const turn = (limoges.turn * Math.PI) / 180
export const limogesFrame = (x: number, z: number) => {
  const dx = x - limoges.site.x,
    dz = z - limoges.site.z
  return [dx * Math.cos(turn) - dz * Math.sin(turn), dx * Math.sin(turn) + dz * Math.cos(turn)]
}
const { hall, rear, pier, porch, stair, basin, bays, peacock, floor, kiosk, cafe, laths } = limoges
export function limogesHeight(x: number, z: number) {
  const v = Math.abs(z)
  if (x > porch.x0 && x < porch.x1 && v <= porch.half) return floor
  if (x > stair.x0 && x < stair.x1 && v > porch.half) {
    const n = Math.ceil((v - porch.half) / stair.tread)
    return n < 4 ? floor - 0.15 * n : 0
  }
  return 0
}
export function limogesHit(x: number, z: number, pad: number) {
  const v = Math.abs(z)
  const inside = (x0: number, x1: number, z0: number, z1: number) =>
    x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad
  if (x < hall.x1 + pad && x > hall.x0 && v < hall.half + pad) return true
  if (x <= hall.x0 && x > rear.x0 - pad && v < rear.half + pad)
    return v + (rear.x0 + rear.cut - x) < rear.half + 1.41 * pad
  const [ku, kv] = [Math.abs(x - kiosk.x), Math.abs(z - kiosk.z)]
  if (Math.max(ku, kv) < kiosk.half + pad && ku + kv < kiosk.half + kiosk.flat + 1.41 * pad) return true
  // The pier with the relief, its two shoulders, and the pillars at the ends.
  if (inside(-0.78, 0, -2.25, 2.2)) return true
  if (x > -porch.post - pad && x < pad && v > porch.half - porch.post - pad && v < porch.half + pad)
    return true
  // The iron rails, the hedges before them, and the cheeks of the steps.
  if (x > -0.26 - pad && x < 0.72 + pad && v < 5) return true
  if (
    v > porch.half - pad &&
    v < porch.half + 0.8 &&
    (inside(-2.75, -2.4, z, z) || inside(-0.85, -0.5, z, z))
  )
    return true
  if (inside(cafe.from + 0.28, cafe.to - 0.28, cafe.north + 0.28, cafe.south - 0.28)) return true
  if (inside(laths.from, laths.to, laths.v, laths.v)) return true
  if (inside(0, basin.end, -basin.half, basin.half)) return true
  if (bays.some(([u, w]) => Math.hypot(x - u, z - w) < 0.15 + pad)) return true
  return Math.hypot(x - peacock.x, z - peacock.z) < 0.85 + pad
}
