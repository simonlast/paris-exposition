import { Color, Vector3 } from 'three'
import { Form, type XYZ } from '../cours/form.ts'
import { cloud } from './greceStain.ts'
import { grow } from '../../plants/bedding.ts'
import { bush, dice } from '../../plants/gardens.ts'
import { blade, shrub } from './shrub.ts'
import { ends, floor, head, porch, ring, steps } from '../../world/oratory.ts'

// The Alsatian oratory: logs in pairs under steep shingled gables, a pebbled arch and doors of open
// woodwork, all from A47139. The photograph shows the porch, the left half of the front and the
// first bays of the ring. The right half is the same turned over, and the back carries on, which is
// inferred. The belfry is cut off by the plate above its sill: its walls and cap are the plainest.
// Timber beside the white boards in the same shade: browner and duller than fresh oak (A47139).
// Weighed against the plaster it is hardly redder than that, and the roof's underside nearly black.
const honey = 0x8b8268,
  pale = 0x877d66,
  dark = 0x453a2f,
  lime = 0xaaa89c,
  stone = 0xb4aea0
// Weathered nearly to grey: beside the plaster they are half as bright (A47139).
const shingles = [0x8f8a80, 0x9b958a, 0x857f76, 0xa59e91, 0x928c83, 0x7b766e]
type P = readonly [number, number]
const beam = head + 0.3
// Roofs: height of the ridge and fall for each metre out.
const main = { ridge: 8.5, fall: 1.2, front: 1.32, eave: 3.9, foot: 2.75 }
const small = { ridge: 6.76, fall: 1.36, front: 2.98, eave: 2.2, foot: 2.22 }

export function oratoire() {
  const f = new Form(80)
  ground(f)
  posts(f)
  walls(f)
  porchGable(f)
  greatGable(f)
  roofs(f)
  belfry(f)
  doors(f)
  pots(f)
  shrubs(f)
  fence(f)
  bed(f)
  aged(f)
  return f
}

// The plate shows the timber uneven: warm where the bark came off, grey where rain ran, darker at
// the foot. A grey stain drawn from corner to corner looks like smoke on the wood.
// Against the plaster in the same shade the logs are 1.2 times as red and .68 times as blue as
// green (A47139), olive rather than honey; so is what the walk shows, measured on its picture, for
// the finish itself warms the paint. Paint above
// .3 also gets the brown pores of cours/materials.ts. Large faces are divided, for more corners.
function aged(f: Form) {
  const oak = f.parts.get('oak')!
  f.divide('oak', 0.24)
  const step = (a: number, b: number, v: number) => Math.min(1, Math.max(0, (v - a) / (b - a)))
  for (let i = 0; i < oak.count; i++) {
    const [x, y, z] = oak.p.subarray(3 * i, 3 * i + 3)
    const u = x * 1.31 + z * 1.13 + 60
    const broad = step(0.36, 0.64, cloud(u * 0.9, y * 0.7 + 4)),
      run = step(0.4, 0.68, cloud(u * 4.2 + 7, y * 0.6 + 2)),
      grey = step(0.45, 0.68, cloud(u * 1.7 + 21, y * 1.3 + 9)),
      bark = step(0.52, 0.62, cloud(u * 5.1 + 3, y * 2.1 + 31))
    // What is darker is browner too: rests of bark, not soot. The beams stay darker than the logs.
    const brown = 0.42 * broad + 0.42 * run + 0.5 * bark
    const k =
      (1.14 - 0.62 * brown - 0.16 * step(1.1, 0.62, y)) * (1 - 0.2 * step(head - 0.08, head + 0.05, y))
    oak.c[3 * i] *= k * (1.07 - 0.07 * grey)
    oak.c[3 * i + 1] *= k * (0.905 + 0.03 * grey - 0.07 * brown)
    oak.c[3 * i + 2] *= k * (0.82 + 0.13 * grey - 0.22 * brown)
  }
}

function ground(f: Form) {
  steps.forEach(({ y, z, half }, i) => {
    f.use('stone', 0xa09e94, f.vary(0.04))
    f.box(0, 0, z / 2 + 0.4, 2 * half, y, z - 0.8, 0.012)
    if (!i) return
  })
  // Grey cement, uneven like cloth that has been wet and dried, and darker where a riser meets the tread
  // below, for dust and rain stay there (A47139).
  f.divide('stone', 0.12)
  const cement = f.parts.get('stone')!
  for (let i = 0; i < cement.count; i++) {
    const [x, y, z] = cement.p.subarray(3 * i, 3 * i + 3)
    const foot = [0, ...steps.map((s) => s.y)].reduce((a, b) => (b < y - 0.004 && b > a ? b : a), 0)
    const grime = Math.max(0, 1 - (y - foot) / 0.05)
    const wide = cloud(1.3 * x + 40, 1.7 * z + 3 * y + 11),
      fine = cloud(5.1 * x + 9, 6.3 * z + 9 * y + 27)
    const k = 0.58 + 0.5 * wide + 0.2 * fine - 0.12 * grime
    for (let c = 0; c < 3; c++) cement.c[3 * i + c] *= k
  }
  f.use('stone', 0x8f8674)
  const around = Array.from({ length: 25 }, (_, i): [number, number] => {
    const a = Math.PI + (i * Math.PI) / 24
    return [Math.cos(a) * (ring.r + 0.2), ring.z + Math.sin(a) * (ring.r + 0.2)]
  })
  const plan: [number, number][] = [
    ...around,
    [ends[1] + 0.2, porch.back + 0.2],
    [-ends[1] - 0.2, porch.back + 0.2],
  ]
  for (let i = 1; i < plan.length - 1; i++) {
    const [a, b, c] = [plan[0], plan[i], plan[i + 1]]
    f.tri([a[0], floor, a[1]], [c[0], floor, c[1]], [b[0], floor, b[1]])
  }
  plan.forEach(([x, z], i) => {
    const [X, Z] = plan[(i + 1) % plan.length]
    f.quad([X, 0, Z], [x, 0, z], [x, floor, z], [X, floor, Z])
  })
}

// A log with its bark off, a groove above the foot. Under the head a plain ring, then a sunk band
// with leaves of the horse chestnut, a second ring and a strip between two grooves (A47139).
const band = { low: head - 0.425, high: head - 0.075 }
const collar = head - 0.505,
  strip = head - 0.56
