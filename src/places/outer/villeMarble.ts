import { worn } from '../../renderer/worn.ts'
import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import { grow, type Seedling } from '../../plants/bedding.ts'
import { Form, letters, type XYZ } from '../cours/form.ts'
import { cageField, cageSquare, dug, earth, heap } from '../../plants/flowerBeds.ts'
import { cone, dice, grassPlot, hedge } from '../../plants/gardens.ts'
import { group, groundForm } from '../../kit/kit.ts'
import { brick, kerb, parterre, pot, slope, strip, villeRise } from './villePlan.ts'

// The garden at the east end of the Ville de Paris: five gilt bird cages over sunk beds with
// daisies, a wall of pale brick, and the portico where the quarries of Saint-Pons showed their
// marble. A45409S and A45410S show the west end of the portico, two cages, the wall and the beds.
// Plan VI gives the rest: piers, six columns, the back wall and the steps. The other end repeats
// the first, and the hall is plain because no picture shows it.
const white = 0xdbd5c8
const gold = 0x8f8260
const clay = [0xe0d4b8, 0xd8caac, 0xe7dcc4, 0xd3c5a6]
const dusk = [0x8b94a6, 0x969ead, 0x8089a0]
// The lawns of this garden are a deep olive green, a quarter as bright as the path
// beside them (A45409S), as if watered. Elsewhere the summer has dried them.
const watered = 0xa6ad92

export function villeMarble() {
  const f = new Form(36)
  for (const [a, b] of brick.runs) f.at(a, 0, brick.z, 0, () => fence(f, b - a))
  bed(f)
  for (const x of parterre.cages) f.at(x, 0, parterre.z, 0, () => cage(f))
  edges(f)
  f.at(pot.x, 0, pot.z, 0, () => tub(f))
  return f
}

type P = number[]
const rect = (l: number, r: number, b: number, t: number): P[] => [
  [l, b],
  [r, b],
  [r, t],
  [l, t],
]
// Pale bricks in even courses, with an upright strip of blue-grey bricks set back every two feet, a
// row of small blocks and a coping of bricks on edge.
function fence(f: Form, long: number) {
  const [course, one] = [0.058, 0.214]
  const n = Math.round((brick.high - 0.25) / course)
  f.use('stucco', 0xbfb59d)
  f.box(long / 2, 0, -0.03, long, brick.high - 0.2, 0.2)
  const bays = Math.round(long / 0.64)
  const bay = long / bays
  for (let b = 0; b < bays; b++)
    for (let j = 0; j < n; j++) {
      const wide = bay - 0.14
      const stones = j % 2 ? [one, one, wide - 2 * one] : [wide - 2 * one, one, one]
      let x = b * bay + 0.07
      for (const w of stones) {
        f.use('stucco', clay[Math.floor(f.random() * 4)], f.vary(0.07))
        for (const [z, s] of [
          [0.085, 1],
          [-0.145, 1],
        ])
          f.box(x + w / 2, j * course, z, w - 0.008, course - 0.009, 0.05 * s)
        x += w
      }
      f.use('stucco', dusk[Math.floor(f.random() * 3)], f.vary(0.07))
      f.box(b * bay, j * course, 0.06, 0.132, course - 0.009, 0.05)
    }
  const y = n * course
  f.use('stucco', clay[1])
  f.box(long / 2, y + 0.06, -0.03, long, 0.05, 0.33, 0.004)
  for (let x = 0.05; x < long; x += 0.105) {
    f.use('stucco', clay[Math.floor(f.random() * 4)], f.vary(0.08))
    f.box(x, y, 0.1, 0.06, 0.06, 0.07, 0.003)
  }
  for (let x = 0.033; x < long; x += 0.066) {
    f.use('stucco', clay[Math.floor(f.random() * 4)], f.vary(0.1))
    f.box(x, y + 0.11, -0.03, 0.058, 0.13, 0.36, 0.004)
  }
}

