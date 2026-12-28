// The garden between the two halls of Sèvres, inside its rows of piers, from
// A45505 and A47065X. The cameras of both are held by the piers, the urns and
// the Collectionneur, and points on the ground seen in both agree within 10 cm.
// Together they show three of its corners; the fourth mirrors them.
//
// Metres from the middle of the court, x east and z south. Most of it is laid
// out from the garden's own `middle`.
import * as T from 'three'
import { both, box, group, relief, sized } from '../../kit/kit.ts'
import {
  blooms,
  dice,
  ease,
  fuse,
  hedge,
  painted,
  sheet,
  slab,
  softSlab,
  turned,
} from '../../kit/southKit.ts'
import { grow, type Seedling } from '../../plants/bedding.ts'
import { back, cones, fit, fountain, garden, middle, piers, pools, walk } from './sevresSites.ts'
import { mix, noise, white } from './faience.ts'
import figures from './sevresFigures.json' with { type: 'json' }
import { curledAnimal, lyingRam, smallHead } from './sevresAnimals.ts'
import { grassPlot, shorn } from '../../plants/gardens.ts'

type P2 = [number, number]
const floor = garden.floor * fit.scale
const pave = 0xe0dcd5
const reach = back * fit.scale

// Stoneware floor, drawn by tools/sevres_floor.py from A47066 and A47087S: a pale ring
// round the bed, medallions on the four axes, bands and rosettes between them. Beyond
// 5 m the paths carry the broken stones of A47088S.
const quarter = 5
// Where the halls begin.
const front = 9.95
function tiles() {
  const p: number[] = [],
    uv: number[] = [],
    index: number[] = []
  // A piece of ground with corners given in the garden's own frame, and the place of
  // each in the picture, in metres from its top left corner.
  const piece = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    chart: (x: number, z: number) => P2,
  ) => {
    if (x1 - x0 < 0.01 || z1 - z0 < 0.01) return
    const k = p.length / 3
    for (const [x, z] of [
      [x0, z0],
      [x0, z1],
      [x1, z1],
      [x1, z0],
    ]) {
      p.push(x + middle.x, 0, z + middle.z)
      const [u, v] = chart(x, z)
      uv.push(u / quarter, 1 - v / (1.5 * quarter))
    }
    index.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  // The quarters: south-west as drawn, then each turned a right angle further.
  const turned_: ((x: number, z: number) => P2)[] = [
    (x, z) => [-x, z],
    (x, z) => [-z, -x],
    (x, z) => [x, -z],
    (x, z) => [z, x],
  ]
  const { path, plot, up } = pools
  const inner = plot - 0.12
  turned_.forEach((chart, k) => {
    const u = k === 0 || k === 1 ? -1 : 1,
      v = k === 0 || k === 3 ? 1 : -1
    const rect = (a0: number, a1: number, b0: number, b1: number) => {
      const xs = [u * a0, u * a1].sort((a, b) => a - b),
        zs = [v * b0, v * b1].sort((a, b) => a - b)
      piece(xs[0], xs[1], zs[0], zs[1], chart)
    }
    // Up to the corner of the plot, where the pool begins.
    rect(0, inner, 0, inner)
    rect(inner, quarter, 0, pools.walk)
    rect(0, path, inner, quarter)
  })
  // The four paths beyond the picture.
  for (const u of both) {
    const end = u * front - middle.x
    const [x0, x1] = [u * quarter, end].sort((a, b) => a - b)
    for (const v of both)
      piece(x0, x1, Math.min(0, v * pools.walk), Math.max(0, v * pools.walk), (x, z) => [
        u * x + (v > 0 ? 1.7 : 0),
        quarter + 0.02 + Math.abs(z),
      ])
  }
  for (const v of both) {
    const end = v * (reach - 0.02) - middle.z
    const [z0, z1] = [v * quarter, end].sort((a, b) => a - b)
    for (const u of both) {
      piece(Math.min(0, u * 2.4), Math.max(0, u * 2.4), z0, z1, (x, z) => [
        v * z + (u > 0 ? 2.3 : 0.6),
        quarter + 0.02 + Math.abs(x),
      ])
      const [a, b] = [u * 2.4, u * path].sort((a, b) => a - b)
      piece(a, b, z0, z1, (x, z) => [v * z + 1.1, quarter + 0.02 + Math.abs(x) - 2.4])
      // Behind the pools, by the piers.
      const [c, d] = [u * path, u * front - middle.x].sort((a, b) => a - b)
      const [e, f] = [v * (up + 0.02), end].sort((a, b) => a - b)
      piece(c, d, e, f, (x, z) => [u * x, quarter + 0.02 + Math.abs(z) - up])
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute(
    'normal',
    new T.Float32BufferAttribute(
      p.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  )
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.name = 'Sèvres floor'
  return g
}
// The raised floor as blocks round four sunk pools.
function ground() {
  const wide = 1.5 * garden.pitch * fit.scale,
    top = floor - 0.025
  const block = (x0: number, x1: number, z0: number, z1: number) =>
    box((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.abs(x1 - x0), top, Math.abs(z1 - z0), 0xb3aa98)
  const { x, z } = middle
  block(-wide, wide, z - pools.walk, z + pools.walk)
  for (const v of both) {
    const [near, plot, far, end] = [
      z + v * pools.walk,
      z + v * (pools.plot - 0.02),
      z + v * pools.up,
      v * reach,
    ]
    block(x - pools.path, x + pools.path, near, end)
    for (const u of both) {
      const out = x + u * pools.out
      block(x + u * pools.path, x + u * (pools.plot - 0.02), near, plot)
      block(x + u * pools.path, out, far, end)
      block(out, u * wide, near, end)
    }
  }
  // Paving outside the tiles, under the halls and the urns.
  for (const u of both)
    box((u * (front + wide)) / 2, floor - 0.02, 0, wide - front, 0.02, 2 * reach, pave)
}

// Rim of a pool, `long` metres of it, laid tile by tile. The water is on the +z side.
// Measured in the 2000 pixel scan of A47088S, turned square on: on top a dark disc every
// 18.4 cm, 9 cm from the edge, in a pale ring, and behind it a point of lace between dark
// triangles; toward the water upright tiles 6 cm wide with rounded heads, by turns deep
// blue and pale turquoise, over a thin ledge. A strip of white stone closes the back.
const rim = 0.36
const lace = { wide: 0.184, deep: 0.285, high: 0.125 }
function flowerTile() {
  const { wide, deep } = lace
  const g = sheet(
    24,
    36,
    (u, v) => [(u - 0.5) * wide, 0, v * -deep],
    (x, _y, z) => {
      // Out from the edge of the water, and round the disc.
      const back = -z,
        r = Math.hypot(x, back - 0.092),
        a = Math.atan2(x, back - 0.092)
      const glaze = mix(0x9da9ac, 0xbcc2bf, noise(x * 30 + 4, back * 30))
      let c = glaze
      const petals = 0.068 + 0.005 * Math.cos(8 * a)
      c = mix(c, 0x7f93a6, 0.55 * ease(0.006, 0.002, Math.abs(r - petals)))
      c = mix(c, 0xced3cf, 0.8 * ease(0.007, 0.003, Math.abs(r - 0.05)))
      c = mix(c, mix(0x505a80, 0x7d86a2, noise(x * 60, back * 60 + 9)), ease(0.042, 0.036, r))
      // The lace: its point stands behind the disc, and the ground widens to the back.
      const side = Math.abs(x) - (0.092 - 0.075 * ease(0.185, 0.285, back))
      if (back > 0.18) {
        c = mix(c, 0x6f7b98, 0.9 * ease(-0.003, 0.003, side))
        c = mix(c, 0xced3cf, 0.7 * ease(0.006, 0.002, Math.abs(side)))
        c = mix(c, 0x5a6885, 0.7 * ease(0.012, 0.007, Math.hypot(Math.abs(x) - 0.02, back - 0.235)))
      }
      // Joints: through the middle of the disc, and along the front row.
      const joint = Math.min(Math.abs(x), Math.abs(back - 0.183), Math.abs(back - 0.004))
      return mix(c, 0x737a80, 0.5 * ease(0.004, 0.001, joint))
    },
  )
  g.name = 'glazed-pool lace'
  return g
}
function upright() {
  const w = 0.0575,
    round = 0.026
  const g = sheet(
    8,
    9,
    (u, v) => {
      // From the foot up the face, over the head and back.
      const x = (u - 0.5) * w,
        bulge = 0.006 * (1 - (2 * u - 1) ** 4)
      const k = v * 9
      if (k <= 4) return [x, -lace.high + (k / 4) * (lace.high - round), bulge]
      const a = ((k - 4) / 5) * (Math.PI / 2)
      return [x, round * (Math.sin(a) - 1) + 0.4 * bulge, round * (Math.cos(a) - 1) + bulge]
    },
    (x, y) =>
      mix(0xffffff, 0xb9c4cc, 0.6 * noise(x * 50 + 3, y * 24) + 0.4 * ease(0.021, 0.028, Math.abs(x))),
  )
  g.name = 'glazed-pool upright'
  return g
}
function kerb(long: number, white = long, shift = 0, ends = false) {
  const top = pools.top - floor,
    foot = top - lace.high
  const wet = (x: number, y: number) => mix(0x6d6f68, 0x3c423e, 0.5 * noise(x * 6, y * 20) + 0.3)
  box(0, foot - 0.3, rim / 2 - 0.02, long, 0.3, rim - 0.06, 0x5d615a)
  relief(
    'sevres-kerb ' + [long, white, shift].map((q) => q.toFixed(2)),
    () =>
      fuse(
        slab(0, foot - 0.2, (rim - 0.012) / 2, long, 0.2 + lace.high - 0.012, rim - 0.012, wet),
        // The ledge under the upright tiles.
        slab(0, foot - 0.016, rim - 0.01, long, 0.014, 0.05, 0xb7b3a3),
        // White stone outside, level with the floor and a little under the glaze.
        slab(
          shift,
          top - 0.05,
          (rim - lace.deep) / 2 - 0.02,
          white,
          0.046,
          rim - lace.deep + 0.04,
          0xe7e5e1,
        ),
      ),
    0,
    0,
    0,
    1,
    1,
    1,
    0xffffff,
  )
  const tiles = Math.max(1, Math.round(long / lace.wide)),
    each = long / tiles
  for (let i = 0; i < tiles; i++)
    relief(
      'sevres-lace',
      flowerTile,
      (i + 0.5) * each - long / 2,
      top,
      rim - 0.024,
      each / lace.wide,
      1,
      1,
      mix(0xffffff, 0xd3dce2, noise(i * 3.7, long * 9)),
    )
  const row = (n: number, at: (q: number) => [number, number, number], width: number) => {
    for (let i = 0; i < n; i++) {
      const [x, z, turn] = at((i + 0.5) / n)
      const own = noise(i * 5.1, long * 7 + turn)
      const tint = i % 2 ? mix(0x4f5f92, 0x7784ab, own) : mix(0x90acb3, 0xb3c4c4, own)
      relief('sevres-upright', upright, x, top, z, width / n / 0.0605, 1, 1, tint, turn)
    }
  }
  row(tiles * 3, (q) => [(q - 0.5) * long, rim, 0], long)
  if (ends) row(6, (q) => [long / 2, q * rim, -90], rim)
  if (ends) row(6, (q) => [-long / 2, q * rim, 90], rim)
}
function pool(u: number, v: number) {
  const { walk: near, path, plot, up, water } = pools,
    out = pools.out,
    side = u > 0 ? 'east' : 'west'
  const along = (make: () => void, a: number, b: number, bearing: number) =>
    group(u * a, floor, v * b, bearing, make)
  // Round the plot with the cone, where the pool turns its corner.
  const leg = plot - near
  const stone = rim - lace.deep
  along(
    () => kerb(leg + stone - 0.024, leg, (0.012 - stone / 2) * u * v),
    plot,
    near + (leg + stone) / 2 - 0.012,
    u > 0 ? -90 : 90,
  )
  const arm = plot + rim - path
  along(
    () => kerb(arm, arm - lace.deep, (-lace.deep / 2) * u * v, true),
    path + arm / 2,
    plot,
    v > 0 ? 0 : 180,
  )
  // The far sides, toward the hall and toward the piers.
  along(() => kerb(up - near), out, (near + up) / 2, u > 0 ? 90 : -90)
  const long = out - rim - path
  along(() => kerb(long), path + long / 2, up, v > 0 ? 180 : 0)
  relief(
    'sevres-pool ' + side + v,
    () => {
      const sheets = [
        [plot + rim - 0.01, out - rim + 0.01, near - 0.01, up - rim + 0.01],
        [path - 0.01, plot + rim - 0.01, plot + rim - 0.01, up - rim + 0.01],
      ].map(([x0, x1, z0, z1]) =>
        new T.PlaneGeometry(x1 - x0, z1 - z0)
          .rotateX(-Math.PI / 2)
          .translate((x0 + x1) / 2, 0, (z0 + z1) / 2),
      )
      const g = fuse(...sheets.map((q) => painted(q, 0x1a211b)))
      g.name = 'glazed-water of Sèvres'
      return mirrored(g, u, v)
    },
    0,
    water,
    0,
    1,
    1,
    1,
    0xffffff,
    0,
  )
}
// Water lilies in square wooden trays that stand just under the water. CNAM-II-12 shows
// the pool to the south-west from above, and A47088S the same pool in late September with
// larger rafts. Trays, rafts and single pads are measured in both, in metres out from the
// middle of the garden. The other three pools repeat it.
const trays: P2[] = [
  [8.14, 5.49],
  [7.36, 6.34],
  [7.02, 4.62],
  [4.69, 5.5],
]
const rafts: [x: number, z: number, reach: number, pads: number][] = [
  [8.1, 5.42, 0.13, 3],
  [7.84, 5.24, 0.08, 2],
  [7.12, 6.02, 0.2, 12],
  [7.27, 6.38, 0.07, 3],
  [6.85, 4.3, 0.24, 13],
  [6.63, 5.62, 0.1, 4],
  [7.88, 5.97, 0.02, 1],
  [8.13, 5.97, 0.06, 3],
  [7.79, 6.28, 0.01, 1],
  [4.6, 5.52, 0.12, 5],
  [4.4, 6.07, 0.24, 9],
  [3.95, 5.37, 0.26, 9],
  [3.86, 6.1, 0.2, 5],
  [8.62, 6.28, 0.3, 11],
  [7.6, 4.72, 0.26, 13],
  [8.15, 4.05, 0.1, 3],
  [7.0, 2.85, 0.25, 11],
  [7.8, 2.45, 0.18, 6],
  [6.25, 2.68, 0.16, 7],
  [5.4, 6.0, 0.24, 14],
  [5.5, 6.5, 0.22, 10],
]
function lilies(u: number, v: number) {
  const roll = dice(97),
    parts: T.BufferGeometry[] = []
  for (const [x, z] of trays) {
    const half = 0.215,
      wood = 0x26261d
    for (const s of both) {
      parts.push(slab(x + s * half, 0.001, z, 0.024, 0.002, 2 * half, wood))
      parts.push(slab(x, 0.001, z + s * half, 2 * half, 0.002, 0.024, wood))
    }
  }
  let k = 0
  for (const [x, z, reach, count] of rafts)
    for (let i = 0; i < count; i++, k++) {
      const a = i * 2.4 + roll(),
        d = reach * Math.sqrt((i + 0.3) / count)
      const leaf = new T.CircleGeometry(0.042 + 0.03 * roll(), 18, roll() * 6, 5.95)
        .rotateX(-Math.PI / 2)
        .translate(x + d * Math.sin(a), 0.005 + 0.0012 * (i % 6), z + d * Math.cos(a))
      parts.push(
        painted(
          leaf,
          [0x4c5a40, 0x59633f, 0x465840, 0x5f6248, 0x4c5a40, 0x59633f, 0x4f5c3e, 0x68604a][k % 8],
        ),
      )
    }
  const g = mirrored(fuse(...parts), u, v)
  g.name = 'glazed-water leaves of Sèvres'
  return g
}
// A shape for the other side, with its faces turned back out.
function mirrored(g: T.BufferGeometry, u: number, v: number) {
  if (u * v < 0) {
    const at = g.index!.array
    for (let i = 0; i < at.length; i += 3) [at[i], at[i + 1]] = [at[i + 1], at[i]]
  }
  const p = g.attributes.position,
    n = g.attributes.normal
  for (let i = 0; i < p.count; i++) {
    p.setXYZ(i, p.getX(i) * u, p.getY(i), p.getZ(i) * v)
    n.setXYZ(i, n.getX(i) * u, n.getY(i), n.getZ(i) * v)
  }
  return g
}

// Clay pot, 55 cm across, with waves pressed round it, and clipped box.
function pot() {
  const top = 0.31
  const wall = (y: number) => 0.21 + 0.028 * (y / top)
  const g = turned(
    [
      [wall(0), 0],
      [wall(0.03) + 0.004, 0.03],
      [wall(0.262), 0.262],
      [wall(0.262) + 0.012, 0.27],
      [wall(top) + 0.013, 0.3],
      [wall(top) + 0.002, top],
      [wall(top) - 0.03, top],
      [wall(top) - 0.035, 0.25],
      [0, 0.25],
    ],
    64,
    (x, y, z) =>
      y > 0.24 && y < 0.26 ? 0x7a6756 : mix(0xc6b19c, 0xa58e79, 0.6 * noise(x * 11 + 5, y * 9 + z * 11)),
  )
  // Zigzags cut in the wet clay between two lines.
  const cut: T.BufferGeometry[] = []
  const line = (from: P2, to: P2) =>
    cut.push(
      sheet(
        8,
        1,
        (u, v) => {
          const a = from[0] + (to[0] - from[0]) * u,
            y = from[1] + (to[1] - from[1]) * u + (v - 0.5) * 0.006,
            r = wall(y) + 0.0045
          return [r * Math.sin(a), y, r * Math.cos(a)]
        },
        0xd9c9b2,
      ),
    )
  const teeth = 18,
    w = (2 * Math.PI) / teeth
  for (let i = 0; i < teeth; i++) {
    for (const y of [0.052, 0.244]) line([i * w, y], [(i + 1) * w, y])
    for (const y of [0.07, 0.115, 0.16]) {
      line([i * w, y], [(i + 0.5) * w, y + 0.06])
      line([(i + 0.5) * w, y + 0.06], [(i + 1) * w, y])
    }
  }
  return fuse(g, ...cut)
}
function potted(x: number, y: number, z: number) {
  const turn = (Math.round(x * 31 + z * 57) * 47) % 360,
    k = 1 + 0.05 * Math.sin(x * 9 + z * 5)
  relief('sevres-pot', pot, x, y, z, 1, 1, 1, 0xffffff, turn)
  shorn(
    x,
    y + 0.28,
    z,
    [
      [0.2, 0.02],
      [0.29, 0.13],
      [0.325, 0.27],
      [0.305, 0.43],
      [0.24, 0.57],
      [0.14, 0.67],
      [0, 0.71],
    ].map(([r, h]): P2 => [r * k, h * k]),
    0.6,
  )
}

// Bouchard's fountain: a cross of four white tiled walls that go down in rounded
// steps, a round bowl of flowers over the crossing, and scales of green glazed ware on
// every step for the water that a spout pours on them. On each side a girl sits with
// an animal, drawn in one sunk line. Three of the drawings are whole in A47066 and
// A47087S and are traced by tools/sevres_figures.py. The other sides repeat them.
// It is drawn 2.36 m long, as the plates first gave it, and set to its true size.
const half = 0.14,
  full = 2.36
const steps: P2[] = [
  [0.8, 1.19],
  [1.1, 1.035],
  [1.36, 0.88],
  [1.64, 0.725],
  [1.92, 0.57],
  [full, 0.42],
]
function outline() {
  const line: P2[] = [[0.3, steps[0][1]]]
  steps.forEach(([x, y], i) => {
    const next = steps[i + 1]
    if (!next) return void line.push([x, y])
    // A round nose, then a small hollow where it meets the next step.
    const r = y - next[1] - 0.025
    for (let k = 0; k <= 9; k++) {
      const a = (k / 9) * (Math.PI / 2)
      line.push([x - r + r * Math.sin(a), y - r + r * Math.cos(a)])
    }
    for (let k = 1; k <= 3; k++) {
      const a = (k / 3) * (Math.PI / 2)
      line.push([x - 0.02 * Math.sin(a), y - r - 0.025 * Math.sin(a)])
    }
  })
  return line
}
// The scale over one step, 0 at its top and 1 at its lip.
function scale(x0: number, i: number) {
  const [x, y] = steps[i],
    r = y - steps[i + 1][1] - 0.012
  const flat = x - r - x0,
    turn = (r * Math.PI) / 2,
    long = flat + turn
  const wide = half + 0.012
  const at = (t: number): { p: P2; n: P2 } => {
    const q = t * long
    if (q < flat) return { p: [x0 + q, y], n: [0, 1] }
    const a = (q - flat) / r
    return { p: [x - r + r * Math.sin(a), y - r + r * Math.cos(a)], n: [Math.sin(a), Math.cos(a)] }
  }
  // Three lobes across: a broad fluted one between two smooth ones.
  const lobe = (s: number) => {
    const a = Math.abs(s)
    return a < 0.46
      ? 0.03 * Math.sqrt(1 - (a / 0.46) ** 2 * 0.86)
      : 0.016 * Math.sqrt(Math.max(0, 1 - ((a - 0.73) / 0.29) ** 2))
  }
  const glaze = (t: number, s: number) => {
    const flute = Math.abs(((s * 9.5) % 1) + 1) % 1
    const streak = noise(s * 34 + i * 7, t * 2.6)
    const dark =
      ease(0.35, 1, t) * (0.35 + 0.65 * streak) + (Math.abs(s) < 0.46 && flute < 0.2 ? 0.2 : 0)
    const base = mix(0xc6c9c4, 0x9ea5a1, 0.65 * noise(s * 5 + i * 3, t * 4) + 0.2)
    return mix(base, 0x666f6b, Math.min(0.9, 0.85 * dark))
  }
  const skin = (inside: number) =>
    sheet(
      44,
      22,
      (u, v) => {
        const s = (0.5 - u) * 2
        // The lip hangs lower in the middle of each lobe.
        const t = v * (1 + 0.05 * Math.max(0, lobe(s) / 0.03 - 0.4))
        const { p, n } = at(t)
        const h = (lobe(s) + 0.012 * ease(0.6, 1, v) + 0.012) * (1 - inside) - 0.004
        const rib = Math.abs(s) < 0.46 ? 0.0022 * Math.sin(s * 60) * ease(0.1, 0.4, v) : 0
        return [p[0] + n[0] * (h + rib), p[1] + n[1] * (h + rib), s * wide]
      },
      () => 0xffffff,
      true,
    )
  const g = skin(0)
  const c = g.attributes.color,
    tone = new T.Color()
  for (let k = 0; k < c.count; k++) {
    tone.setHex(glaze(Math.floor(k / 45) / 22, (0.5 - (k % 45) / 44) * 2))
    c.setXYZ(k, tone.r, tone.g, tone.b)
  }
  // Close the lip so that it casts its dark line on the scale below.
  const lip = sheet(
    44,
    1,
    (u, v) => {
      const s = (0.5 - u) * 2
      const { p, n } = at(1 + 0.05 * Math.max(0, lobe(s) / 0.03 - 0.4))
      const h = (lobe(s) + 0.024) * (1 - v) - 0.004
      return [p[0] + n[0] * h, p[1] + n[1] * h, s * wide]
    },
    0x39463f,
    true,
  )
  return [g, lip]
}
type Stroke = P2[]
// Which drawing is on the two sides of the arms to the east, south, west and north.
const faces = [
  [0, 2],
  [1, 2],
  [0, 2],
  [1, 0],
]
const drawings = figures as unknown as Stroke[][]
function arm(k: number) {
  const line = outline()
  const over = (x: number) => {
    let y = 0
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]]
      if ((x - a[0]) * (x - b[0]) <= 0)
        y = Math.max(
          y,
          a[1] + ((b[1] - a[1]) * (x - a[0])) / (Math.abs(b[0] - a[0]) < 1e-6 ? 1 : b[0] - a[0]),
        )
    }
    return x <= 0.3 ? steps[0][1] : y || steps[5][1]
  }
  const paint = (x: number, y: number) =>
    mix(
      mix(
        0xf0eeea,
        0xdfdcd6,
        noise(Math.floor(x / 0.285) * 3.1 + 5, Math.floor((y - 0.076) / 0.153) * 7.7),
      ),
      0xc9c1af,
      0.35 * noise(x * 2.4, y * 3) * noise(x * 11, y * 9) +
        0.4 * ease(0.25, 0.08, y) * noise(x * 6, y * 4),
    )
  const parts: T.BufferGeometry[] = []
  const quad = (a: P2, b: P2, w: number, off: number, z: number, tone: number, s: number) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      nx = -(b[1] - a[1]) / l,
      ny = (b[0] - a[0]) / l
    parts.push(
      sheet(
        1,
        1,
        (u, v) => {
          const q = off + (v - 0.5) * w
          return [a[0] + (b[0] - a[0]) * u + nx * q, a[1] + (b[1] - a[1]) * u + ny * q, z]
        },
        tone,
        s < 0,
      ),
    )
  }
  for (const s of both) {
    const z = s * half
    parts.push(
      sheet(
        66,
        12,
        (u, v) => {
          const x = (s > 0 ? u : 1 - u) * full
          return [x, over(x) * v, z]
        },
        paint,
      ),
    )
    // Joints of the tiles, five courses in broken bond.
    for (let j = 0; j < 7; j++) {
      const y = 0.222 + 0.153 * j
      let from = 0.27
      for (let x = 0.27; x <= full; x += 0.04)
        if (over(x) < y + 0.03 || x + 0.04 > full) {
          if (x - from > 0.05) quad([from, y], [x - 0.02, y], 0.0028, 0, z * 1.004, 0xaaa392, s)
          break
        }
      for (let x = 0.36 + (j % 2) * 0.14; x < full - 0.05; x += 0.285)
        if (over(x) > y + 0.02)
          quad([x, y - (j ? 0.153 : 0.107)], [x, y], 0.0028, 0, z * 1.004, 0xaaa392, s)
    }
    // A low white border with worn ornament, over the dark foot in the water.
    parts.push(
      sheet(
        230,
        6,
        (u, v) => {
          const x = 0.2 + (s > 0 ? u : 1 - u) * (full - 0.2)
          const curl = 0.5 + 0.5 * Math.sin(x * 44 + 2.4 * Math.sin(v * Math.PI * 2 + x * 13))
          const bed = Math.sin(v * Math.PI) ** 0.3
          return [x, 0.078 + 0.078 * v, z + s * (0.006 + 0.006 * bed + 0.005 * curl * bed)]
        },
        (x, y) => mix(0xf4f2ef, 0xd1cec8, 0.5 * noise(x * 26, y * 40)),
      ),
      slab(1.2, -0.16, z + s * 0.004, 2.3, 0.236, 0.014, (x, y) =>
        mix(0x4b4b45, 0x77766c, noise(Math.floor(x / 0.15) * 3, y * 9)),
      ),
    )
    // The drawing is sunk in the clay: a dark line, and light on its lower edge.
    const which = faces[k][s > 0 ? 0 : 1]
    for (const stroke of drawings[which]) {
      // One band each, never loose pieces, or parts of a line are lost a few steps away.
      const n = stroke.length - 1
      const ribbon = (w: number, light: boolean, z: number, tone: number) =>
        parts.push(
          sheet(
            n,
            1,
            (u, v) => {
              const i = Math.round(u * n)
              const [a, b] = [stroke[Math.max(0, i - 1)], stroke[Math.min(n, i + 1)]]
              const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
              const way = light ? (-0.0055 * (b[0] - a[0])) / l : 0
              const q = way + (v - 0.5) * w
              return [stroke[i][0] - ((b[1] - a[1]) / l) * q, stroke[i][1] + ((b[0] - a[0]) / l) * q, z]
            },
            tone,
            s < 0,
          ),
        )
      ribbon(0.0075, false, z * 1.009, 0x87837a)
      ribbon(0.0045, true, z * 1.006, 0xf8f5ee)
    }
    if (which)
      parts.push(
        painted(new T.TorusGeometry(0.03, 0.009, 8, 20).translate(1.6, 0.17, z + s * 0.012), 0xe3e0da),
        painted(
          new T.CylinderGeometry(0.028, 0.028, 0.004, 20)
            .rotateX(Math.PI / 2)
            .translate(1.6, 0.17, z + s * 0.012),
          0x1b1c19,
        ),
      )
  }
  const last = steps[4][0],
    tip = full
  // White end with a flat coping, on a dark foot stone.
  parts.push(
    sheet(
      8,
      4,
      (u, v) => [tip + 0.02 * Math.cos((u - 0.5) * Math.PI), 0.42 * v, (0.5 - u) * 2 * half],
      (x, y, z) => paint(z + x, y),
    ),
    slab((last + tip) / 2 + 0.02, 0.385, 0, tip - last + 0.1, 0.04, 2 * half + 0.07, (x, y, z) =>
      mix(0xdfe0d5, 0xaab5a8, noise(x * 7, z * 9 + y)),
    ),
    slab(tip + 0.03, 0, 0, 0.13, 0.07, 0.36, 0x8b8c84),
  )
  steps.slice(0, 5).forEach((_, i) => parts.push(...scale(i ? steps[i - 1][0] - 0.03 : 0.5, i)))
  // The rolled edge of the coping, seen from the side as one grey line.
  const path = line.filter(([x]) => x < last + 0.01)
  for (const s of both)
    parts.push(
      sheet(
        path.length - 1,
        1,
        (u, v) => {
          const [x, y] = path[Math.round(u * (path.length - 1))]
          return [x, y + 0.004 - 0.032 * (1 - v), s * (half + 0.014)]
        },
        (x, y) => mix(0x969c98, 0x6d7571, noise(x * 12, y * 12)),
        s < 0,
      ),
      sheet(
        path.length - 1,
        1,
        (u, v) => {
          const [x, y] = path[Math.round(u * (path.length - 1))]
          return [x, y - 0.028, s * (half + 0.014 * v)]
        },
        0x59635c,
        s > 0,
      ),
    )
  // Spout: a white ring over the first scale.
  parts.push(
    painted(
      new T.TorusGeometry(0.044, 0.016, 10, 24).rotateY(Math.PI / 2).translate(0.62, 1.265, 0),
      0xe1dfd9,
    ),
    painted(
      new T.CylinderGeometry(0.042, 0.042, 0.1, 20, 1, true)
        .rotateZ(Math.PI / 2)
        .translate(0.58, 1.265, 0),
      0xc9ccbf,
    ),
    painted(new T.CircleGeometry(0.043, 20).rotateY(Math.PI / 2).translate(0.605, 1.265, 0), 0x15170f),
  )
  const g = fuse(...parts)
  g.name = 'glazed-fountain arm'
  return g
}
// The round bowl over the crossing, on a square white pier that stands across the
// corners between the arms.
function trough() {
  const tone = (x: number, y: number, z: number) => {
    const a = Math.atan2(x, z)
    // One blue-grey coat, mottled finely. Close to, thin runs show in it, never broad bands.
    const run = 0.6 * noise(a * 58, y * 4) + 0.4 * noise(a * 21 + 3, y * 19)
    return mix(
      mix(0xa3adac, 0x87918f, ease(0.3, 0.75, run)),
      0xc3c9c6,
      // Pale runs that start at the rim and thin out downwards (A47087S).
      0.45 * ease(0.5, 0.8, noise(a * 47 + 4, y * 5)) * ease(1.2, 1.4, y),
    )
  }
  const bowl = turned(
    [
      [0.3, 0.985],
      [0.4, 1.02],
      [0.5, 1.095],
      [0.552, 1.165],
      [0.586, 1.175],
      [0.592, 1.188],
      [0.586, 1.202],
      [0.57, 1.21],
      [0.571, 1.265],
      [0.573, 1.33],
      [0.576, 1.38],
      [0.578, 1.425],
      [0.57, 1.436],
      [0.548, 1.436],
      [0.54, 1.425],
      [0.535, 1.37],
    ],
    180,
    (x, y, z) => (y < 1.17 ? mix(tone(x, y, z), 0x6d7673, 0.55) : tone(x, y, z)),
  )
  const w = 0.608
  const pier = (x: number, y: number, z: number) =>
    mix(0xf0eeea, 0xcfc8b9, 0.55 * noise(x * 3 + z * 2, y * 3) + 0.4 * ease(0.2, 0, y))
  const g = fuse(
    bowl,
    painted(new T.CircleGeometry(0.54, 40).rotateX(-Math.PI / 2).translate(0, 1.385, 0), 0x3d3328),
    softSlab(0, 0.06, 0, w, 0.8, w, pier),
    softSlab(0, 0.86, 0, w + 0.035, 0.035, w + 0.035, pier),
    softSlab(0, 0.895, 0, w + 0.06, 0.065, w + 0.06, pier),
    softSlab(0, 0.96, 0, w + 0.03, 0.03, w + 0.03, pier),
    slab(0, -0.16, 0, w + 0.02, 0.23, w + 0.02, 0x50504a),
  )
  g.name = 'glazed-fountain box'
  return g
}
function water() {
  const size = fountain.arm / full
  const work = () => {
    for (const k of [0, 1, 2, 3])
      relief('sevres-fountain arm' + k, () => arm(k), 0, 0, 0, 1, 1, 1, 0xffffff, k * 90)
    relief('sevres-fountain box', trough, 0, 0, 0, 1, 1, 1, 0xffffff, 45)
    // Upright geraniums that leave the whole bowl bare (A47087S, A47066).
    // Their round leaves have wide pale edges, and the heads are a dull brick red. It is a tall, loose
    // bunch (A45520S, A47066), wider than high in A47087S.
    const { sin, sqrt, cos } = Math
    const bunch = (n: number, from: number, to: number, height: number, lean: number): Seedling[] =>
      Array.from({ length: n }, (_, i) => {
        const r = from + (to - from) * sqrt((i + 0.4) / n)
        const [x, z] = [sin(2.4 * i), cos(2.4 * i)]
        return {
          x: r * x,
          y: 1.375,
          z: r * z,
          size: 1 + 0.16 * sin(5.1 * i),
          height: height * (1 + 0.14 * sin(3.7 * i)),
          turn: 1.9 * i,
          tilt: new T.Vector3(lean * x, 1, lean * z).normalize(),
          colour: [0x9a4334, 0x8c3a2e, 0xa7543e][i % 3],
        }
      })
    grow('edged', bunch(17, 0, 0.44, 1.22, 0.12))
    grow('edgedLeaf', bunch(11, 0.42, 0.5, 0.85, 0.4))
    const bed = full,
      shore = 1.93
    // Round kerb of green-grey stoneware, a ring of earth, and the water inside it.
    relief(
      'sevres-bed',
      () =>
        fuse(
          turned(
            [
              [bed + 0.005, 0],
              [bed, 0.075],
              [bed - 0.01, 0.085],
              [bed - 0.095, 0.085],
              [bed - 0.105, 0.07],
              [bed - 0.105, -0.02],
            ],
            96,
            (px, y, pz) => {
              const a = Math.atan2(px, pz)
              const joint = Math.abs(((a * bed) / 0.62 + 40) % 1) < 0.012 ? 0.6 : 0
              return mix(mix(0xa9b3a7, 0xc6cabd, noise(a * 9, y * 30)), 0x5f645c, joint)
            },
          ),
          turned(
            [
              [bed - 0.1, 0.03],
              [shore, 0.035],
              [shore - 0.03, -0.12],
            ],
            64,
            (px, _y, pz) => mix(0x3b3026, 0x5a4a39, noise(px * 9, pz * 9)),
          ),
        ),
      0,
      0,
      0,
      1,
      1,
      1,
      0xffffff,
    )
    relief(
      'sevres-basin',
      () => {
        const g = painted(new T.CircleGeometry(shore - 0.015, 48).rotateX(-Math.PI / 2), 0x2a2419)
        g.name = 'glazed-water of the fountain'
        return g
      },
      0,
      0.014,
      0,
      1,
      1,
      1,
      0xffffff,
    )
    const roll = dice(91),
      leaves: Seedling[] = []
    // Dark red bedding, plant by plant on bare stalks, uneven in height. The kerb stays
    // clear (A47087S).
    for (let i = 0; i < 430; i++) {
      const r = shore + 0.05 + (bed - shore - 0.23) * Math.sqrt(roll()),
        a = (i + 0.7 * roll()) * ((2 * Math.PI) / 430)
      const px = r * Math.sin(a),
        pz = r * Math.cos(a)
      if (Math.min(Math.abs(px), Math.abs(pz)) < half + 0.08) continue
      leaves.push({
        x: px,
        y: 0.03,
        z: pz,
        size: 0.62 + 0.32 * roll(),
        height: 0.5 + 0.34 * roll() + 0.3 * roll() ** 4,
        turn: roll() * 6.3,
        tilt: new T.Vector3(0.3 * (roll() - 0.5), 1, 0.3 * (roll() - 0.5)).normalize(),
        shade: 0.5,
      })
    }
    grow('perilla', leaves)
  }
  group(0, floor, 0, 0, () => sized(size, work))
}