function log(f: Form, x: number, z: number, r: number) {
  const k = f.random(),
    sunk = r * 0.945
  f.board([0, 1, 0], () => {
    f.use('oak', k > 0.5 ? honey : 0x7c7158, f.vary(0.16))
    f.lathe(
      x,
      z,
      [
        [floor, r * 1.03],
        [0.87, r * 1.02],
        [0.875, r * 0.985],
        [0.895, r * 0.985],
        [0.9, r * 1.015],
        // Not quite round or straight, with corners enough for the blotches of the wood.
        ...Array.from({ length: 21 }, (_, i): [number, number] => {
          const y = 1.01 + 0.0995 * i
          return [
            y,
            r *
              (1.005 - 0.006 * i * 0.1 + 0.012 * Math.sin(2.7 * y + 6 * k) * Math.min(1, (20 - i) / 4)),
          ]
        }),
        [strip, r * 0.985],
        [strip + 0.005, r * 0.955],
        [strip + 0.012, r * 0.955],
        [strip + 0.017, r * 0.99],
        [collar - 0.017, r * 0.99],
        [collar - 0.012, r * 0.955],
        [collar - 0.005, r * 0.955],
        [collar, r * 1.035],
        [band.low - 0.006, r * 1.04],
        [band.low, sunk],
        [band.high, sunk],
        [band.high + 0.004, r * 1.005],
        [head - 0.012, r * 1.005],
        [head, r * 0.93],
      ],
      22,
      0.008,
      3,
    )
  })
  // Knots, a few to a log: faint brown ovals two or three fingers wide, flush with the wood and a
  // little darker at the heart.
  for (let i = 0; i < 9; i++) {
    const [a, y, wide] = [6.28 * f.random(), 0.98 + 2.1 * f.random(), 0.05 + 0.12 * f.random() ** 1.5]
    const on = (w: number, t: number): XYZ => {
      const b = a + wide * w * Math.sin(t)
      return [
        x + Math.sin(b) * r * 1.022,
        y + 1.15 * r * wide * w * Math.cos(t),
        z + Math.cos(b) * r * 1.022,
      ]
    }
    for (let j = 0; j < 12; j++) {
      const [t, u] = [(j * Math.PI) / 6, ((j + 1) * Math.PI) / 6]
      f.use('oak', 0x776a4f)
      f.quad(on(1, t), on(0.5, t), on(0.5, u), on(1, u))
      f.use('oak', 0x5f5139)
      f.tri(on(0.5, t), on(0, 0), on(0.5, u))
    }
  }
  // Three leaves go round, each of seven leaflets that fill the height of the band. A leaflet is
  // hollow between its raised edges and the rib, bends to one side, and has side veins cut aslant.
  // On the museum's large scan a leaflet is a good quarter of the log wide and touches the next.
  const middle = (band.low + band.high) / 2
  const ribs = [
    [-1, 0],
    [-0.86, 0.011],
    [-0.45, 0.003],
    [0, 0.0085],
    [0.45, 0.003],
    [0.86, 0.011],
    [1, 0],
  ]
  const veins = 16
  for (let i = 0; i < 3; i++) {
    const a = ((i + 2 * k) / 3) * 2 * Math.PI,
      y = middle + 0.05 * (f.random() - 0.5),
      lean = (f.random() - 0.5) * 1.6
    for (let j = 0; j < 7; j++) {
      const way = lean + (j - 3) * 0.83 + 0.12 * (f.random() - 0.5),
        bend = (0.12 + 0.2 * f.random()) * (j < 3 ? -1 : 1)
      const [c, s] = [Math.cos(way), Math.sin(way)]
      const free = (c > 0 ? band.high - y : y - band.low) - 0.004
      const long = Math.min(0.2 - 0.01 * Math.abs(j - 3), (1.14 * free) / Math.max(0.05, Math.abs(c)))
      const wide = 0.056 * Math.min(1, 0.5 + long / 0.3)
      const on = (q: number, [side, out]: number[]): XYZ => {
        // Broadest beyond the middle, pointed at the tip. The veins run outward from the rib.
        const inner = Math.sin((Math.PI * q) / veins),
          t = q / veins + 0.07 * Math.abs(side) * inner,
          cut = q % 2 && Math.abs(side) === 0.45 ? -0.0022 : 0
        const half =
            wide * Math.pow(Math.sin(Math.PI * Math.pow(q / veins, 1.4)), 0.7) + 0.003 * (1 - t),
          over = half * side + bend * long * t * t
        const [u, v] = [s * long * t + c * over, c * long * t - s * over]
        const R = sunk + 0.0012 + (out + cut) * Math.min(1, 6 * t + 0.6) * Math.min(1, 5 * (1 - t))
        const b = a + u / r
        const h = Math.min(band.high - 0.002, Math.max(band.low + 0.002, y + v))
        return [x + Math.sin(b) * R, h, z + Math.cos(b) * R]
      }
      f.use('oak', honey, 1.02 + 0.08 * f.random())
      for (let q = 0; q < veins; q++)
        for (let e = 0; e < 6; e++)
          f.quad(on(q, ribs[e]), on(q, ribs[e + 1]), on(q + 1, ribs[e + 1]), on(q + 1, ribs[e]))
    }
  }
}
const circle = (i: number, r = ring.r as number): P => {
  const a = Math.PI + (i * Math.PI) / (ring.n - 1)
  return [Math.cos(a) * r, ring.z + Math.sin(a) * r]
}
function posts(f: Form) {
  for (const s of [-1, 1]) {
    for (const u of porch.posts) {
      log(f, s * u, porch.z, 0.163)
      log(f, s * u, porch.back, 0.14)
    }
    log(f, s * ends[0], porch.back, 0.142)
    log(f, s * ends[1], porch.back, 0.168)
  }
  for (let i = 0; i < ring.n; i++) {
    const [x, z] = circle(i)
    log(f, x, z, 0.14)
  }
}

