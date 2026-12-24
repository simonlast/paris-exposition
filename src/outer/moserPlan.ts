// Measures of the garden by the nurserymen Moser of Versailles beside Morancé: number 43 on
// plan VI of the report. The camera of A45406S was solved on the plan, and heights, the ring of
// water, the great jars and the tubs come from it. The origin is the middle of the ring, x
// runs east along the canal and z south. Lengths are metres. See docs/places/club.md.
export type Point = readonly [x: number, z: number]
export const origin = { x: 149.77, z: -183.4, bearing: 0 }
const deg = Math.PI / 180

// The ring of water is open to the west. The plan ends it 64 degrees either side of the canal.
// Seen from the club's terrace the inner wall and the pebble round stand on a floor of their own,
// half a metre up: the mirror image of the rim puts the water 17 cm below it.
export const ring = { open: 64, wall: 2.24, water: 2.6, rim: 4.24, out: 4.62, low: 0.63, high: 0.72, level: 0.55, paved: 0.55, tip: 3.33 }
// A round floor of pebbles stands before it, with a channel through the low wall.
export const round = { x: 1.47, r: 0.745, border: 0.22, half: 0.16 }
export const canal = { from: ring.out, to: 21.6, half: 0.4, kerb: 0.06, level: -0.14 }
export const pool: Point[] = [[23, -1.35], [24.5, -1.75], [26, -1.35], [26, 1.35], [24.5, 1.75], [23, 1.35]]
// The hole in the ground under both, as half its length and half its width, on the site.
export const well = { x: origin.x + 15.41, z: origin.z, long: 10.8, wide: 1.86 }
// The survey has today's grass there. GLSL, true where the water and the paving lie.
export const moserFloor = `
bool moserFloor(vec2 p){
  vec2 q=p-vec2(${origin.x},${origin.z});
  return length(q)<${(ring.out - 0.05).toFixed(2)}&&q.x>-2.3||q.x>4.4&&q.x<28.5&&(q.y>-2.&&q.y<2.12||q.x>22.&&abs(q.y)<2.6);
}
`
/** The same for the grass, which leaves these places out before it is drawn (src/meadow.ts). */
export function inMoserFloor(x: number, z: number) {
  const [p, q] = [x - origin.x, z - origin.z]
  return (
    (Math.hypot(p, q) < ring.out - 0.05 && p > -2.3) ||
    (p > 4.4 && p < 28.5 && ((q > -2 && q < 2.12) || (p > 22 && Math.abs(q) < 2.6)))
  )
}
export const jars = [0, 1, 2, 3].map((k): Point => [8.53 + 3.58 * k, -2.3])
export const jar = { r: 0.46, high: 0.95 }
export const benches = [0, 1, 2].map((k): Point => [10.32 + 3.58 * k, -2.3])
export const tubs: Point[] = [-1, 1].flatMap((e) => Array.from({ length: 14 }, (_, k): Point => [5.6 + 1.18 * k, e * 0.61]))
export const poolTubs: Point[] = [-1, 1].flatMap((e): Point[] => [[22.7, e * 1.62], [23.75, e * 2.0], [26.3, e * 1.62]])
// Slabs reach from the jars to the lawn, then round the second pool to the hedge.
export const paved = { left: 4.75, right: 28.5, north: -2.0, south: 2.12 }
export const lawn: Point[] = [[8.9, 2.2], [20.3, 2.2], [24.5, 2.9], [27.2, 3.2], [27.0, 9.7], [5.2, 12.3], [4.1, 9.7], [8.9, 8.2]]
export const verge: Point[] = [[7.4, -2.0], [20.6, -2.0], [20.6, -4.0], [9.2, -4.0], [7.2, -3.2]]
// It ends behind the arbours of Ploquin's garden, which plate L shows open over gravel.
export const bank: Point[] = [[3.9, -11.15], [3.8, -10.1], [8.9, -8.2], [8.9, -4.0], [19.8, -4.0], [21, -3.45], [22.9, -3.45]]
export const marigolds: Point[][] = [
  [[2.7, -4.0], [4.4, -2.6], [6.9, -3.4], [8.6, -4.4], [8.6, -7.6], [5.2, -7.0]],
  [[2.7, 4.0], [4.4, 2.6], [8.7, 2.5], [8.7, 5.4], [4.6, 6.4]],
]
// Clipped cones in the hedge that closes the garden. A gap leaves the walk open.
export const hedges = [{ x: 30.1, from: -6.2, to: -1.45 }, { x: 30.1, from: 1.45, to: 6.4 }]
export const cones: readonly (readonly [number, number, number])[] = [[29.6, -4.45, 3.25], [33.2, -3.8, 3.05], [29.7, -1.46, 3.32], [29.8, 1.6, 3.32], [26.0, 3.9, 3.1], [29.9, 4.75, 3.2]]
// Dark conifers left to grow on the lawn: place, radius and height, from their feet on the plate.
export const dark: readonly (readonly [number, number, number, number])[] = [[12.0, 3.4, 0.5, 1.6], [16.7, 3.5, 0.48, 1.76], [21.4, 3.6, 0.46, 1.68], [25.9, 7.2, 0.45, 1.3]]
// Trunks that the plate shows and the plan leaves out: place, height, turn, breadth and lean. The
// first forks low over the bank. The feet of the first two and the last are hidden by flowers, so
// their distance is judged by their thickness. The second stands nearer than its thickness says,
// because further out it would stand before an arbour of Ploquin's.
export const trunks: readonly (readonly [number, number, number, number, number, number])[] = [
  [11.9, -5.8, 13.4, 3.5, 1.7, 0], [19.5, -4.93, 13.9, 0.8, 0.72, 0], [14.2, 5.5, 17.5, 3.3, 0.8, 0.03], [27.4, 6.4, 21, 5.1, 0.5, 0],
]