// Mortar takes up earth at its foot, which made the whole of a low kerb brown. The plate shows it pale.
const kerbStone = worn ? 'limewash' : 'stucco'
// Low kerbs of pale brick, a path of white flags and a row of small plants round five square beds.
const inner = { left: 44.2, right: 62.75, back: -7.75, front: -3.7 }
const square = 1.22
function wall(
  f: Form,
  a: readonly [number, number],
  b: readonly [number, number],
  high: number,
  wide: number,
  tones: number[],
) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  f.at(a[0], 0, a[1], (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, () => {
    const n = Math.round(long / 0.22)
    for (let i = 0; i < n; i++) {
      f.use(kerbStone, tones[Math.floor(f.random() * tones.length)], f.vary(0.08))
      f.box(((i + 0.5) * long) / n, 0, 0, long / n - 0.005, high + 0.004 * f.random(), wide, 0.006)
    }
  })
}
const loop = (l: number, r: number, b: number, t: number) =>
  [
    [
      [l, b],
      [r, b],
    ],
    [
      [r, b],
      [r, t],
    ],
    [
      [r, t],
      [l, t],
    ],
    [
      [l, t],
      [l, b],
    ],
  ] as [P, P][]
function bed(f: Form) {
  const { left, right, back, front, z, cages } = parterre
  const pale = [0xdcd3bf, 0xd3c9b2, 0xe4dccb]
  for (const [a, b] of loop(left, right, back, front).slice(0, 3))
    wall(f, a as [number, number], b as [number, number], 0.07, 0.06, pale)
  // Towards the pavilion the outer kerb is set with white and dark tiles by turns (plate LXXX).
  const tiles = 2 * Math.round((front - back) / 0.226) + 1
  for (let i = 0; i < tiles; i++) {
    f.use('glaze', i % 2 ? 0xd9d4c6 : 0x3a383a, f.vary(0.06))
    f.box(
      left,
      0,
      back + ((i + 0.5) * (front - back)) / tiles,
      0.07,
      0.125,
      (front - back) / tiles - 0.003,
      0.002,
    )
  }
  f.use('stucco', pale[2])
  for (let i = 0; i < 26; i++)
    f.box(
      left + 0.005,
      0.125,
      back + ((i + 0.5) * (front - back)) / 26,
      0.1,
      0.022 + 0.003 * f.random(),
      (front - back) / 26 - 0.004,
      0.005,
    )
  for (const [a, b] of loop(inner.left, inner.right, inner.back, inner.front))
    wall(f, a as [number, number], b as [number, number], 0.185, 0.12, pale)
  for (const [k, x] of cages.entries()) {
    for (const [a, b] of loop(x - square, x + square, z - square, z + square))
      wall(f, a as [number, number], b as [number, number], 0.165, 0.1, pale)
    // Short kerbs join the squares to each other and to the rim.
    for (const e of [-1, 1])
      wall(f, [x, z + e * square], [x, e < 0 ? inner.back : inner.front], 0.165, 0.1, pale)
    wall(f, [x + square, z], [k < 4 ? cages[k + 1] - square : inner.right, z], 0.165, 0.1, pale)
    if (!k) wall(f, [inner.left, z], [x - square, z], 0.165, 0.1, pale)
  }
  f.use('mud', 0x4a3d2f)
  f.box(
    (inner.left + inner.right) / 2,
    0,
    (inner.back + inner.front) / 2,
    inner.right - inner.left,
    0.05,
    inner.front - inner.back,
  )
  f.box((left + right) / 2, 0, (back + front) / 2, right - left, 0.015, front - back)
  // White flags between the two kerbs.
  const flag = (x: number, zz: number, w: number, d: number) => {
    f.use('stone', [0xcdc8bb, 0xc3bdaf, 0xd5d0c4][Math.floor(f.random() * 3)], f.vary(0.06))
    f.box(x, 0.02, zz, w - 0.01, 0.035, d, 0.006)
  }
  const step = 0.42
  for (let x = inner.left - 0.3; x < inner.right + 0.3; x += step)
    for (const zz of [inner.back - 0.17, inner.front + 0.17]) flag(x + step / 2, zz, step, 0.24)
  for (let zz = inner.back; zz < inner.front - 0.1; zz += step)
    for (const x of [inner.left - 0.17, inner.right + 0.17])
      f.at(x, 0, zz + step / 2, 90, () => flag(0, 0, step, 0.24))
}