// One bay between two posts: glass in leads over a rail, and under it a white board with flowers.
function bay(f: Form, a: P, b: P) {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]]
  const w = Math.hypot(dx, dz) - 0.2
  f.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, (Math.atan2(dz, dx) * 180) / Math.PI, () => {
    const [rail, top] = [1.8, head - 0.02]
    // Nearly black by day, before a room without lamps (A47139). Small old panes, each a little askew, are dull
    // from afar, so they don't mirror the trees as one sheet would.
    f.use('metal', 0x0c0f14)
    f.quad([-w / 2, rail, -0.01], [w / 2, rail, -0.01], [w / 2, top, -0.01], [-w / 2, top, -0.01])
    f.at(0, 0, -0.0095, 0, () => leads(f, -w / 2, rail + 0.17, w / 2, top))
    // The same leads from within, where the open door shows them.
    f.at(0, 0, -0.0125, 180, () => leads(f, -w / 2, rail + 0.17, w / 2, top))
    f.use('metal', 0x101418)
    f.quad([w / 2, rail, -0.012], [-w / 2, rail, -0.012], [-w / 2, top, -0.012], [w / 2, top, -0.012])
    f.board([1, 0, 0], () => {
      f.use('oak', honey, f.vary(0.08))
      f.box(0, rail, 0.03, w + 0.1, 0.17, 0.2, 0.012)
    })
    f.use('stucco', 0xd9d8cf)
    f.box(0, floor, 0, w + 0.06, rail - floor, 0.05)
    // Within, the plate shows no white through the open door, only the dark.
    f.use('mud', 0x211a14)
    f.box(0, floor, -0.035, w + 0.06, rail - floor, 0.02)
    flowers(f, w, rail)
  })
}
// Small panes, as pebbles lie: three leads meet at every corner.
function leads(f: Form, l: number, b: number, r: number, t: number) {
  const nx = Math.max(3, Math.round((r - l) / 0.043)),
    ny = Math.round((t - b) / 0.082)
  const knots = Array.from({ length: ny + 1 }, (_, j) =>
    Array.from({ length: nx + 1 }, (_, i): XYZ => {
      const [p, q] = [f.random() - 0.5, f.random() - 0.5]
      const inside = j > 0 && j < ny ? 1 : 0
      return [
        l + ((i + (i > 0 && i < nx ? 0.95 * p : 0)) * (r - l)) / nx,
        b + ((j + inside * (0.17 * ((i + j) % 2 ? 1 : -1) + 0.6 * q)) * (t - b)) / ny,
        0.004,
      ]
    }),
  )
  // Its back lies on the glass, so a low ridge is all that shows.
  const lead = (a: XYZ, b: XYZ) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [p, q] = [(-(b[1] - a[1]) / long) * 0.0035, ((b[0] - a[0]) / long) * 0.0035]
    const [A, B]: XYZ[] = [
      [a[0], a[1], a[2] + 0.004],
      [b[0], b[1], b[2] + 0.004],
    ]
    f.quad([a[0] - p, a[1] - q, 0], [b[0] - p, b[1] - q, 0], B, A)
    f.quad(A, B, [b[0] + p, b[1] + q, 0], [a[0] + p, a[1] + q, 0])
  }
  // Old lead, a net on the dark, some pieces pale and most dull, as each lies otherwise to the sky (A47139).
  const dull = () => f.use('metal', 0x7a7f7f, 0.35 + 0.95 * f.random() ** 1.5)
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      dull()
      if (i < nx) lead(knots[j][i], knots[j][i + 1])
      dull()
      if (j < ny && (i + j) % 2) lead(knots[j][i], knots[j + 1][i])
    }
}
// Flowers one over the other, set like inlay in the white: six loose petals round a pale middle, a
// stalk in two pieces and one dark leaf, by turns on either side.
function flowers(f: Form, w: number, rail: number) {
  const z = 0.0262,
    k = Math.min(1, w / 0.24)
  const lens = (x: number, y: number, way: number, long: number, half: number, sharp = 1) => {
    const at = (t: number, o: number): XYZ => {
      const q = o * half * Math.pow(Math.sin(Math.PI * t), sharp)
      return [
        x + long * t * Math.sin(way) + q * Math.cos(way),
        y + long * t * Math.cos(way) - q * Math.sin(way),
        z,
      ]
    }
    for (let i = 0; i < 6; i++)
      f.quad(at(i / 6, -1), at(i / 6, 1), at((i + 1) / 6, 1), at((i + 1) / 6, -1))
  }
  const stick = (x: number, y: number, X: number, Y: number) => {
    const h = 0.0085
    f.quad([x - h, y, z], [x + h, y, z], [X + h, Y, z], [X - h, Y, z])
  }
  const turn = f.random() < 0.5 ? -1 : 1
  for (let i = 0; i < 3; i++) {
    const y = rail - 0.235 - 0.385 * i,
      side = i % 2 ? turn : -turn,
      x = 0.02 * side * k,
      blue = (i + (turn > 0 ? 1 : 0)) % 2
    for (let j = 0; j < 6; j++) {
      const a = ((j + 0.3) * Math.PI) / 3
      f.use('stucco', blue ? [0x868f9c, 0x7a8595][j % 2] : [0xb3b9ba, 0x9aa6ae][j % 2])
      lens(x + 0.033 * k * Math.sin(a), y + 0.033 * k * Math.cos(a), a, 0.066 * k, 0.034 * k, 0.6)
    }
    f.use('stucco', blue ? 0xc9b98a : 0xbd9a62)
    lens(x, y - 0.021, 0, 0.042, 0.017, 0.6)
    if (y - 0.27 < floor) break
    f.use('stucco', 0x544a45)
    stick(x - 0.026 * side, y - 0.175, x - 0.004 * side, y - 0.104)
    stick(x - 0.008 * side, y - 0.275, x - 0.03 * side, y - 0.187)
    f.use('stucco', 0x44463a)
    lens(x + 0.036 * side * k, y - 0.28, 0.34 * side, 0.2, 0.044 * k)
  }
}
function walls(f: Form) {
  for (let i = 0; i + 1 < ring.n; i++) bay(f, circle(i + 1), circle(i))
  const z = porch.back
  bay(f, [-ends[1], z], [-ends[0], z])
  bay(f, [-ends[0], z], [-porch.posts[1], z])
  bay(f, [-porch.posts[1], z], [-porch.posts[0], z])
  bay(f, [porch.posts[0], z], [porch.posts[1], z])
  bay(f, [porch.posts[1], z], [ends[0], z])
  bay(f, [ends[0], z], [ends[1], z])
  bay(f, circle(0), [-ends[1], z])
  bay(f, [ends[1], z], circle(ring.n - 1))
  // Plates on the heads of the posts.
  const plate = (a: P, b: P, over = 0.1) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [dx, dz] = [((b[0] - a[0]) / long) * over, ((b[1] - a[1]) / long) * over]
    f.board([b[0] - a[0], 0, b[1] - a[1]], () => {
      f.use('oak', honey, 0.92 + 0.14 * f.random())
      f.bar([a[0] - dx, head + 0.12, a[1] - dz], [b[0] + dx, head + 0.12, b[1] + dz], 0.26, 0.25)
    })
  }
  for (let i = 0; i + 1 < ring.n; i++) plate(circle(i), circle(i + 1), 0.04)
  plate(circle(0), [-ends[1], z], 0.2)
  plate(circle(ring.n - 1), [ends[1], z], 0.2)
  plate([-ends[1], z], [ends[1], z], 0.3)
  for (const s of [-1, 1]) plate([s * porch.posts[1], z], [s * porch.posts[1], porch.z], 0.12)
}

const arch = { r: 0.97, y: beam - 0.02 }
const round = (
  x: number,
  y: number,
  r: number,
  n: number,
  from = 0,
  to = 2 * Math.PI,
): [number, number][] =>
  Array.from({ length: n }, (_, i) => {
    const a = from + ((to - from) * i) / (to - from > 6 ? n : n - 1)
    return [x + r * Math.cos(a), y + r * Math.sin(a)]
  })
