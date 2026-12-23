// The two pavilions of the Copenhagen porcelain works and the terrace between
// them, plot 43. World metres. Two photographs were solved together, to 2
// pixels: CNAM-II-74 and plate 137 of La Construction moderne, 31 May 1925.
// The air photograph of 24 May 1925 gives the backs. No Three import here.
export const danes = {
  // Middle of the north pavilion and of the south one.
  zs: [155.75, 189.41],
  back: -52.07,
  corner: -42.33,
  apex: -39.55,
  half: 7.24,
  wall: 0.16,
  floor: 1.12,
  rise: 0.187,
  // Glass: its middle, its ends, and half its width.
  glass: { mid: -40.26, end: -42.41, half: 5.89 },
  // Front steps: foot of each riser from the top one down, and half widths.
  tread: 0.3,
  top: -39.85,
  stair: 1.2,
  platform: { half: 1.62, front: -38.32 },
  door: 1,
  // Side doors open on the terrace.
  side: { from: -49.75, to: -48.1, head: 3.24 },
}
export const deck = {
  north: danes.zs[0] + danes.half,
  south: danes.zs[1] - danes.half,
  back: -52.5,
  front: -46.6,
  tread: 0.34,
  // Dark blocks beside and between the two flights, as z ranges.
  blocks: [
    [162.99, 163.9],
    [171.9, 173.2],
    [181.27, 182.17],
  ],
  // Planting along the back, with a way through to the shops.
  hedge: { x: -52, d: 0.75, gap: [171, 174] },
}
const arc = (mid: number, end: number, half: number) => (v: number) => {
  const s = mid - end,
    r = (half * half + s * s) / (2 * s)
  return mid - r + Math.sqrt(Math.max(0, r * r - v * v))
}
export const bow = arc(danes.apex, danes.corner, danes.half)
export const pane = arc(danes.glass.mid, danes.glass.end, danes.glass.half)

// Height underfoot, or nothing away from the plot.
export function copenhagenHeight(x: number, z: number) {
  const { floor, rise, half, back, tread, top, stair, platform, wall } = danes
  if (x < -53.4 || x > -38 || z < 148.5 || z > 197) return
  for (const m of danes.zs) {
    const v = Math.abs(z - m)
    if (v > half) continue
    if (x < back) return 0.75
    if (x < (v < danes.glass.half ? pane(v) : bow(v) - wall)) return floor
    if (v < platform.half && x < platform.front) {
      if (v > stair) return rise
      return x < top ? floor : Math.max(rise, floor - rise * Math.ceil((x - top) / tread))
    }
    return x < bow(v) + 0.3 ? 0.16 : undefined
  }
  if (z < deck.north || z > deck.south) return
  if (x < deck.back) return x < deck.back - 0.4 ? 0.75 : 0.935
  if (x < deck.front) return floor
  const down = Math.ceil((x - deck.front) / deck.tread)
  return down < 6 ? floor - rise * down : undefined
}

type Wall = [x0: number, x1: number, z0: number, z1: number]
const walls: Wall[] = []
const block = (x0: number, x1: number, z0: number, z1: number) =>
  walls.push([Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)])
