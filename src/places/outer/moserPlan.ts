// Measures of the garden by the nurserymen Moser of Versailles beside Morancé: number 43 on
// plan VI of the report. The camera of A45406S was solved on the plan, and heights, the ring of
// water, the great jars and the tubs come from it. The origin is the middle of the ring, x
// runs east along the canal and z south. Lengths are metres. See docs/places/club.md.
export type Point = readonly [x: number, z: number]
export const origin = { x: 149.77, z: -183.4, bearing: 0 }
const deg = Math.PI / 180
// The garden was sunk: arbour, hedge, the man on the chair and the fountain all stand half a metre
// higher in A45406S than a level ground gives, and the pebble floor at the west end is flush with
// the avenue. The slabs lie `drop` below the fair, and lawn and bank climb out on all sides. How
// wide the slopes are is judged from the lawn at the right of the photograph.
export const drop = 0.55
const low = { west: 4.5, east: 28.5, north: -4, south: 2.3 }
// Height of the ground over the slabs, from 0 on the slabs to `drop` outside.
export function level(x: number, z: number) {
  const t = Math.min(
    1,
    Math.hypot(
      Math.max(0, low.west - x) / 3,
      Math.max(0, x - low.east) / 2.6,
      Math.max(0, low.north - z) / 2.5,
      Math.max(0, z - low.south) / 3.5,
    ),
  )
  return drop * t * t * (3 - 2 * t)
}
// The two walks on the slabs, on the site. tools/lawnMap.mjs keeps them open.
export const walks = [-1.4, 1.4].map((z) => ({
  from: [origin.x + 5, origin.z + z],
  to: [origin.x + 22.6, origin.z + z],
}))
export const pit = { west: 0, east: 31.1, north: -6.5, south: 5.8 }
// Underfoot, in the frame of the fair.
export function moserFloorAt(x: number, z: number) {
  const [u, v] = [x - origin.x, z - origin.z]
  return inMoserFloor(x, z) ? level(u, v) - drop : 0
}

// The ring of water is open to the west. The plan ends it 64 degrees either side of the canal.
// Seen from the club's terrace the inner wall and the pebble round stand on a floor of their own,
// half a metre up: the mirror image of the rim puts the water 17 cm below it.
export const ring = {
  open: 64,
  wall: 2.24,
  water: 2.6,
  rim: 4.24,
  out: 4.62,
  low: 0.63,
  high: 0.72,
  level: 0.55,
  paved: 0.55,
  tip: 3.33,
  // Middle of the slab under the gilded faun. It reaches out over the head of the canal.
  // `waits`: the figure has not passed (docs/critique/statues), so slab and pier stay away with it.
  faun: { x: 4.71, z: -0.024, long: 0.78, wide: 0.413, thick: 0.045, waits: true },
}
// A round floor of pebbles stands before it, with a channel through the low wall.
export const round = { x: 1.47, r: 0.745, border: 0.22, half: 0.16 }
export const canal = { from: ring.out, to: 21.6, half: 0.4, kerb: 0.06, level: -0.14 }
export const pool: Point[] = [
  [23, -1.35],
  [24.5, -1.75],
  [26, -1.35],
  [26, 1.35],
  [24.5, 1.75],
  [23, 1.35],
]
// The hole in the ground of the fair, as half its length and half its width, on the site.
export const well = {
  x: origin.x + (pit.west + pit.east) / 2,
  z: origin.z + (pit.north + pit.south) / 2,
  long: (pit.east - pit.west) / 2,
  wide: (pit.south - pit.north) / 2,
}
// GLSL, true inside it: the garden brings its own ground.
export const moserFloor = `
bool moserFloor(vec2 p){
  vec2 q=p-vec2(${origin.x},${origin.z});
  return q.x>${pit.west.toFixed(2)}&&q.x<${pit.east.toFixed(2)}&&q.y>${pit.north.toFixed(2)}&&q.y<${pit.south.toFixed(2)};
}
`
/** The same for the grass, which leaves the garden out before it is drawn (src/plants/meadow.ts). */
export function inMoserFloor(x: number, z: number) {
  const [u, v] = [x - origin.x, z - origin.z]
  return u > pit.west && u < pit.east && v > pit.north && v < pit.south
}
export const jars = [0, 1, 2, 3].map((k): Point => [8.53 + 3.58 * k, -2.3])
export const jar = { r: 0.46, high: 0.95 }
export const benches = [0, 1, 2].map((k): Point => [10.32 + 3.58 * k, -2.3])
export const tubs: Point[] = [-1, 1].flatMap((e) =>
  Array.from({ length: 14 }, (_, k): Point => [5.6 + 1.18 * k, e * 0.61]),
)
export const poolTubs: Point[] = [-1, 1].flatMap((e): Point[] => [
  [22.7, e * 1.62],
  [23.75, e * 2.0],
  [26.3, e * 1.62],
])
// Slabs reach from the jars to the lawn, then round the second pool to the hedge.
export const paved = { left: 4.75, right: 28.5, north: -2.0, south: 2.12 }
// The lawn goes on south of the pit. Within it, grass covers all that slabs, beds and water leave.
export const lawn: Point[] = [
  [4.6, 5.8],
  [27.1, 5.8],
  [27.0, 9.7],
  [5.2, 12.3],
  [4.1, 9.7],
  [8.9, 8.2],
]
// The pale floor runs on between the yews as far as here. Beyond, A45406S has grass.
export const passage = 29.75
const arc = (e: number) =>
  Array.from({ length: 9 }, (_, i): Point => {
    const a = e * deg * (ring.open - ((ring.open - 26.8) * i) / 8)
    return [(ring.out + 0.02) * Math.cos(a), (ring.out + 0.02) * Math.sin(a)]
  })