function porchGable(f: Form) {
  const z = porch.z
  // A short beam lies across each pair of posts, its ends rounded below.
  for (const s of [-1, 1]) {
    const [a, b] = [s * 1.32 - 0.57, s * 1.32 + 0.57]
    f.board([1, 0, 0], () => {
      f.use('oak', pale, f.vary(0.06))
      f.slab(
        [
          ...round(a + 0.11, head + 0.11, 0.11, 7, Math.PI, 1.5 * Math.PI),
          ...round(b - 0.11, head + 0.11, 0.11, 7, 1.5 * Math.PI, 2 * Math.PI),
          [b, beam],
          [a, beam],
        ],
        z - 0.19,
        0.38,
        [],
        true,
      )
    })
  }
  const slope = (x: number) => small.ridge - 0.16 - small.fall * Math.abs(x)
  const out = (small.ridge - 0.16 - beam) / small.fall
  const eye = { y: 5.5, r: 0.31 }
  f.use('roughcast', lime)
  f.slab(
    [
      [-out, beam],
      [-arch.r, beam],
      ...round(0, arch.y, arch.r, 33, Math.PI, 0).slice(1, -1),
      [arch.r, beam],
      [out, beam],
      [0, slope(0)],
    ],
    z - 0.16,
    0.22,
    [round(0, eye.y, eye.r, 32)],
    true,
  )
  // Mouldings of the arch and of the round light.
  const hoop = (y: number, r: number, thick: number, o: number, from: number, to: number) =>
    f.tube(
      round(0, y, r, 45, from, to).map(([u, v]): XYZ => [u, v, z + o]),
      thick,
      8,
    )
  f.use('oak', 0x82745a)
  f.slab(
    [
      ...round(0, arch.y, arch.r + 0.035, 40, 0, Math.PI),
      ...round(0, arch.y, arch.r - 0.045, 40, Math.PI, 0),
    ],
    z - 0.2,
    0.3,
    [],
    true,
  )
  hoop(arch.y, arch.r + 0.02, 0.018, 0.105, 0, Math.PI)
  hoop(arch.y, arch.r - 0.02, 0.014, 0.105, 0, Math.PI)
  f.use('oak', 0x807055)
  hoop(eye.y, eye.r, 0.026, 0.055, 0, 2.12 * Math.PI)
  // Its side is boarded too, darker inwards.
  f.use('oak', dark, 1.15)
  f.slab(round(0, eye.y, eye.r + 0.01, 32), z - 0.17, 0.225, [round(0, eye.y, eye.r - 0.02, 32)], true)
  // A cross with a ray in every corner, before the dark.
  f.board([0, 1, 0], () => {
    f.use('oak', pale, 1.08)
    f.box(0, eye.y - eye.r, z, 0.085, 2 * eye.r, 0.06, 0.006)
    f.box(0, eye.y - 0.04, z, 2 * eye.r, 0.08, 0.062, 0.006)
    // Between its arms four petals with a raised rib.
    for (const a of [1, 3, 5, 7]) {
      const [c, s] = [Math.cos((a * Math.PI) / 4), Math.sin((a * Math.PI) / 4)]
      const at = (t: number, o: number, out: number): XYZ => {
        const [u, v] = [0.03 + 0.185 * t, o * 0.05 * Math.sin(Math.PI * Math.pow(t, 0.8))]
        return [c * u - s * v, eye.y + s * u + c * v, z + out]
      }
      for (let i = 0; i < 6; i++) {
        const [t, e] = [i / 6, (i + 1) / 6]
        for (const [o, front] of [
          [1, 0.03],
          [-1, 0.03],
          [1, -0.03],
          [-1, -0.03],
        ]) {
          const four: [XYZ, XYZ, XYZ, XYZ] = [
            at(t, 0, front),
            at(e, 0, front),
            at(e, o, front * 0.4),
            at(t, o, front * 0.4),
          ]
          if (o * front > 0) f.quad(...four)
          else f.quad(four[3], four[2], four[1], four[0])
        }
      }
    }
  })
  // Round stones stand out of the plaster: one row along the arch, and on it three flowers to a side, six
  // stones about a larger pale one. The crown stays bare, and a row runs along the foot outside.
  const pebble = (u: number, v: number, size = 0.025, tone?: number) => {
    if (v > slope(u) - 0.1 || Math.hypot(u, v - eye.y) < eye.r + 0.05) return
    cobble(f, u, v, z + 0.058, size, tone)
  }
  for (let i = 0; i < 38; i++) {
    const a = (Math.PI * (i + 0.5)) / 38,
      r = arch.r + 0.1 + 0.012 * (f.random() - 0.5)
    pebble(r * Math.cos(a), arch.y + r * Math.sin(a), 0.029)
  }
  for (const s of [-1, 1]) {
    for (const [deg, off] of [
      [7, 0.21],
      [37, 0.2],
      [69, 0.22],
    ]) {
      const a = (deg * Math.PI) / 180,
        r = arch.r + off
      const [u, v] = [s * r * Math.cos(a), arch.y + r * Math.sin(a)]
      pebble(u, v, 0.036, 0xb4b3ab)
      for (let j = 0; j < 6; j++) {
        const b = (j * Math.PI) / 3 + 0.5 + 0.15 * (f.random() - 0.5)
        const [p, q] = [u + 0.095 * Math.cos(b), v + 0.095 * Math.sin(b)]
        // Where a flower meets the row, the row's own stones close it.
        if (Math.hypot(p, q - arch.y) > arch.r + 0.15 && q > beam + 0.03) pebble(p, q, 0.028)
      }
    }
    for (let i = 0; i < 5; i++) {
      pebble(s * (arch.r + 0.12 + i * 0.09), beam + 0.05, 0.028)
      if (i > 1) pebble(s * (arch.r + 0.08 + i * 0.09), beam + 0.135, 0.026)
    }
  }
  // It is dark behind the arch and the round light: boards close the little roof before the plaster of the high gable.
  // Nearly black, as on the plate, where little light comes in under the roof.
  f.board([0, 1, 0], () => {
    // Matt, for the sheen of planed oak turned them pale from below.
    f.use('mud', 0x15110c)
    const foot = beam
    const half = (slope(0) - foot) / small.fall
    f.slab(
      [
        [-half, foot],
        [half, foot],
        [0, slope(0)],
      ],
      porch.back + 0.04,
      0.03,
      [],
      true,
    )
  })
  barge(f, small, 0.21)
  // Purlins carry the roof out over the gable: stout timbers, rounded below on the side of the arch. Under
  // the roof the plate shows only rafters.
  for (const s of [-1, 1])
    for (const x of [1.12, 2.0]) {
      const y = small.ridge - 0.28 - small.fall * x
      const [wide, high, r] = [x > 1.5 ? 0.1 : 0.13, 0.25, 0.1]
      // From the inner upper corner down round the inner lower one.
      const edge: P[] = [
        [-wide, y],
        ...round(-wide + r, y - high + r, r, 8, Math.PI, 1.5 * Math.PI),
        [wide, y - high],
        [wide, y - 0.14],
      ]
      const line = edge.map(([u, v]) => [s * (x + u), v])
      if (s < 0) line.reverse()
      f.board([0, 0, 1], () => {
        // The lower ones lie in the shade of the eaves.
        f.use('oak', x > 1.5 ? dark : honey, x > 1.5 ? 1.25 : 0.88)
        f.slab(line, z, small.front - 0.03 - z, [], true)
      })
    }
}
// Two boards on the edge of a roof, one over the other.
function barge(f: Form, r: typeof small, wide: number) {
  const n = Math.hypot(1, r.fall)
  for (const s of [-1, 1])
    f.board([s, -r.fall, 0], () => {
      const line = (d: number, x: number, z: number): XYZ => [s * x, r.ridge - d * n - r.fall * x, z]
      const strip = (d0: number, d1: number, z0: number, z1: number) => {
        const e = r.foot
        const [a, b, c, d] = [line(d0, 0, z1), line(d0, e, z1), line(d1, e, z1), line(d1, 0, z1)]
        const [A, B, C, D] = [line(d0, 0, z0), line(d0, e, z0), line(d1, e, z0), line(d1, 0, z0)]
        const face = (...q: [XYZ, XYZ, XYZ, XYZ]) =>
          s > 0 ? f.quad(q[3], q[2], q[1], q[0]) : f.quad(...q)
        face(a, b, c, d)
        face(D, C, B, A)
        face(A, B, b, a)
        face(d, c, C, D)
        face(b, B, C, c)
      }
      f.use('oak', pale, 0.98)
      strip(0.02, wide, r.front - 0.06, r.front)
      f.use('oak', honey, 1.02)
      strip(-0.01, 0.09, r.front, r.front + 0.035)
    })
}

// One round stone that stands out of plaster whose face is at `o`.
function cobble(f: Form, u: number, v: number, o: number, size: number, tone?: number) {
  const r = size * (0.88 + 0.24 * f.random())
  f.use('stone', tone ?? [0x989790, 0xa4a298, 0x8d8c86][Math.floor(f.random() * 3)])
  const ringOf = (k: number, out: number) =>
    Array.from({ length: 9 }, (_, i): XYZ => {
      const a = (i / 9) * 2 * Math.PI + v * 9
      return [u + r * k * Math.cos(a), v + r * k * Math.sin(a), o + out]
    })
  const [foot, crown] = [ringOf(1, 0), ringOf(0.74, 0.62 * r)]
  foot.forEach((p, i) => {
    const j = (i + 1) % 9
    f.quad(p, foot[j], crown[j], crown[i])
    f.tri(crown[i], crown[j], [u, v, o + 0.8 * r])
  })
}