// The kerb between a pool and the walk to the piers: a square block with a small head
// on it at either end, and between them low white tiled stones that swing out over the
// water. A47066 shows the whole of it, A47088S one block close up. x is toward the
// halls, and z runs from the middle of the garden outward.
const kerbEnds = [4.98, 7.42]
function curvedKerb() {
  const [from, to] = kerbEnds,
    down = walk.h + 0.35
  const tone = (x: number, y: number, z: number) =>
    mix(0xf0eeea, 0xcfc8b9, 0.45 * noise(x * 3 + 2, z * 3 + y * 5) + 0.25 * ease(0.07, 0, y))
  const parts: T.BufferGeometry[] = []
  for (const z of kerbEnds)
    parts.push(
      softSlab(0, 0, z, 0.4, 0.29, 0.42, tone),
      softSlab(0, 0.29, z, 0.31, 0.055, 0.33, tone),
      smallHead()
        .rotateY(z === from ? Math.PI / 2 : -Math.PI / 2)
        .translate(0, 0.34, z),
    )
  // Its section, from the foot on the walk over the level top to the water.
  const wide = 0.15
  const section: P2[] = [
    [-wide, -0.02],
    [-wide, 0.15],
    [-wide, 0.15],
    [-wide + 0.02, 0.166],
    [-wide + 0.02, 0.166],
    [wide - 0.02, 0.182],
    [wide - 0.02, 0.182],
    [wide, 0.166],
    [wide, 0.166],
    [wide, -down],
  ]
  const n = 40
  const at = (u: number, k: number): [number, number, number] => {
    const t = 2 * u - 1,
      [out, y] = section[k],
      long = to - from - 0.2
    // The joints between its stones are a hair lower than their faces.
    const crown = 0.035 * (1 - t * t)
    const bow = 0.32 * (1 - t * t),
      lean = Math.atan((-0.64 * t * 2) / long)
    return [
      bow + out * Math.cos(lean) - 0.02,
      y > 0 ? y + crown : y,
      (from + to) / 2 + (t * long) / 2 - out * Math.sin(lean),
    ]
  }
  parts.push(
    sheet(
      n,
      section.length - 1,
      (u, v) => at(u, Math.round(v * (section.length - 1))),
      (x, y, z) => mix(tone(x, y, z), 0xb9b2a4, Math.abs(((z - from) / 0.348) % 1) < 0.02 ? 0.7 : 0),
      true,
    ),
    sheet(n, section.length - 1, (u, v) => at(u, Math.round(v * (section.length - 1))), tone),
  )
  return fuse(...parts)
}
// A small notice that leans against the hedge in the south-east corner. Its lines
// cannot be read in A47066, so they are only grey here.
function notice() {
  const roll = dice(66)
  const parts = [slab(0, 0, 0, 0.34, 0.56, 0.018, 0xf0eee6)]
  for (let i = 0; i < 11; i++) {
    const w = 0.13 + 0.11 * roll()
    parts.push(slab(0, 0.48 - 0.036 * i, 0.0095, w, 0.007, 0.001, 0xaaa79f))
  }
  return fuse(...parts).rotateX(-0.3)
}
function planter(x: number, z: number) {
  const green = 0x35443a
  box(x, floor + 0.05, z, 1.24, 0.47, 0.44, green)
  box(x, floor + 0.5, z, 1.28, 0.04, 0.48, green)
  for (const u of both)
    for (const v of both) box(x + u * 0.55, floor, z + v * 0.17, 0.07, 0.06, 0.07, green)
  blooms(
    x,
    floor + 0.5,
    z,
    1.14,
    0.4,
    0.36,
    x > 0 ? [0xe6e4df, 0xd98f7d, 0xe6e4df] : [0xb5402e, 0xe6e4df, 0xe6e4df],
    true,
  )
}