export function inside(line: readonly Point[], x: number, z: number) {
  let odd = false
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [[a, b], [c, d]] = [line[i], line[j]]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) odd = !odd
  }
  return odd
}
export function edge(line: readonly Point[], x: number, z: number) {
  let best = Infinity
  line.forEach(([a, b], i) => {
    const [c, d] = line[(i + 1) % line.length]
    const l = (c - a) ** 2 + (d - b) ** 2
    const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l))
    best = Math.min(best, Math.hypot(x - a - t * (c - a), z - b - t * (d - b)))
  })
  return best
}
// The bank climbs away from the jars.
export function rise(x: number, z: number) {
  if (!inside(bank, x, z)) return 0
  const t = Math.min(1, edge(bank, x, z) / 2.4)
  return 1.15 * t * t * (3 - 2 * t)
}
export function moserHit(x: number, z: number, pad: number) {
  const r = Math.hypot(x, z)
  if (r < ring.out + pad && x > -pad && Math.abs(Math.atan2(z, x)) < (ring.open + 2) * deg + pad / Math.max(r, 1)) return true
  // The raised floor before the ring, and the clipped bush at its corner.
  if (x > -pad && x < 1.5 && Math.abs(z) < 2.01 + pad) return true
  if (Math.hypot(x - 0.5, z - 2.77) < 0.5 + pad) return true
  if (Math.hypot(x - round.x, z) < round.r + round.border + pad) return true
  if (x > ring.out && x < canal.to + pad && Math.abs(z) < 0.75 + pad) return true
  if (inside(pool, x, z) || edge(pool, x, z) < 0.24 + pad) return true
  if (x > 7.9 - pad && x < 19.9 + pad && z < -1.9 + pad && z > -3 - pad) return true
  if (poolTubs.some(([a, b]) => Math.hypot(x - a, z - b) < 0.2 + pad)) return true
  if (trunks.some(([a, b]) => Math.hypot(x - a, z - b) < 0.35 + pad)) return true
  if (hedges.some((h) => Math.abs(x - h.x) < 0.4 + pad && z > h.from - pad && z < h.to + pad)) return true
  return [bank, ...marigolds].some((line) => inside(line, x, z) || edge(line, x, z) < pad)
}