// Set into the plaster of the high gable: flowers of round stones on stalks and leaves of slate. The
// left half and the middle are traced from the larger scan of A47139, laid flat on the wall.
const slate = 0x5d5e5c
const stalks: P[][] = [
  [
    [-1.08, 6.143],
    [-1.0, 6.16],
    [-0.94, 6.145],
    [-0.87, 6.1],
  ],
  [
    [-0.71, 6.12],
    [-0.64, 6.165],
    [-0.55, 6.215],
  ],
  [
    [-1.262, 5.838],
    [-1.225, 5.755],
  ],
  [
    [-1.2, 5.722],
    [-1.167, 5.68],
    [-1.155, 5.62],
  ],
  [
    [-1.265, 5.305],
    [-1.2, 5.35],
    [-1.155, 5.42],
    [-1.135, 5.5],
  ],
  [
    [-1.735, 5.28],
    [-1.645, 5.243],
  ],
  [
    [-1.705, 4.83],
    [-1.615, 4.862],
  ],
  [
    [-0.6, 6.582],
    [-0.5, 6.563],
  ],
]
const leaves: P[][] = [
  [
    [-0.805, 6.24],
    [-0.88, 6.16],
    [-0.84, 6.09],
    [-0.8, 6.1],
    [-0.765, 6.15],
  ],
  [
    [-0.79, 6.09],
    [-0.78, 6.04],
    [-0.74, 6.01],
    [-0.655, 6.07],
    [-0.7, 6.1],
  ],
  [
    [-0.86, 6.04],
    [-0.9, 5.99],
    [-0.845, 5.88],
    [-0.82, 5.86],
    [-0.8, 5.99],
  ],
  [
    [-1.32, 5.65],
    [-1.3, 5.605],
    [-1.23, 5.6],
    [-1.17, 5.64],
    [-1.21, 5.69],
  ],
  [
    [-1.22, 5.57],
    [-1.2, 5.5],
    [-1.1, 5.545],
    [-1.14, 5.58],
  ],
  [
    [-1.61, 5.42],
    [-1.69, 5.33],
    [-1.605, 5.29],
  ],
  [
    [-0.6, 7.33],
    [-0.71, 7.23],
    [-0.61, 7.2],
    [-0.54, 7.27],
  ],
  [
    [-0.7, 7.2],
    [-0.79, 7.12],
    [-0.73, 7.09],
    [-0.63, 7.15],
  ],
  [
    [-0.52, 7.2],
    [-0.62, 7.14],
    [-0.55, 7.1],
    [-0.49, 7.14],
  ],
]
// Middle, size, and whether it is a dark one.
const stones: [number, number, number, boolean?][] = [
  [-1.0, 5.955, 0.027, true],
  [-0.952, 5.902, 0.021, true],
  [-1.0, 5.875, 0.023, true],
  [-0.94, 5.805, 0.03, true],
  [-1.105, 5.792, 0.026, true],
  [-1.05, 5.812, 0.018, true],
  [-1.1, 5.64, 0.045],
  [-1.035, 5.634, 0.026, true],
  [-1.235, 5.872, 0.02],
  [-1.2, 5.85, 0.018],
  [-1.162, 5.895, 0.02],
  [-1.72, 5.47, 0.022, true],
  [-1.71, 5.385, 0.027, true],
  [-1.65, 5.495, 0.028, true],
  [-1.585, 4.935, 0.036],
  [-1.65, 4.92, 0.018, true],
  [-1.71, 4.965, 0.022],
  [-0.11, 6.84, 0.045],
]
// Sawn and split by hand: the edge slopes back into the plaster.
function piece(f: Form, ring: P[], o: number, tone: number) {
  const [cx, cy] = [0, 1].map((k) => ring.reduce((n, p) => n + p[k], 0) / ring.length)
  f.use('stone', slate, tone)
  const top = ring.map(([u, v]): XYZ => [cx + (u - cx) * 0.9, cy + (v - cy) * 0.9, o + 0.012])
  ring.forEach(([u, v], i) => {
    const j = (i + 1) % ring.length
    f.quad([u, v, o - 0.004], [ring[j][0], ring[j][1], o - 0.004], top[j], top[i])
    f.tri(top[i], top[j], [cx, cy, o + 0.016])
  })
}
function inlay(f: Form, o: number) {
  const pale = 0xb9b6aa
  const stalk = (path: P[]) => {
    for (let i = 1; i < path.length; i++) {
      const [[a, b], [c, d]] = [path[i - 1], path[i]]
      const l = Math.hypot(c - a, d - b) / 0.014
      const [x, y] = [(b - d) / l, (c - a) / l]
      piece(
        f,
        [
          [a - x, b - y],
          [c - x, d - y],
          [c + x, d + y],
          [a + x, b + y],
        ],
        o,
        0.8,
      )
    }
  }
  const turned = (ring: P[], s: number): P[] =>
    s < 0 ? ring : ring.map(([u, v]): P => [-u, v]).reverse()
  for (const s of [-1, 1]) {
    for (const path of stalks) stalk(turned(path, s))
    for (const ring of leaves) piece(f, turned(ring, s), o, 0.9 + 0.25 * f.random())
    for (const [u, v, r, dull] of stones) cobble(f, -s * u, v, o, r, dull ? slate : pale)
    // Two flower heads of small pale stones about the dark ones.
    for (const [u, v, r, n] of [
      [-1.02, 5.92, 0.155, 17],
      [-1.02, 5.92, 0.105, 11],
      [-1.68, 5.45, 0.085, 11],
    ])
      for (let i = 0; i < n; i++) {
        const a = (2 * Math.PI * i) / n
        cobble(f, -s * (u + r * Math.cos(a)), v + r * Math.sin(a), o, 0.0165, 0xa5a398)
      }
  }
  // The flower under the scalloped board, on the middle line.
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * (i + 0.5)) / 3
    cobble(f, 0.066 * Math.cos(a), 7.185 + 0.066 * Math.sin(a), o, 0.036, pale)
  }
  cobble(f, 0, 7.185, o, 0.024, slate)
  stalk([
    [-0.028, 7.085],
    [-0.045, 6.97],
    [-0.015, 6.87],
  ])
  piece(
    f,
    [
      [-0.17, 7.15],
      [-0.19, 7.1],
      [-0.13, 6.99],
      [-0.11, 7.05],
    ],
    o,
    1,
  )
  piece(
    f,
    [
      [0.14, 7.04],
      [0.1, 6.98],
      [0.06, 6.9],
      [0.13, 6.95],
    ],
    o,
    1,
  )
}

// The few stones in sight on the belfry, over its sill.
function tower(f: Form, o: number) {
  cobble(f, 0.12, 8.484, o, 0.036, 0xb9b6aa)
  piece(
    f,
    [
      [-0.032, 8.306],
      [0.079, 8.336],
      [0.13, 8.418],
      [0.008, 8.377],
    ],
    o,
    1,
  )
  piece(
    f,
    [
      [-0.045, 8.367],
      [-0.01, 8.377],
      [0.004, 8.458],
      [-0.03, 8.448],
    ],
    o,
    1.2,
  )
}

// The high gable behind, framed in timber: posts and a beam at its foot, stones set into its plaster.
function greatGable(f: Form) {
  const z = porch.back
  const y = (x: number) => main.ridge - 0.2 - main.fall * Math.abs(x)
  const foot = head + 0.24,
    wide = ends[1] + 0.1
  f.use('stucco', 0xcac4b2)
  f.slab(
    [
      [-wide, foot],
      [wide, foot],
      [wide, y(wide)],
      [0, y(0)],
      [-wide, y(wide)],
    ],
    z - 0.1,
    0.16,
    // Under the roof of the porch it is open: the arch looks up into the dark rafters.
    [
      [
        [-2.07, foot + 0.02],
        [2.07, foot + 0.02],
        [0, small.ridge - 0.01],
      ],
    ],
    true,
  )
  const front = z + 0.05
  for (const s of [-1, 1]) {
    f.board([0, 1, 0], () => {
      f.use('oak', honey, 0.95)
      f.box(s * 1.45, 5.0, front + 0.02, 0.21, y(1.555) - 5.0, 0.1, 0.01)
    })
    f.board([1, 0, 0], () => {
      f.use('oak', honey, 1.02)
      f.box(s * 1.98, 4.95, front + 0.03, 1.24, 0.21, 0.13, 0.01)
    })
  }
  inlay(f, z + 0.06)
  barge(f, main, 0.24)
  corners(f)
  for (const s of [-1, 1])
    f.board([0, 0, 1], () => {
      f.use('oak', dark, 1.1)
      for (const x of [1.5, 2.9])
        f.box(s * x, main.ridge - 0.52 - main.fall * x, main.front - 0.35, 0.2, 0.2, 0.6, 0.012)
    })
}