// Height of the cap at `r`, 0 in the middle and 1 at the rim: a full round that flares at its foot.
const swell = (r: number) => 0.285 * (1 - Math.min(1, r) ** 2.5) ** 1.7
// Square cage on four short legs: gilt bars, fine wire, a moulded rim with discs at the corners and
// four ribs that swing up to an egg.
function cage(f: Form) {
  // Size from A45409S and plate LXXX together, whose cameras were solved on the same cages.
  const h = 0.62
  const [low, rim] = [0.61, 1.73]
  f.use('metal', 0x4c4233)
  for (const x of [-0.27, 0.27])
    for (const z of [-0.27, 0.27]) f.box(x, 0, z, 0.07, low - 0.03, 0.07, 0.006)
  f.box(0, low - 0.05, 0, 0.8, 0.05, 0.8)
  f.use('metal', gold)
  f.box(0, low, 0, 2 * h - 0.03, 0.025, 2 * h - 0.03)
  for (let k = 0; k < 4; k++)
    f.at(0, 0, 0, 90 * k, () => {
      f.use('metal', gold)
      f.box(0, low, h - 0.035, 2 * h, 0.075, 0.07, 0.008)
      f.box(h - 0.035, low + 0.07, h - 0.035, 0.07, rim - low - 0.1, 0.07, 0.008)
      f.box(0, rim - 0.055, h - 0.03, 2 * h, 0.06, 0.08, 0.008)
      f.box(0, rim, h - 0.0, 2 * h + 0.06, 0.035, 0.09, 0.008)
      f.box(0, rim + 0.035, h - 0.035, 2 * h - 0.02, 0.03, 0.06, 0.008)
      mesh(f, h - 0.07, low + 0.07, rim - 0.05, h - 0.035)
      // Rib over the corner and the disc at its foot.
      f.at(0, 0, 0, 45, () => {
        const q = h * Math.SQRT2
        const line: P[] = Array.from({ length: 21 }, (_, i) => {
          const r = 1 - i / 20
          return [(q - 0.04) * r, rim + 0.06 + swell(r)]
        })
        for (let i = 0; i < 20; i++) {
          const [[x, y], [X, Y]] = [line[i], line[i + 1]]
          const c: P[] = [
            [-0.026, 0],
            [0.026, 0],
            [0.026, 0.03],
            [-0.026, 0.03],
          ]
          for (let j = 0; j < 4; j++) {
            const [[a, b], [A, B]] = [c[j], c[(j + 1) % 4]]
            f.quad([a, y + b, x], [A, y + B, x], [A, Y + B, X], [a, Y + b, X])
          }
        }
      })
      f.at(h * 1.0, rim + 0.1, h * 1.0, 45, () => {
        f.tube(
          [
            [-0.018, 0, 0],
            [-0.016, 0, 0],
            [0.016, 0, 0],
            [0.018, 0, 0],
          ],
          (t) => (t < 0.01 || t > 0.99 ? 0.045 : 0.06),
          20,
        )
      })
      dome(f, h, rim)
    })
  f.use('metal', gold, 1.08)
  f.lathe(
    0,
    0,
    [
      [rim + 0.34, 0.045],
      [rim + 0.38, 0.04],
      [rim + 0.395, 0.022],
      [rim + 0.415, 0.04],
      [rim + 0.45, 0.052],
      [rim + 0.49, 0.05],
      [rim + 0.53, 0.034],
      [rim + 0.552, 0],
    ],
    20,
  )
}
// Woven wire: slanting threads both ways, thin flat strips so that they stay light to draw.
function mesh(f: Form, half: number, low: number, high: number, z: number) {
  f.use('metal', 0x7f7558)
  const [w, step] = [0.0016, 0.036]
  const tall = high - low
  for (const e of [-1, 1])
    for (let s = -tall; s < 2 * half; s += step) {
      const [a, b] = [Math.max(0, s), Math.min(2 * half, s + tall)]
      if (b - a < 0.01) continue
      const p = (x: number, o: number): XYZ => [e * (x - half) + o, low + (x - s), z]
      const [q, r, t, v] = [p(a, -w), p(a, w), p(b, w), p(b, -w)]
      f.quad(q, r, t, v)
      f.quad(v, t, r, q)
    }
}
// Wire over one quarter of the roof.
function dome(f: Form, h: number, rim: number) {
  f.use('metal', 0x7f7558)
  const rise = (t: number) => rim + 0.075 + swell(1 - t)
  const at = (u: number, t: number): XYZ => [u * h * (1 - t), rise(t), (h - 0.03) * (1 - t)]
  const strip_ = (a: XYZ, b: XYZ, o: XYZ) => {
    const m = (p: XYZ, s: number): XYZ => [p[0] + s * o[0], p[1] + s * o[1], p[2] + s * o[2]]
    f.quad(m(a, -1), m(b, -1), m(b, 1), m(a, 1))
    f.quad(m(a, 1), m(b, 1), m(b, -1), m(a, -1))
  }
  for (let i = 1; i < 16; i++) strip_(at(-1, i / 16), at(1, i / 16), [0, 0.0012, 0.0012])
  for (let j = -14; j <= 14; j++) {
    const x = (j / 14) * h * 0.96
    // Upright threads end where they meet the rib.
    const end = 1 - Math.abs(x) / h
    const n = Math.max(1, Math.ceil(end * 9))
    for (let k = 0; k < n; k++) {
      const p = (t: number): XYZ => [x, rise(t), (h - 0.03) * (1 - t)]
      strip_(p((end * k) / n), p((end * (k + 1)) / n), [0.0014, 0, 0])
    }
  }
}