// Bricks on the flat, 17 cm long and 7 cm wide, side by side along x or along z from the
// near corner of the row.
function laidBricks(x: number, z: number, count: number, along: 'x' | 'z') {
  return Array.from({ length: count }, (_, i) => {
    const far = 0.036 + 0.0714 * i,
      tone = mix(0x8a6a58, 0x65534a, noise(i * 5.3 + x, i * 2.9 + z))
    return along === 'x'
      ? slab(x + far, 0, z + 0.085, 0.064, 0.009, 0.168, tone)
      : slab(x + 0.085, 0, z + far, 0.168, 0.009, 0.064, tone)
  })
}

export function sevresGarden() {
  ground()
  relief('sevres-tiles', tiles, 0, floor, 0, 1, 1, 1, 0xffffff)
  group(middle.x, 0, middle.z, 0, () => {
    const plain = (key: string, w: number, h: number, d: number, x: number, y: number, z: number) =>
      relief(
        key,
        () =>
          softSlab(0, 0, 0, w, h, d, (a, b, c) =>
            mix(0xe6e4df, 0xc0b9aa, 0.4 * noise(a * 3 + c, b * 7)),
          ),
        x,
        y,
        z,
        1,
        1,
        1,
        0xffffff,
      )
    const deep = pools.water - 0.1,
      tall = floor + walk.h - deep,
      stand = floor + walk.h
    for (const u of both)
      for (const v of both) {
        pool(u, v)
        relief('sevres-lilies ' + u + v, () => lilies(u, v), 0, pools.water, 0, 1, 1, 1, 0xffffff)
        // A strip of brown brick laid flat in the walk, turning along the low seat (A47088S).
        // How far it runs on toward the piers is inferred.
        relief(
          'sevres-brick strip ' + u + v,
          () =>
            mirrored(
              fuse(
                slab(2.51, 0, 5.45, 0.52, 0.004, 0.18, 0x6f6458),
                slab(2.335, 0, 6.54, 0.17, 0.004, 2, 0x6f6458),
                ...laidBricks(2.25, 5.365, 7, 'x'),
                ...laidBricks(2.25, 5.545, 28, 'z'),
              ),
              u,
              v,
            ),
          0,
          floor,
          0,
          1,
          1,
          1,
          0xffffff,
        )
        const out = pools.out + 0.15,
          z = (v * (walk.inner + pools.walk)) / 2
        // The walks lie between raised edges: clipped box in pots beside those to
        // the halls, a low seat over the water beside those to the piers.
        plain(
          'sevres-edge' + u,
          out - walk.from,
          tall,
          pools.walk - walk.inner,
          (u * (out + walk.from)) / 2,
          deep,
          z,
        )
        for (let i = 0; i < 5; i++) potted(u * (5.87 + (i * (out - 6.25)) / 4), stand, z)
        const wide = 0.65,
          end = pools.up + 0.15,
          from = pools.plot - 0.05
        const x = u * (pools.path - wide / 2)
        // Level with the paving before the curved kerb.
        plain('sevres-edge', wide, tall - walk.h + 0.004, end - from, x, deep, (v * (end + from)) / 2)
        relief(
          'sevres-kerb ' + u + v,
          () => mirrored(curvedKerb(), u, v),
          u * (pools.path - 0.52),
          floor,
          0,
          1,
          1,
          1,
          0xffffff,
        )
        // Animals that lie on low bases and look to the fountain. The ram is the one
        // to the north-west and the curled animal the one to the north-east. The two
        // to the south are not seen, and repeat them.
        relief(
          'sevres-animal' + u,
          () =>
            fuse(
              softSlab(0, 0, 0, 1.06, 0.045, 0.6, 0x8d8a80),
              softSlab(0, 0.045, 0, 1.02, 0.15, 0.56, white),
              (u < 0 ? lyingRam() : curledAnimal().rotateY(Math.PI)).translate(0, 0.19, 0),
            ),
          u * 4.85,
          stand,
          z,
          1,
          1,
          1,
          0xffffff,
        )
        // A blunt cone of box in a corner of grass.
        const { x: cx, z: cz, r } = cones,
          h = 1.55
        shorn(
          u * cx,
          floor,
          v * cz,
          [
            // Straight sides, wide at the foot and flat on top (A47088S, A47066).
            [0.97 * r, 0.03],
            [r, 0.14 * h],
            [0.84 * r, 0.34 * h],
            [0.64 * r, 0.58 * h],
            [0.48 * r, 0.8 * h],
            [0.41 * r, 0.95 * h],
            [0.36 * r, h],
            [0, h],
          ],
          0.55,
        )
        // A slim pointed yew where the hedge ends, before the cut corner of each hall. Three
        // of the four stand in A47066, A47087S and A47088S, and CNAM-II-12 was taken from
        // where the fourth would be.
        // The hedges of the garden and of the hall meet round its foot.
        if (u > 0 || v < 0) {
          hedge(u * 10.2, floor, v * 7.12, 0.45, 0.76, 1.56)
          shorn(
            u * 10.35,
            floor,
            v * 7.1,
            [
              [0.24, 0.02],
              [0.31, 0.3],
              [0.27, 0.7],
              [0.18, 1.2],
              [0.09, 1.62],
              [0.02, 1.86],
              [0, 1.88],
            ],
            0.7,
          )
        }
        const q = pools.plot - 0.1
        const line: P2[] = (
          [
            [q, q],
            [q, 3],
            [4.3, 3.2],
            [3.2, 4.3],
            [2.95, q],
          ] as P2[]
        ).map(([a, b]) => [u * Math.max(a, pools.path), v * b])
        grassPlot('sevres-corner' + u + v, line, () => floor + 0.012, { tile: 0.3 })
      }
    relief('sevres-notice', notice, 4.4, floor + 0.08, 7.62, 1, 1, 1, 0xffffff, 130)
    water()
  })
  for (const s of both) {
    for (const u of both) planter(u * 2.07, s * (piers.z - 0.12))
    piers.x.slice(1).forEach((x, i) => {
      const from = piers.x[i]
      // Clipped evergreen in the openings beside the pools, up to the pointed yews. To the
      // south-west it stops short: the photographer of CNAM-II-12 stood in the gap.
      const [a, b] = [Math.max(from, s > 0 ? -8.9 : -10.25), Math.min(x, 10.25)]
      if (Math.abs(from + x) / 2 > 3 && b > a)
        hedge((a + b) / 2, floor, s * (piers.z - 0.94), b - a, 0.68, 0.62)
    })
  }
}