// Beside the high gable the roof is set back, and a little gable of its own closes it over the
// two posts at the corner.
function corners(f: Form) {
  const [peak, inner, z] = [3.12, 2.62, 1.18]
  const y = (x: number) => main.ridge - 0.05 - main.fall * x
  for (const s of [-1, 1]) {
    const edge = (a: P, b: P, wide: number) => {
      const down = (p: P, d: number, o: number): XYZ => [s * p[0], p[1] - d, z + o]
      f.board([s * (b[0] - a[0]), b[1] - a[1], 0], () => {
        f.use('oak', honey, 1.05)
        const face = (...q: [XYZ, XYZ, XYZ, XYZ]) =>
          s > 0 ? f.quad(...q) : f.quad(q[3], q[2], q[1], q[0])
        const [p, q] = a[0] < b[0] ? [a, b] : [b, a]
        face(down(p, wide, 0.05), down(q, wide, 0.05), down(q, 0, 0.05), down(p, 0, 0.05))
        face(down(p, wide, -0.02), down(q, wide, -0.02), down(q, wide, 0.05), down(p, wide, 0.05))
      })
    }
    edge([peak, y(peak)], [main.eave, y(main.eave)], 0.24)
    edge([inner, y(peak) - 0.6], [peak, y(peak)], 0.24)
    f.use('oak', dark)
    const [a, b, c]: XYZ[] = [
      [s * inner, y(peak) - 0.6, z - 0.03],
      [s * main.eave, y(main.eave), z - 0.03],
      [s * peak, y(peak), z - 0.03],
    ]
    if (s > 0) f.tri(a, b, c)
    else f.tri(b, a, c)
  }
}

const shade = new Color()
// Split shingles in rows. `at` gives the place `along` the row and `out` from the ridge.
function rows(
  f: Form,
  from: number,
  to: number,
  long: (d: number) => number,
  at: (s: number, d: number, up: number) => XYZ,
  fall: number,
) {
  const steep = Math.hypot(1, fall)
  const step = 0.135 / steep
  const n = Math.ceil((to - from) / step)
  for (let k = n; k > 0; k--) {
    const d = from + k * step
    const total = long(d)
    let s = 0
    while (s < total - 1e-4) {
      let e = s + 0.085 + 0.09 * f.random()
      if (total - e < 0.06) e = total
      const tone = shade
        .set(shingles[Math.floor(f.random() * shingles.length)])
        .multiplyScalar(f.vary(0.1))
      const near: XYZ = [tone.r, tone.g, tone.b],
        far: XYZ = [0.42 * tone.r, 0.42 * tone.g, 0.42 * tone.b]
      f.use('wood')
      const low = Math.min(to + 0.03, d + (f.random() - 0.5) * 0.014),
        lift = 0.026 + 0.014 * f.random(),
        top = Math.max(from, d - 1.35 * step)
      const kk = long(top) / total,
        kl = long(low) / total
      const [a, b, c, g] = [
        at(s * kl, low, lift),
        at((e - 0.005) * kl, low, lift),
        at((e - 0.005) * kk, top, 0.004),
        at(s * kk, top, 0.004),
      ]
      // Darker towards the row above, whose edge keeps the light off.
      f.tri(a, b, c, undefined, undefined, [near, near, far])
      f.tri(a, c, g, undefined, undefined, [near, far, far])
      // The sawn edge looks down: on the plate every row ends in a dark line.
      f.use('wood', 0x3b352e)
      f.quad(at(s * kl, low, 0), at((e - 0.005) * kl, low, 0), b, a)
      s = e
    }
  }
}
function roofs(f: Form) {
  // The great roof goes straight back and round behind.
  const lip = 2.75
  const reach = (d: number) => (d > lip ? 1.16 : main.front) - ring.z
  const place = (s: number, d: number, up: number): XYZ => {
    const y = main.ridge - main.fall * d + up * 0.64
    const r = d + up * 0.77
    const l = reach(d)
    const bow = Math.PI * d
    if (s < l) return [-r, y, ring.z + l - s]
    if (s < l + bow) {
      const a = Math.PI + (s - l) / Math.max(d, 1e-3)
      return [r * Math.cos(a), y, ring.z + r * Math.sin(a)]
    }
    return [r, y, ring.z + (s - l - bow)]
  }
  const long = (d: number) => 2 * reach(d) + Math.PI * d
  // Rows run from left front round the back, seen from outside right to left.
  const turned = (s: number, d: number, up: number) => place(long(d) - s, d, up)
  rows(f, 0.03, main.eave, long, turned, main.fall)
  under(f, 0, main.eave, long, turned)
  for (const s of [-1, 1]) {
    const side = (t: number, d: number, up: number): XYZ => {
      const z = s > 0 ? small.front - t : porch.back - 0.1 + t
      return [s * (d + up * 0.81), small.ridge - small.fall * d + up * 0.58, z]
    }
    const wide = () => small.front - porch.back + 0.1
    rows(f, 0.02, small.eave, wide, side, small.fall)
    under(f, 0, small.eave, wide, side)
    // Rafters under the boards, which the open arch shows against the dark.
    f.use('oak', dark)
    for (let t = 0.62; t < wide() - 0.1; t += 0.4)
      f.board([s, -small.fall, 0], () =>
        f.bar(side(t, 0.08, -0.08), side(t, small.eave - 0.05, -0.08), 0.07, 0.09),
      )
  }
  // Ridges closed with doubled shingles.
  for (const { r, back } of [
    { r: small, back: porch.back },
    { r: main, back: ring.z },
  ])
    for (let z = r.front; z > back; z -= 0.15)
      for (const s of [-1, 1]) {
        f.use('wood', shingles[Math.floor(f.random() * shingles.length)], f.vary(0.1))
        const [y, o] = [r.ridge + 0.05, 0.16]
        const q: [XYZ, XYZ, XYZ, XYZ] = [
          [0, y, z],
          [s * o, y - r.fall * o, z],
          [s * o, y - r.fall * o - 0.012, z - 0.17],
          [0, y - 0.012, z - 0.17],
        ]
        if (s > 0) f.quad(...q)
        else f.quad(q[1], q[0], q[3], q[2])
      }
}
// Boards seen from below.
function under(
  f: Form,
  from: number,
  to: number,
  long: (d: number) => number,
  at: (s: number, d: number, up: number) => XYZ,
) {
  const n = 16
  for (let k = 0; k < n; k++) {
    const [d, D] = [from + ((to - from) * k) / n - 0.004, from + ((to - from) * (k + 1)) / n]
    const m = Math.max(1, Math.round(long(D) / 0.5))
    for (let i = 0; i < m; i++) {
      f.use('oak', dark, 0.85 + 0.2 * f.random())
      const p = (s: number, e: number) => at((s / m) * long(e), e, -0.03)
      f.quad(p(i + 1, D), p(i, D), p(i, d), p(i + 1, d))
    }
  }
}