export const slopes: Point[][] = [
  [
    [pit.west, 2.03],
    [1.0, 2.03],
    ...arc(1),
    [4.75, 2.12],
    [22, 2.12],
    [22, 2.6],
    [28.5, 2.6],
    [28.5, 1.5],
    [passage, 1.5],
    [passage, 0],
    [pit.east, 0],
    [pit.east, pit.south],
    [pit.west, pit.south],
  ],
  [
    [pit.west, pit.north],
    [pit.east, pit.north],
    [pit.east, 0],
    [passage, 0],
    [passage, -1.5],
    [28.5, -1.5],
    [28.5, -2.6],
    [22, -2.6],
    [22, -2],
    [4.75, -2],
    ...arc(-1).reverse(),
    [1.0, -2.03],
    [pit.west, -2.03],
  ],
]
// It ends behind the arbours of Ploquin's garden, which plate L shows open over gravel.
export const bank: Point[] = [
  [3.9, -11.15],
  [3.8, -10.1],
  [8.9, -8.2],
  [8.9, -4.0],
  [19.8, -4.0],
  [21, -3.45],
  [22.9, -3.45],
]
export const marigolds: Point[][] = [
  [
    [2.7, -4.0],
    [4.4, -2.6],
    [6.9, -3.4],
    [8.6, -4.4],
    [8.6, -7.6],
    [5.2, -7.0],
  ],
  [
    [2.7, 4.0],
    [4.4, 2.6],
    [8.7, 2.5],
    [8.7, 5.4],
    [4.6, 6.4],
  ],
]
// Clipped cones in the hedge that closes the garden. A gap leaves the walk open.
export const hedges = [
  { x: 30.1, from: -6.2, to: -1.45 },
  { x: 30.1, from: 1.45, to: 6.4 },
]
// Its top is level, 55 cm over the fair.
export const hedgeTop = drop + 0.55
// Place and the height of the tip over the slabs. The first stands forward by the last jar, where the
// lines of sight of A45406S and plate LVI cross.
export const cones: readonly (readonly [number, number, number])[] = [
  [20.6, -3.0, 2.8],
  [33.2, -3.6, 2.62],
  [29.7, -1.46, 2.88],
  [29.8, 1.6, 2.88],
  [26.0, 3.68, 2.75],
  [29.9, 4.75, 2.72],
]
// Behind the hedge both photographs show a picket fence, a hoop for roses and a garden bench.
export const beyond = {
  x: 31.3,
  fence: [-5.4, -3.1],
  hoop: { z: -4.27, r: 0.5, high: 1.9 },
  bench: { x: 31.8, z: -2.1, long: 1.75 },
}
// Dark conifers left to grow on the lawn: place, radius and height, from their feet on the plate.
export const dark: readonly (readonly [number, number, number, number])[] = [
  [11.32, 3.26, 0.48, 1.53],
  [15.69, 3.34, 0.46, 1.67],
  [19.99, 3.41, 0.43, 1.59],
  [19.02, 5.58, 0.35, 1.0],
]
// Trunks that the plate shows and the plan leaves out: place, height, turn, breadth and lean. The
// first forks low over the bank. The feet of the first two and the last are hidden by flowers, so
// their distance is judged by their thickness. The second stands nearer than its thickness says,
// because further out it would stand before an arbour of Ploquin's.
export const trunks: readonly (readonly [number, number, number, number, number, number])[] = [
  [11.9, -5.8, 13.4, 3.5, 1.7, 0],
  [19.5, -4.93, 14.6, 0.8, 1, 0],
  [11.15, 4.6, 14.8, 3.3, 0.95, 0.03],
  [27.4, 6.4, 21, 5.1, 0.5, 0],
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
  return 1.5 * t * t * (3 - 2 * t)
}
export function moserHit(x: number, z: number, pad: number) {
  const r = Math.hypot(x, z)
  if (
    r > ring.wall - pad &&
    r < ring.out + pad &&
    x > -pad &&
    Math.abs(Math.atan2(z, x)) < (ring.open + 2) * deg + pad / Math.max(r, 1)
  )
    return true
  // The channel from the round, the clipped bush at the corner, and what stands behind the hedge.
  if (x > round.x && x < ring.wall && Math.abs(z) < 0.3 + pad) return true
  if (
    x > beyond.x - 0.2 - pad &&
    x < beyond.bench.x + 0.4 + pad &&
    z > beyond.fence[0] - pad &&
    z < beyond.bench.z + 1 + pad
  )
    return true
  if (Math.hypot(x - 0.5, z - 2.77) < 0.5 + pad) return true
  if (Math.hypot(x - round.x, z) < round.r + round.border + pad) return true
  // Between its end and the pool there is just room to walk through to the lawn.
  if (x > ring.out && x < canal.to - 0.1 + pad && Math.abs(z) < 0.75 + pad) return true
  if (inside(pool, x, z) || edge(pool, x, z) < 0.24 + pad) return true
  if (x > 7.9 - pad && x < 19.9 + pad && z < -1.9 + pad && z > -3 - pad) return true
  if (poolTubs.some(([a, b]) => Math.hypot(x - a, z - b) < 0.2 + pad)) return true
  if (trunks.some(([a, b]) => Math.hypot(x - a, z - b) < 0.35 + pad)) return true
  if (hedges.some((h) => Math.abs(x - h.x) < 0.4 + pad && z > h.from - pad && z < h.to + pad))
    return true
  return [bank, ...marigolds].some((line) => inside(line, x, z) || edge(line, x, z) < pad)
}
