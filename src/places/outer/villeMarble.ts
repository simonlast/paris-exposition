import { worn } from '../../renderer/worn.ts'
import { Vector3 } from 'three'
import { grow, type Seedling } from '../../plants/bedding.ts'
import { Form, letters, type XYZ } from '../cours/form.ts'
import { cageField, cageSquare, earth, heap } from '../../plants/flowerBeds.ts'
import { cone, dice, grassPlot, hedge } from '../../plants/gardens.ts'
import { brick, kerb, parterre, portico, pot, strip } from './villePlan.ts'

// The garden at the east end of the Ville de Paris: five gilt bird cages over sunk beds with
// daisies, a wall of pale brick, and the portico where the quarries of Saint-Pons showed their
// marble. A45409S and A45410S show the west end of the portico, two cages, the wall and the beds.
// Plan VI gives the rest: piers, six columns, the back wall and the steps. The other end repeats
// the first, and the hall is plain because no picture shows it.
const white = 0xdbd5c8
const gold = 0x8f8260
const clay = [0xe0d4b8, 0xd8caac, 0xe7dcc4, 0xd3c5a6]
const dusk = [0x9aa0a8, 0xa4a8ac, 0x9198a2]

export function villeMarble() {
  const f = new Form(36)
  hall(f)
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
// Three pots in every arch but the middle one.
const potted = () => {
  const s = [portico.piers[1] + 0.4, ...portico.columns, portico.piers[2] - 0.4]
  return s
    .slice(1)
    .flatMap((r, i) => (i === 3 ? [] : [0.27, 0.5, 0.73].map((t) => s[i] + (r - s[i]) * t)))
}
function hall(f: Form) {
  const { left, right, front, back, edge, floor, ledge, head, top, piers, columns, eave } = portico
  const long = right - left
  const mid = (left + right) / 2
  // Platform with a planted strip before it, and a flight of six steps at either end (plan VI).
  f.use('limewash', white, 0.96)
  f.box(mid, 0, (back + edge) / 2, long, floor, edge - back, 0.015)
  for (const e of [-1, 1])
    for (let i = 0; i < 5; i++)
      f.box(
        (e < 0 ? left : right) + (e * 0.26 * (5 - i)) / 2,
        0,
        -13.75,
        0.26 * (5 - i),
        (floor * (i + 1)) / 6,
        2,
        0.012,
      )
  f.use('stone', 0xb9ad9b)
  f.box(mid, floor, (front + back) / 2, long - 0.5, 0.012, front - back - 0.4)
  // Front: a high wall on two piers at either end. Between them seven arches with a slight point
  // stand on six columns, and those on a low wall (plate LXXX of the report's volume XI). Every arch springs from a block
  // with a ledge at its foot, a step wider again above.
  const doors = [
    [piers[0] + 0.28, piers[1] - 0.4],
    [piers[2] + 0.4, piers[3] - 0.28],
  ]
  const stands = [piers[1] + 0.03, ...columns, piers[2] - 0.03]
  const blocks = [
    [head, 0.38],
    [head + 0.18, 0.345],
    [head + 0.68, 0.385],
  ] as const
  const [spring, rise] = [head + 1.02, 0.8]
  f.at(0, 0, front - 0.42, 0, () => {
    const arches = stands.slice(1).map((r, i): P[] => {
      const l = stands[i]
      const [c, half] = [(l + r) / 2, (r - l) / 2]
      const jamb = (e: number) =>
        blocks.flatMap(([y, w], k): P[] => [
          [c + e * (half - w), y],
          [c + e * (half - w), k < 2 ? blocks[k + 1][0] : spring],
        ])
      const wide = half - blocks[2][1]
      const off = (rise * rise - wide * wide) / (2 * wide)
      const turn = Math.acos(off / (wide + off))
      const bow = (e: number) =>
        Array.from({ length: 12 }, (_, k): P => [
          c + e * ((wide + off) * Math.cos((turn * (k + 1)) / 12) - off),
          spring + (wide + off) * Math.sin((turn * (k + 1)) / 12),
        ])
      return [...jamb(1), ...bow(1), ...bow(-1).slice(0, -1).reverse(), ...jamb(-1).reverse()]
    })
    f.use('limewash', white)
    // The wall stands on the capitals. Below them only the four piers go down.
    const under = arches.flatMap((o) => [...o].reverse())
    f.slab(
      [[left, head], ...under, [right, head], [right, top], [left, top]],
      0,
      0.42,
      doors.map(([a, b]) => rect(a, b, 3.55, 4.45)),
      true,
    )
    const foot = (a: number, b: number) => f.slab(rect(a, b, floor, head), 0, 0.42, [], true)
    ;(foot(left, doors[0][0]),
      foot(doors[0][1], piers[1] + 0.4),
      foot(piers[2] - 0.4, doors[1][0]),
      foot(doors[1][1], right))
    for (const [a, b] of doors) {
      // A sunk panel of grey marble over the letters.
      f.use('stone', 0x9d978b)
      f.slab(rect(a - 0.01, b + 0.01, 3.54, 4.46), 0.3, 0.07)
      f.use('metal', 0x6e5f45)
      const x = (a + b) / 2
      letters(f, 'MARBRERIES', x, 3.3, 0.425, 1.12, 0.1, 0.013, 0.012)
      letters(f, 'DE ST PONS', x, 3.15, 0.425, 1.12, 0.1, 0.013, 0.012)
    }
  })
  f.use('limewash', white)
  f.box(
    (piers[1] + piers[2]) / 2,
    floor,
    front - 0.14,
    piers[2] - piers[1] - 0.7,
    ledge - floor,
    0.68,
    0.015,
  )
  for (const x of columns)
    f.at(x, ledge, front - 0.21, 0, () => column(f, 0.165, head - ledge, 0.24, [0xb9b4aa, 0xa5a099]))
  // A column of dark marble before each corner, as high as the others.
  for (const x of [left + 0.17, right - 0.17])
    f.at(x, floor, front + 0.17, 0, () => column(f, 0.13, head - floor, 0.22, [0x3d3a3d, 0x8f8a88]))
  // Pots of flowers stand along the low wall.
  for (const [i, x] of potted().entries())
    f.at(x, ledge, front + 0.02, 0, () => {
      f.use('stucco', [0xa8674a, 0xb27355, 0x9d6047][i % 3], f.vary(0.08))
      f.lathe(
        0,
        0,
        [
          [0, 0.09],
          [0.22, 0.135],
          [0.22, 0.15],
          [0.27, 0.155],
          [0.27, 0.135],
          [0.23, 0.13],
        ],
        18,
      )
      f.use('mud', 0x3b3226)
      f.lathe(
        0,
        0,
        [
          [0.235, 0.132],
          [0.24, 0],
        ],
        10,
      )
    })
  // Ends and back.
  f.use('limewash', white)
  for (const [x, turn] of [
    [left, 90],
    [right, -90],
  ] as const) {
    f.at(x, 0, x === left ? back : front, turn, () =>
      f.slab(rect(0, front - back, floor, top), -0.28, 0.28, [], true),
    )
  }
  f.at(right, 0, back, 180, () => f.slab(rect(0, long, 0, top), -0.24, 0.24, [], true))
  f.use('stone', 0xcfc4b0)
  f.at(0, 0, back + 0.25, 0, () => {
    const n = 14
    for (let i = 0; i < n; i++)
      f.box(
        left + 0.3 + ((long - 0.6) * (i + 0.5)) / n,
        floor,
        0.012,
        (long - 0.6) / n - 0.006,
        top - floor,
        0.024,
        0.002,
      )
  })
  // Tall slabs of dark marble in white frames on the back wall. The plate shows the first two, 4.1 m
  // apart, and no colour.
  for (let k = 0; k < 4; k++)
    f.at(48.25 + 4.1 * k, 0, back + 0.26, 0, () => {
      f.use('limewash', white)
      f.slab(rect(-0.5, 0.5, floor, 3.5), 0, 0.05, [rect(-0.35, 0.35, floor + 0.001, 3.35)])
      f.use('glaze', 0x6b645d)
      f.box(0, floor, 0.012, 0.7, 3.35 - floor, 0.02)
      for (let i = 0; i < 7; i++) {
        const [x, low, long] = [0.62 * f.random() - 0.31, floor + 1.4 * f.random(), 0.5 + f.random()]
        f.use('glaze', 0x9c948a, 0.8 + 0.3 * f.random())
        f.tube(
          Array.from({ length: 9 }, (_, j): XYZ => [
            Math.max(-0.34, Math.min(0.34, x + 0.05 * Math.sin(j * 1.1 + i) + 0.012 * j)),
            Math.min(3.34, low + (long * j) / 8),
            0.02,
          ]),
          (t) => 0.003 + 0.004 * Math.sin(Math.PI * t),
          5,
        )
      }
    })
  // Thin roof with a wide eave and a dark lip.
  f.use('limewash', white, 1.02)
  f.box(mid, top, (front + back) / 2 + 0.2, long + 2 * eave, 0.2, front - back + 2 * eave - 0.4, 0.01)
  f.use('zinc', 0x6d6e6b)
  f.box(
    mid,
    top + 0.2,
    (front + back) / 2 + 0.2,
    long + 2 * eave + 0.04,
    0.03,
    front - back + 2 * eave - 0.36,
    0.005,
  )
  // White block with a plant beside the steps.
  f.use('limewash', white)
  for (const x of [left - 1.62, right + 1.62]) f.box(x, 0, front - 0.05, 0.44, 0.52, 0.44, 0.015)
}
// Marble with veins that run down the shaft, under a white capital of leaves.
function column(f: Form, r: number, high: number, cap: number, [body, vein]: readonly [number, number]) {
  f.use('limewash', white)
  f.lathe(
    0,
    0,
    [
      [0, r * 1.45],
      [0.05, r * 1.45],
      [0.07, r * 1.3],
      [0.1, r * 1.25],
      [0.12, r * 1.02],
    ],
    28,
  )
  f.use('glaze', body)
  f.lathe(
    0,
    0,
    [
      [0.12, r],
      [high - cap, r * 0.94],
    ],
    28,
  )
  for (let i = 0; i < 9; i++) {
    const a = f.random() * 6.3
    const [low, long] = [0.14 + 0.3 * f.random() * high, (0.3 + 0.4 * f.random()) * high]
    f.use('glaze', vein, 0.85 + 0.15 * (i % 3))
    const line: XYZ[] = Array.from({ length: 9 }, (_, k) => {
      const y = Math.min(high - cap - 0.02, low + (long * k) / 8)
      const b = a + 0.12 * Math.sin(k * 1.3 + i) + 0.03 * k
      const q = r * (1 - (0.06 * y) / high) - 0.0025
      return [q * Math.cos(b), y, q * Math.sin(b)]
    })
    f.tube(line, (t) => 0.002 + 0.0035 * Math.sin(Math.PI * t), 5)
  }
  f.use('limewash', white, 1.02)
  const y = high - cap
  f.lathe(
    0,
    0,
    [
      [y, r * 0.96],
      [y + 0.015, r * 1.08],
      [y + 0.03, r * 0.98],
      [high - 0.05, r * 1.18],
    ],
    28,
  )
  f.box(0, high - 0.05, 0, r * 2.75, 0.05, r * 2.75, 0.008)
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * 2 * Math.PI
    const p = (q: number, h: number): XYZ => [q * r * Math.cos(a), h, q * r * Math.sin(a)]
    f.tube(
      [p(1.0, y + 0.03), p(1.08, y + cap * 0.4), p(1.32, y + cap * 0.66), p(1.42, y + cap * 0.56)],
      (t) => r * (0.26 + 0.12 * Math.sin(Math.PI * t)),
      7,
    )
  }
}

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
      f.box(kerb.x, 0, z, 0.11, 0.155 + 0.006 * f.random(), 0.062, 0.006)
    }
}
// Wide pot of red clay on a block of pale brick.
function tub(f: Form) {
  for (let j = 0; j < 9; j++)
    for (let k = 0; k < 4; k++)
      f.at(0, 0, 0, 90 * k, () => {
        for (let i = 0; i < 4; i++) {
          f.use('stucco', clay[Math.floor(f.random() * 4)], f.vary(0.08))
          f.box(-0.33 + 0.215 * i + (j % 2 ? 0.0 : 0.02), j * 0.062, 0.38, 0.207, 0.056, 0.1, 0.004)
        }
      })
  f.use('stucco', clay[2])
  f.box(0, 0, 0, 0.8, 0.565, 0.8)
  f.use('stone', 0x9c7a5e)
  f.lathe(
    0,
    0,
    [
      [0.565, 0.24],
      [0.62, 0.32],
      [0.8, 0.44],
      [0.98, 0.485],
      [1.03, 0.51],
      [1.1, 0.51],
      [1.11, 0.49],
      [1.05, 0.45],
    ],
    36,
  )
  f.use('mud', 0x3b3027)
  f.lathe(
    0,
    0,
    [
      [1.06, 0.46],
      [1.09, 0],
    ],
    24,
  )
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
  // South side: red leaves, silver, lawn and hedge.
  const s = strip
  const [mid, long] = [(s.left + s.right) / 2, s.right - s.left]
  // One row of dark red plants with earth between them, then a low grey line along the grass.
  earth(ground(s.left, s.right, s.border - 0.12, s.lawn + 0.12), 0, 0, 0, undefined, 0.07)
  heap('bloodleaf', mid, s.border + 0.02, long, 0.13, {
    y: 0.02,
    tall: 0.52,
    size: 0.46,
    step: 0.17,
    dome: 0.05,
    power: 20,
    lean: 0.2,
    wave: 0.25,
  })
  heap('silver', mid, s.border + 0.24, long, 0.13, {
    y: 0.02,
    tall: 0.6,
    size: 0.6,
    step: 0.09,
    dome: 0.1,
    power: 20,
    lean: 0.3,
    wave: 0.2,
    shade: 0.35,
  })
  grassPlot(
    'ville-strip',
    [
      [s.left, s.lawn],
      [s.right, s.lawn],
      [s.right, s.hedge + 0.1],
      [s.left, s.hedge + 0.1],
    ],
    () => 0.045,
  )
  hedge(mid, (s.hedge + s.end) / 2, long, s.end - s.hedge, 0.52, 0, 0.3, 'dwarfBox')
  // Lawn between the end of the building and its kerb, with box and small yews before the wall.
  grassPlot(
    'ville-north',
    [
      [35.6, -11.6],
      [39.0, -8.2],
      [39.0, -7.3],
      [41.14, -7.3],
      [41.14, -13.8],
      [34.8, -13.8],
      [34.8, -11.6],
    ],
    () => 0.13,
  )
  grassPlot(
    'ville-corner',
    [
      [39.0, -4.5],
      [41.14, -4.5],
      [41.14, -2.9],
      [39.0, -3.7],
    ],
    () => 0.13,
  )
  for (const [a, b] of [[35.4, 41.0]]) hedge((a + b) / 2, brick.z + 0.62, b - a, 0.55, 0.72, 0.05)
  hedge(66.4, brick.z + 0.62, 6.4, 0.55, 0.72, 0.02)
  for (const [x, h] of [
    [36.2, 2.0],
    [38.6, 1.75],
    [40.2, 1.45],
    [64.2, 1.5],
    [66.8, 1.8],
    [69.2, 1.6],
  ])
    cone(x, brick.z + 1.0, 0.3, h, 0.05)
  // The pot: loose leafy plants with a few blue flowers, and nasturtiums that hang over the rim
  // on one side. A45409S.
  const r = dice(8, 8)
  grow(
    'leggy',
    Array.from({ length: 13 }, (_, i) => {
      const a = i * 2.39996
      const q = 0.36 * Math.sqrt((i + 0.4) / 13)
      return {
        x: pot.x + q * Math.cos(a),
        y: 1.06,
        z: pot.z + q * Math.sin(a),
        size: 0.8 + 0.25 * r(),
        turn: 6.3 * r(),
        tilt: new Vector3(1.2 * q * Math.cos(a), 1, 1.2 * q * Math.sin(a)).normalize(),
        colour: [0x6a7446, 0x6673b4, 0x6a7446, 0x7c86c4][i % 4],
      }
    }),
  )
  grow(
    'flowerTrail',
    Array.from({ length: 11 }, (_, i) => {
      const a = i < 7 ? -1.1 + 0.3 * i : 6.3 * r()
      return {
        x: pot.x + 0.49 * Math.cos(a),
        y: 1.1,
        z: pot.z + 0.49 * Math.sin(a),
        size: 0.5 + 0.25 * r(),
        height: 0.22 + 0.28 * r(),
        turn: Math.PI / 2 - a + 0.5 * (r() - 0.5),
        colour: i < 7 ? [0xe08a2c, 0xd9742a][i % 2] : 0x8a9456,
      }
    }),
  )
  heap('lowLeaves', portico.left - 1.62, portico.front - 0.05, 0.4, 0.4, {
    y: 0.5,
    tall: 1.5,
    step: 0.14,
  })
  heap('lowLeaves', portico.right + 1.62, portico.front - 0.05, 0.4, 0.4, {
    y: 0.5,
    tall: 1.5,
    step: 0.14,
  })
  // Flowers in the pots, and shrubs with a low edge of flowers before the platform on either side
  // of the path in the middle (plate LXXX).
  for (const x of potted())
    heap('pelargonium', x, portico.front + 0.02, 0.3, 0.3, {
      y: portico.ledge + 0.24,
      tall: 0.8,
      size: 0.9,
      step: 0.11,
      dome: 0.3,
      lean: 0.7,
      colours: [0xd98f86, 0xe0a79c, 0xc9786f],
    })
  const middle = (portico.left + portico.right) / 2
  for (const [a, b] of [
    [portico.left + 0.1, middle - 0.6],
    [middle + 0.6, portico.right - 0.1],
  ]) {
    heap('lowLeaves', (a + b) / 2, portico.edge + 0.42, b - a, 0.7, {
      y: 0.02,
      tall: 2.6,
      size: 1.5,
      step: 0.17,
      dome: 0.12,
      power: 10,
      lean: 0.35,
    })
    heap('edging', (a + b) / 2, portico.edge + 0.95, b - a, 0.28, {
      y: 0.02,
      tall: 0.6,
      size: 0.7,
      step: 0.17,
      dome: 0.1,
      power: 20,
      lean: 0.3,
    })
  }
}