// The belfry stands out over the high gable on a boarded sill.
function belfry(f: Form) {
  const [w, back, front, sill] = [0.41, 0.2, 1.71, 8.0]
  f.board([1, 0, 0], () => {
    for (let i = 0; i < 9; i++) {
      f.use('oak', dark, 0.95 + 0.2 * f.random())
      f.box(
        0,
        sill,
        back + ((front - back) * (i + 0.5)) / 9,
        2 * w - 0.02,
        0.05,
        (front - back) / 9 - 0.008,
      )
    }
    f.use('oak', pale, 0.95)
    f.box(0, sill + 0.05, (back + front) / 2, 2 * w + 0.1, 0.045, front - back + 0.1, 0.005)
    f.use('oak', dark)
    f.box(0, sill + 0.095, (back + front) / 2, 2 * w + 0.04, 0.05, front - back + 0.04)
    f.use('oak', pale)
    f.box(0, sill + 0.145, (back + front) / 2, 2 * w + 0.08, 0.035, front - back + 0.08, 0.005)
  })
  // Boards slope from the front of the sill back to the middle post, which ends in a bracket.
  const steps = 11
  const cove = (t: number, side: number): XYZ => [
    side * (w - 0.02 - 0.16 * t),
    sill - 0.66 * t,
    front - 0.03 - (front - porch.back - 0.12) * t,
  ]
  for (let i = 0; i < steps; i++) {
    const tone = 0.7 + 0.2 * f.random()
    f.use('oak', honey, tone)
    // A dark joint after every board.
    const [t, e] = [i / steps, (i + 0.95) / steps]
    f.quad(cove(e, -1), cove(e, 1), cove(t, 1), cove(t, -1))
    f.use('oak', dark, 0.3)
    f.quad(cove(t + 1 / steps, -1), cove(t + 1 / steps, 1), cove(e, 1), cove(e, -1))
    f.use('oak', honey, tone)
    for (const k of [-1, 1]) {
      const [a, b] = [cove(t, k), cove((i + 1) / steps, k)]
      const q: [XYZ, XYZ, XYZ, XYZ] = [a, b, [b[0], sill, b[2]], [a[0], sill, a[2]]]
      if (k < 0) f.quad(q[1], q[0], q[3], q[2])
      else f.quad(...q)
    }
  }
  // The last board has a foot cut in three arches.
  f.use('oak', honey, 1.02)
  f.slab(
    [
      [-0.215, 7.5],
      ...[-1, 0, 1].flatMap((k) =>
        Array.from({ length: 7 }, (_, i): [number, number] => {
          const a = (Math.PI * i) / 6
          return [0.143 * k - 0.066 * Math.cos(a), 7.26 + 0.045 * Math.sin(a)]
        }),
      ),
      [0.215, 7.5],
    ],
    porch.back + 0.04,
    0.1,
    [],
    true,
  )
  const top = 9.35
  f.use('stucco', 0xd5d0c0)
  f.box(0, sill + 0.18, (back + front) / 2, 2 * w - 0.02, top - sill - 0.18, front - back - 0.08)
  // Broad boards cover its corners, a ledge crosses the front between them, and slate is set in here too.
  const face = front - 0.04
  f.board([0, 1, 0], () => {
    f.use('oak', pale, 1.15)
    for (const s of [-1, 1])
      for (const o of [face - 0.055, back + 0.095])
        f.box(s * 0.345, sill + 0.18, o, 0.14, top - sill - 0.18, 0.15, 0.006)
  })
  f.use('oak', honey)
  f.box(0, 8.7, face + 0.02, 0.54, 0.03, 0.09, 0.005)
  tower(f, face)
  f.slab(
    [
      [-w + 0.01, top],
      [w - 0.01, top],
      [0, top + 0.72],
    ],
    back + 0.04,
    front - back - 0.08,
    [],
    true,
  )
  const roof = { ridge: top + 0.86, fall: 1.39, front: front + 0.12, eave: w + 0.2, foot: w + 0.22 }
  for (const s of [-1, 1]) {
    const wide = () => roof.front - back
    const side = (t: number, d: number, up: number): XYZ => [
      s * (d + up * 0.81),
      roof.ridge - roof.fall * d + up * 0.58,
      s > 0 ? roof.front - t : back + t,
    ]
    rows(f, 0.02, roof.eave, wide, side, roof.fall)
    under(f, 0, roof.eave, wide, side)
  }
  barge(f, roof, 0.16)
}

// Two leaves of open woodwork that turn outward. Measured on the museum's large scan of A47139: the
// right one stands 19 degrees from the front, its bars and the gaps between them are a hand wide,
// and boards close the first and third gap behind its rings.
function doors(f: Form) {
  const [w, h] = [1, head - floor - 0.12]
  const bar = 0.1,
    gap = (w - 5 * bar) / 4
  const middle = (i: number) => bar + gap / 2 + i * (bar + gap)
  // Heights of the rings: the same above and below, in between by turns.
  const near = [0.2, h - 0.215]
  const high = [
    [0.58, 1.02, 1.45, 1.88, 2.31],
    [0.8, 1.23, 1.66, 2.1],
  ]
  // The upright that carries the right leaf is hidden behind it on the plate: inferred.
  f.board([0, 1, 0], () => {
    f.use('oak', honey, 0.8)
    f.box(0.93, floor, porch.back - 0.04, 0.06, h + 0.1, 0.12, 0.006)
  })
  for (const s of [-1, 1])
    f.at(s > 0 ? 0.79 : -0.86, floor + 0.02, s > 0 ? 1.075 : 1, s > 0 ? 18.6 : 129, () => {
      f.board([0, 1, 0], () => {
        f.use('oak', pale, 1.08)
        for (const x of [bar / 2, w - bar / 2]) f.box(x, 0, 0, bar, h, 0.055, 0.006)
      })
      const rails = [0, 0.327, h - 0.485, h - 0.09]
      f.board([1, 0, 0], () => {
        f.use('oak', pale, 1.1)
        for (const y of rails) f.box(w / 2, y, 0, w - 2 * bar, 0.085, 0.05, 0.006)
      })
      f.board([0, 1, 0], () => {
        for (const i of [0, 2]) {
          f.use('oak', 0x5f4f37, f.vary(0.08))
          f.box(middle(i), 0.05, -0.013, gap + 0.02, rails[2] - 0.02, 0.012, 0.002)
        }
        for (let i = 0; i < 3; i++) {
          const x = middle(i) + (gap + bar) / 2
          f.use('oak', pale, f.vary(0.06) * 1.06)
          // Both edges are hollowed where a ring rests between two bars. In short pieces, for in one
          // long face the stains of the wood run from corner to corner.
          const rests = [0, 1]
            .flatMap((e) => high[(i + e) % 2].map((y) => ({ y, e: e ? 1 : -1 })))
            .sort((a, b) => a.y - b.y)
          rests.forEach(({ y, e }, k) => {
            const from = k ? (rests[k - 1].y + y) / 2 : rails[1] + 0.08,
              to = k + 1 < rests.length ? (rests[k + 1].y + y) / 2 : rails[2] + 0.005
            const worn = [-0.034, -0.017, 0.017, 0.034].map((d, n) => [
              x + e * (bar / 2 - (n % 3 ? 0.007 : 0)),
              y + d,
            ])
            const line = [[x + (e * bar) / 2, from], ...worn, [x + (e * bar) / 2, to]]
            line.push([x - (e * bar) / 2, to], [x - (e * bar) / 2, from])
            f.slab(e > 0 ? line : line.reverse(), -0.02, 0.04, [], true)
          })
          // Spindles sawn out of boards above and below, in line with the bars.
          for (const [y, Y] of [
            [0.085, rails[1]],
            [rails[2] + 0.085, rails[3]],
          ]) {
            const edge = (e: number) =>
              Array.from({ length: 13 }, (_, k): number[] => {
                const t = e > 0 ? k / 12 : 1 - k / 12
                return [x + e * (0.012 + 0.036 * Math.sin(Math.PI * t)), y + (Y - y) * t]
              })
            f.slab([...edge(1), ...edge(-1)], -0.014, 0.028, [], true)
          }
        }
      })
      // Turned rings held between the bars, as pale as they are.
      f.use('oak', honey, 1.02)
      for (let i = 0; i < 4; i++)
        for (const y of [...near, ...high[i % 2]])
          f.at(middle(i), y, 0.004, 0, () =>
            f.slab(
              round(0, 0, gap / 2 + 0.004, 24),
              -0.009,
              0.018,
              [round(0, 0, gap / 2 - 0.012, 20)],
              true,
            ),
          )
    })
}