// Bricks on edge along the lawn, a sill of flags before the doors.
function edges(f: Form) {
  for (const [a, b] of kerb.runs)
    for (let z = a + 0.035; z < b; z += 0.07) {
      f.use(
        kerbStone,
        (worn ? [0xcabfa6, 0xbdb096, 0xd2c8b1] : [0xb7a37d, 0xa8946f, 0xc3b28e])[
          Math.floor(f.random() * 3)
        ],
        f.vary(0.12),
      )
      f.box(kerb.x, 0, z, 0.11, slope.kerb + 0.18 + 0.006 * f.random(), 0.062, 0.006)
    }
}
// Deep bowl of brown clay on a block of pale brick, whose top course lies on edge.
function tub(f: Form) {
  const { foot, rim } = pot
  const course = 0.062
  const rows = Math.round((foot - 0.13) / course)
  for (let k = 0; k < 4; k++)
    f.at(0, 0, 0, 90 * k, () => {
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < 4; i++) {
          f.use('stucco', clay[Math.floor(f.random() * 4)], f.vary(0.08))
          f.box(-0.33 + 0.215 * i + (j % 2 ? 0 : 0.02), j * course, 0.38, 0.207, 0.056, 0.1, 0.004)
        }
      for (let i = 0; i < 12; i++) {
        f.use('stucco', clay[Math.floor(f.random() * 4)], f.vary(0.1))
        f.box(-0.363 + 0.066 * i, rows * course, 0.335, 0.059, 0.125, 0.19, 0.004)
      }
    })
  f.use('stucco', clay[2])
  f.box(0, 0, 0, 0.8, rows * course + 0.115, 0.8)
  f.use('stucco', 0x84705c)
  const high = rim - foot
  f.lathe(
    0,
    0,
    [
      [0, 0],
      [0, 0.21],
      [0.06, 0.25],
      [0.3, 0.35],
      [0.6, 0.402],
      [0.86, 0.415],
      [0.9, 0.43],
      [0.98, 0.432],
      [1, 0.42],
      [0.98, 0.385],
      [0.9, 0.37],
    ].map(([t, r]) => [foot + t * high, r]),
    40,
  )
  f.use('mud', 0x3b3027)
  f.lathe(
    0,
    0,
    [
      [rim - 0.07, 0.38],
      [rim - 0.04, 0],
    ],
    24,
  )
}