export const table = { d: 0.8, back: 1.0 }
danes.zs.forEach((m, i) => {
  const s = i ? -1 : 1,
    { back, half, corner, side, glass, wall } = danes
  // The side with the door, the blind side, and the back.
  for (const [a, b] of [
    [back, side.from],
    [side.to, corner],
  ])
    block(a, b, m + s * half, m + s * (half - wall))
  block(back, corner, m - s * half, m - s * (half - wall))
  block(back, back + wall + table.back, m - half, m + half)
  for (const e of [1, -1]) {
    // Piers beside the glass, then the bow in short lengths.
    block(glass.end, bow(6.5), m + e * glass.half, m + e * half)
    for (let k = 0; k < 6; k++) {
      const a = 1 + (k * (glass.half - 1)) / 6,
        b = a + (glass.half - 1) / 6
      block(pane(b) - 0.75, pane(a) + 0.06, m + e * a, m + e * b)
    }
  }
  // The front doors are shut. Visitors come in from the terrace.
  block(glass.mid - 0.1, glass.mid + 0.1, m - 1, m + 1)
  // Tables along the sides and the block in the middle of the room.
  block(back, -43.4, m - s * half, m - s * (half - wall - table.d))
  block(-47.6, -43.4, m + s * half, m + s * (half - wall - table.d))
  block(-47.9, -45.1, m - 0.95, m + 0.95)
})
for (const [a, b] of deck.blocks) block(deck.front - 0.05, deck.front + 5 * deck.tread, a, b)
for (const [a, b] of [
  [deck.north, deck.hedge.gap[0]],
  [deck.hedge.gap[1], deck.south],
])
  block(deck.hedge.x - deck.hedge.d / 2, deck.hedge.x + deck.hedge.d / 2, a, b)
export const jars: [number, number][] = [
  [-45.4, 163.45],
  [-50.9, 180.9],
]
for (const [x, z] of jars) block(x - 0.22, x + 0.22, z - 0.22, z + 0.22)
export const seats = { x: -50.2, z: 177.4 }
block(seats.x - 0.75, seats.x + 0.75, seats.z - 1, seats.z + 1)
// Fluted pedestal with a pot plant in the bed before the south pavilion.
export const stand = { x: -33.85, z: 185.45 }

// Beds before the south pavilion, one on each side of the path to the avenue.
// They fill the cut corners of the two octagon lawns. A band of flowers follows
// `edge`, which has no kerb, with mown grass behind it. Only the side along the
// path, `kerb`, is stone. Lawns from the air photograph, edges from CNAM-II-74.
// In the southern bed that plate shows the tops of the plants and not their
// feet, so its edge is read 0.45 m up.
type Line = [x: number, z: number][]
type Bed = { edge: Line; kerb: Line; lawn: Line }
export const beds: Bed[] = [
  {
    edge: [
      [-40.75, 175.6],
      [-40.35, 177.7],
      [-38.35, 180.3],
      [-36.55, 182.25],
      [-35.2, 185],
      [-35, 186.25],
    ],
    kerb: [
      [-35, 186.25],
      [-32.3, 186.25],
    ],
    lawn: [
      [-31.75, 185.7],
      [-39.7, 177.75],
      [-39.7, 175.6],
    ],
  },
  {
    edge: [
      [-34.3, 193.1],
      [-35.9, 194.6],
      [-37.6, 196.5],
      [-38.6, 198.8],
    ],
    kerb: [
      [-32.2, 193.1],
      [-34.3, 193.1],
    ],
    lawn: [
      [-35.95, 198.8],
      [-31.6, 194.2],
    ],
  },
]
export const outline = ({ edge, kerb, lawn }: Bed): Line =>
  kerb[0][0] === edge[edge.length - 1][0]
    ? [...edge, ...kerb.slice(1), ...lawn]
    : [...kerb.slice(0, -1), ...edge, ...lawn]
function inBed(x: number, z: number, pad: number) {
  return beds.some((bed) => {
    let odd = false,
      near = Infinity
    const line = outline(bed)
    line.forEach(([ax, az], i) => {
      const [bx, bz] = line[(i + 1) % line.length]
      const dx = bx - ax,
        dz = bz - az
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
      near = Math.min(near, Math.hypot(ax + dx * t - x, az + dz * t - z))
      if (az > z !== bz > z && x < ax + (dx * (z - az)) / dz) odd = !odd
    })
    return odd || near < pad
  })
}

// The first plot answers for both, so each wall is tested once.
export const copenhagenHit = (x: number, z: number, pad: number) =>
  walls.some(([a, b, c, d]) => x > a - pad && x < b + pad && z > c - pad && z < d + pad) ||
  inBed(x, z, pad)