const potted = [
  [-1.08, 1.61],
  [1.44, 1.67],
] as const
function pots(f: Form) {
  for (const [x, z] of potted) {
    f.use('stucco', 0x877a69)
    f.lathe(
      x,
      z,
      [
        [floor, 0.075],
        [floor + 0.12, 0.105],
        [floor + 0.12, 0.125],
        [floor + 0.165, 0.13],
        [floor + 0.165, 0.11],
        [floor + 0.14, 0.105],
        [floor + 0.14, 0],
      ],
      16,
    )
    // A young plant of a few thin stems, its leaves only at their ends.
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + f.random(),
        out = 0.05 + 0.13 * f.random(),
        high = 0.24 + 0.2 * f.random()
      const at = (t: number): XYZ => [
        x + Math.sin(a) * out * t * t,
        floor + 0.14 + high * t,
        z + Math.cos(a) * out * t * t,
      ]
      f.use('wood', 0x4d4334)
      f.tube([at(0), at(0.5), at(1)], 0.004, 5)
      for (let j = 0; j < 17; j++) {
        const b = 6.28 * f.random()
        blade(
          f,
          at(0.45 + 0.55 * f.random()),
          new Vector3(Math.sin(b), 0.5, Math.cos(b)),
          0.048,
          [0x33452a, 0x44583a, 0x576b45],
        )
      }
    }
  }
}
// Box behind the tree, small-leaved and close. The laurels beside it are in oratoirePlants().
function shrubs(f: Form) {
  shrub(f, {
    x: -2.2,
    z: 2.2,
    rx: 0.24,
    rz: 0.24,
    h: 0.75,
    square: 2.4,
    crown: 0.5,
    leaf: 0.034,
    density: 1500,
    colours: [0x26341f, 0x2f3f27, 0x384a2e],
  })
}
// Low wire netting before the beds on both sides. At the left it passes behind the chestnut.
const left: P[] = [
  [-4.5, 0.2],
  [-4.5, 1.6],
  [-4.0, 2.3],
  [-3.2, 2.45],
  [-2.25, 2.75],
]
// Dark earth under the bush at the left, from the plinth to the netting: the plate has it nearly
// black there.
function bed(f: Form) {
  const across = 6,
    along = 20,
    [from, to] = [Math.PI, Math.atan2(2.4, -2.0)]
  const rows = Array.from({ length: along + 1 }, (_, i) => {
    const t = i / along,
      k = Math.min(left.length - 2, Math.floor(t * (left.length - 1))),
      part = t * (left.length - 1) - k,
      a = from + (to - from) * t,
      // It thins out short of the netting, now more, now less, and draws no line.
      short = i % along ? 0.88 + 0.09 * f.random() : 0.9
    const [p, q] = [left[k], left[k + 1]]
    const rim = [p[0] + (q[0] - p[0]) * part, p[1] + (q[1] - p[1]) * part],
      wall = [Math.cos(a) * 3.05, ring.z + Math.sin(a) * 3.05]
    return Array.from({ length: across + 1 }, (_, j): XYZ => {
      const s = j / across
      return [
        wall[0] + (rim[0] - wall[0]) * s * short,
        j === across ? -0.01 : 0.14 - 0.08 * s + 0.03 * (f.random() - 0.5),
        wall[1] + (rim[1] - wall[1]) * s * short,
      ]
    })
  })
  for (let i = 0; i < along; i++)
    for (let j = 0; j < across; j++) {
      f.use('stucco', 0x443a2e, f.vary(0.14))
      f.quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j])
    }
}
function fence(f: Form) {
  const right: P[] = [
    [2.2, 3.05],
    [3.3, 3.3],
    [4.7, 3.1],
  ]
  f.use('metal', 0x7d7f77)
  for (const line of [left, right]) netting(f, line)
}
function netting(f: Form, line: P[]) {
  line.slice(1).forEach((b, i) => {
    const a = line[i],
      long = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.round(long / 0.085)
    const at = (t: number, y: number): XYZ => [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t]
    f.bar(at(0, 0), at(0, 0.42), 0.014)
    f.bar(at(0, 0.38), at(1, 0.38), 0.005)
    f.bar(at(0, 0.03), at(1, 0.03), 0.004)
    for (let k = -4; k < n; k++)
      for (const s of [0, 1]) {
        const [p, q] = [k / n, (k + 4) / n]
        const [c, d] = [Math.max(0, p), Math.min(1, q)]
        const y = (t: number) => 0.03 + 0.35 * (s ? 1 - (t - p) / (q - p) : (t - p) / (q - p))
        f.bar(at(c, y(c)), at(d, y(d)), 0.0026)
      }
  })
}

// The thicket at the right of the porch, and loose shrubs round the back, where no source looks.
export function oratoirePlants() {
  // Upright and close, small dark leaves only: broad shrubs hung out over the steps.
  grow(
    'screen',
    [
      [4.2, 1.35, 2.5],
      [3.95, 0.45, 2.6],
      [4.75, 0.6, 2.7],
      [4.9, 1.9, 2.2],
      [4.2, -0.5, 2.5],
      [3.75, 1.75, 1.9],
      [4.55, 2.35, 1.8],
      [5.4, 1.3, 2.4],
    ].map(([x, z, h], i) => ({
      x,
      y: 0,
      z,
      size: 0.95 + 0.1 * Math.sin(3 * i),
      height: h / 2.4,
      turn: 1.7 * i,
    })),
  )
  // Broad-leaved bushes whose leaves the plate shows one by one. At the left one close low mound, which
  // hangs over the netting with the dark beneath it. At the right of the porch a looser and darker one,
  // as high as a man, before the thicket.
  const mound = [
    [-3.75, 1.75, 0.27, 1.25],
    [-3.0, 1.95, 0.2, 1.1],
    [-3.4, 1.95, 0.26, 1.05],
    [-4.1, 1.05, 0.27, 1.3],
    [-3.3, 1.35, 0.36, 1.25],
    [-3.95, 0.4, 0.3, 1.3],
    [-2.75, 1.45, 0.2, 1.05],
    [-3.6, 0.7, 0.38, 1.25],
  ]
  const tall = [
    [2.95, 2.25, 0.05, 1.05],
    [3.1, 1.9, 0.5, 1.15],
    [3.5, 2.5, 0.1, 1.15],
    [3.55, 2.1, 0.65, 1.2],
    [4.05, 2.6, 0.15, 1.1],
    [4.1, 2.2, 0.55, 1.15],
    [3.3, 1.75, 0.95, 1.0],
    [3.75, 1.9, 1.15, 1.05],
  ]
  grow(
    'overhangingLaurel',
    [...mound, ...tall].map(([x, z, y, size], i) => ({
      x,
      y,
      z,
      size,
      height: size * 0.85,
      turn: 1.9 * i,
      shade: i < mound.length ? 0 : 0.7,
    })),
  )
  const roll = dice(80, 3)
  for (let i = 1; i < 9; i++) {
    const a = Math.PI + (i * Math.PI) / 9,
      r = ring.r + 1 + 0.25 * roll()
    bush(Math.cos(a) * r, ring.z + Math.sin(a) * r, 0.55 + 0.2 * roll(), 0.7 + 0.4 * roll())
  }
}