// The raised ground as a sheet, finer where it bends.
function court() {
  const { west, foot, north, south } = slope
  const us: number[] = []
  for (let u = west; u < kerb.x - 1.4; u += 0.5) us.push(u)
  for (let u = kerb.x - 1.3; u < kerb.x - 0.06; u += 0.2) us.push(u)
  us.push(kerb.x - 0.05, kerb.x)
  for (let u = kerb.x + 0.2; u < foot; u += 0.2) us.push(u)
  us.push(foot)
  const vs: number[] = []
  for (let v = north; v < -0.31; v += 0.6) vs.push(v)
  for (const v of slope.gap) vs.push(v - 0.01, v + 0.01)
  vs.push(-0.31, -0.29)
  vs.sort((a, b) => a - b)
  for (let v = 0; v < south + 2.6; v += 0.26) vs.push(v)
  vs.push(south + 2.6)
  const g = new BufferGeometry()
  // Its rim dips under the ground beside it.
  const last = (i: number, n: number) => i === 0 || i === n - 1
  g.setAttribute(
    'position',
    new Float32BufferAttribute(
      vs.flatMap((v, j) =>
        us.flatMap((u, i) => [
          u,
          villeRise(u, v) + (last(i, us.length) || last(j, vs.length) ? -0.01 : 0.004),
          v,
        ]),
      ),
      3,
    ),
  )
  const index: number[] = []
  for (let j = 1; j < vs.length; j++)
    for (let i = 1; i < us.length; i++) {
      const [a, b, c, d] = [
        (j - 1) * us.length + i - 1,
        (j - 1) * us.length + i,
        j * us.length + i - 1,
        j * us.length + i,
      ]
      index.push(a, c, b, b, c, d)
    }
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// Planting of the garden: beds closed with leaves round the cages, a border in red and
// silver, a strip of lawn and a hedge. Colours as the two plates have them.
export function villeMarbleGarden() {
  const { cages, z, left, right, back, front } = parterre
  for (const x of cages) cageSquare(x, z, square - 0.15)
  // A field runs from the kerb at the middle of one cage to that of the next, with the gap between
  // their squares. The two kinds in the pictures take turns, and the far side mirrors the near one.
  for (let k = -1; k < cages.length; k++) {
    const [from, to] = [cages[k] ?? inner.left, cages[k + 1] ?? inner.right]
    const gap = [
      k < 0 ? inner.left + 0.1 : from + square + 0.13,
      k + 1 < cages.length ? to - square - 0.13 : inner.right - 0.1,
    ] as const
    for (const s of [-1, 1]) {
      const rows = (a: number, b: number) =>
        (s < 0 ? [z - b, z - a] : [z + a, z + b]) as [number, number]
      cageField(k < 0 || k === cages.length - 1 ? 'end' : k % 2 ? 'gold' : 'russet', from, to, [
        [from + (k < 0 ? 0.16 : 0.13), to - 0.13, ...rows(square + 0.17, inner.front - z - 0.17), false],
        [...gap, ...rows(0.12, square + 0.02), true],
      ])
    }
  }
  // Small plants between the outer kerb and the flags.
  const row = dice(6, 9)
  const small: Record<'begonia' | 'sprig', Seedling[]> = { begonia: [], sprig: [] }
  const line = (x0: number, z0: number, x1: number, z1: number) => {
    const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.16)
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5 + 0.35 * (row() - 0.5)) / n
      small[row() < 0.45 ? 'begonia' : 'sprig'].push({
        x: x0 + t * (x1 - x0) + 0.07 * (row() - 0.5),
        y: 0.03,
        z: z0 + t * (z1 - z0) + 0.07 * (row() - 0.5),
        size: 0.5 + 0.18 * row(),
        height: 0.27 + 0.12 * row(),
        shade: 0.3 * row(),
        turn: 6.3 * row(),
        colour: [0xc98f8c, 0xd8aaa2, 0xb97c78][Math.floor(3 * row())],
      })
    }
  }
  for (const zz of [back + 0.15, front - 0.15]) line(left + 0.1, zz, right - 0.1, zz)
  for (const x of [left + 0.15, right - 0.15]) line(x, back + 0.25, x, front - 0.25)
  grow('begonia', small.begonia)
  grow('sprig', small.sprig)
  const ground = (l: number, r: number, b: number, t: number) =>
    [
      [l, b],
      [r, b],
      [r, t],
      [l, t],
    ] as const
  earth(ground(inner.left, inner.right, inner.back, inner.front), 0.035, 0, 0, undefined, 0.07)
  for (const zz of [back, front - 0.3])
    earth(ground(left, right, zz, zz + 0.3), -0.02, 0, 0, undefined, 0.07)
  for (const x of [left, right - 0.3])
    earth(ground(x, x + 0.3, back + 0.28, front - 0.28), -0.02, 0, 0, undefined, 0.07)
  // South side: red leaves, silver, lawn and hedge. They climb to the kerb with the path.
  const s = strip
  const outline = ground(s.left, s.right, s.border - 0.12, s.lawn + 0.12)
  // One row of dark red plants with earth between them, then a low grey line along the grass.
  earth(outline, 0, 0, 0, (x, z) => dug(outline, x, z) + villeRise(x, z), 0.07)
  const flat = slope.foot
  const climb = 5
  const reach = (flat - s.left) / climb
  for (let k = 0; k <= climb; k++) {
    const [l, r] = k < climb ? [s.left + k * reach, s.left + (k + 1) * reach] : [flat, s.right]
    const [mid, long] = [(l + r) / 2, r - l]
    const up = villeRise(mid, 0)
    heap('bloodleaf', mid, s.border + 0.02, long, 0.13, {
      y: up + 0.02,
      tall: 0.52,
      size: 0.46,
      step: 0.17,
      dome: 0.05,
      power: 20,
      lean: 0.2,
      wave: 0.25,
    })
    heap('silver', mid, s.border + 0.24, long, 0.13, {
      y: up + 0.02,
      tall: 0.6,
      size: 0.6,
      step: 0.09,
      dome: 0.1,
      power: 20,
      lean: 0.3,
      wave: 0.2,
      shade: 0.35,
    })
    // The hedge starts at the block of the pot.
    const from = Math.max(l, pot.x + 0.45)
    hedge(
      (from + r) / 2,
      (s.hedge + s.end) / 2,
      r - from,
      s.end - s.hedge,
      up + 0.52,
      0,
      0.3,
      'dwarfBox',
    )
  }
  grassPlot(
    'ville-strip',
    ground(s.left, s.right, s.lawn, s.hedge + 0.1),
    (x, z) => 0.045 + villeRise(x, z),
    { tint: watered },
  )
  // Gravel on the slope and before the doors.
  groundForm('ville', court, 0xcdc8c1)
  // At the south door the lawn runs on to the cheek of its step, with box at the foot of the wall.
  // The row that closes it towards the river stands behind the pot in A45410S, its length is inferred.
  grassPlot(
    'ville-door',
    [
      [36.35, -0.75],
      [36.95, -0.42],
      [38.4, 0.02],
      [39.5, -0.05],
      [40, -0.28],
      [s.left, s.lawn],
      [s.left, 0.6],
      [36.4, 0.62],
      [35.9, 0.1],
    ],
    (x, z) => 0.03 + villeRise(x, z),
    { tint: watered },
  )
  group(37, slope.court - 0.02, -2.2, -45, () => hedge(-2.08, 0.38, 1.04, 0.5, 0.56))
  hedge(38.25, 0.86, 3.6, 0.5, 0.56, slope.court - 0.02)
  // Lawn between the end of the building and its kerb, with box and small yews before the wall.
  grassPlot(
    'ville-north',
    [
      [35.6, -11.6],
      [39.0, -8.2],
      [39.0, -7.3],
      [39.98, -7.3],
      [39.98, -13.8],
      [34.8, -13.8],
      [34.8, -11.6],
    ],
    () => slope.court + 0.02,
    { tint: watered },
  )
  grassPlot(
    'ville-corner',
    [
      [39.0, -4.5],
      [39.98, -4.5],
      [39.98, -2.9],
      [39.0, -3.7],
    ],
    () => slope.court + 0.02,
    { tint: watered },
  )
  for (const [a, b] of [[35.4, 41.0]]) hedge((a + b) / 2, brick.z + 0.62, b - a, 0.55, 0.72, slope.court)
  hedge(66.4, brick.z + 0.62, 6.4, 0.55, 0.72, 0.02)
  for (const [x, h] of [
    [36.2, 2.0],
    [38.6, 1.75],
    [40.2, 1.45],
    [64.2, 1.5],
    [66.8, 1.8],
    [69.2, 1.6],
  ])
    cone(x, brick.z + 1.0, 0.3, h, 0.05 + villeRise(x, brick.z + 1))
  // The pot: a loose heap of leaves with small blue flowers, and nasturtiums that hang over the rim.
  const r = dice(8, 8)
  const heaped = (n: number, wide: number, up: number, size: number, colours: number[], lean = 1.3) =>
    Array.from({ length: n }, (_, i): Seedling => {
      const a = i * 2.39996 + r()
      const q = wide * Math.sqrt((i + 0.4) / n)
      return {
        x: pot.x + q * Math.cos(a),
        y: pot.rim + up,
        z: pot.z + q * Math.sin(a),
        size: size * (0.85 + 0.3 * r()),
        height: 0.9 + 0.5 * r(),
        turn: 6.3 * r(),
        tilt: new Vector3(lean * q * Math.cos(a), 1, lean * q * Math.sin(a)).normalize(),
        colour: colours[i % colours.length],
      }
    })
  grow('petuniaLate', heaped(18, 0.36, -0.05, 1, [0x8d92c8, 0xd8d6e6]))
  grow('ageratum', heaped(7, 0.32, -0.02, 1, [0x7d86c4, 0x8f97d2]))
  // Leafy trails lean out over the rim on every side, with a few orange nasturtiums between them.
  const over = (n: number, size: number, from: number, colours?: number[]) =>
    Array.from({ length: n }, (_, i): Seedling => {
      const a = from + ((i + 0.6 * r()) / n) * 2 * Math.PI
      return {
        x: pot.x + 0.37 * Math.cos(a),
        y: pot.rim - 0.03,
        z: pot.z + 0.37 * Math.sin(a),
        size: size * (0.8 + 0.4 * r()),
        height: 0.8 + 0.5 * r(),
        turn: Math.atan2(Math.cos(a), Math.sin(a)) + 0.5 * (r() - 0.5),
        tilt: new Vector3(1.1 * Math.cos(a), 1, 1.1 * Math.sin(a)).normalize(),
        ...(colours && { colour: colours[i % colours.length] }),
      }
    })
  grow('potTrail', over(22, 0.62, 0))
  grow('capucine', over(9, 0.3, 0.3, [0xd9762c, 0xc9601f, 0xe08a35]))
}
