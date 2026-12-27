import { Vector3 } from 'three'
import { Form, type XYZ } from '../cours/form.ts'
import type { P } from './alsace.ts'
import {
  doorway,
  edge,
  floor,
  front,
  gate,
  gruber,
  high,
  level,
  planters,
  recess,
  risers,
  salon,
  shell,
  slopes,
  stairs,
  statue,
  terrace,
  type Point,
} from './clubPlan.ts'
import { roomForm } from './clubPorch.ts'
import { hallForm, windowLine, windowWall } from './clubHall.ts'
import { box, cut, plate, worn } from './espagneTile.ts'

// The Club des architectes diplômés by Pierre Tournon: a six-sided hall behind a front of
// three arched doors that bends round a terrace, with a gabled way through on either side.
// Drawn from A45607S, A45608S, A45586, A45609 and La Construction moderne, 29 November 1925.
// See docs/places/club.md.
export const lime = 0xcac3b3
export const concrete = 0xbfb7a5
export const darkIron = 0x272c30
const zinc = 0x7d8280

// Segment of a circle over a straight-sided opening, so the curve starts with a slight kink.
export const door = { half: 1.53, spring: 3.57, crown: 4.42 }
export function segment(half: number, foot: number, spring: number, crown: number, n = 28): P[] {
  const rise = crown - spring,
    r = (half * half + rise * rise) / (2 * rise),
    from = Math.asin(Math.min(1, half / r)) * (rise > half ? -1 : 1)
  const reach = rise > half ? Math.PI + from : from
  return [
    [half, foot],
    ...Array.from({ length: n + 1 }, (_, i): P => {
      const a = reach * (1 - (2 * i) / n)
      return [r * Math.sin(a), crown - r + r * Math.cos(a)]
    }),
    [-half, foot],
  ]
}
// Stand in a wall that runs from p to q, left to right as seen from outside.
export function along(f: Form, p: Point, q: Point, fn: (length: number) => void) {
  const [dx, dz] = [q[0] - p[0], q[1] - p[1]]
  f.at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, (Math.atan2(dz, dx) * 180) / Math.PI, () =>
    fn(Math.hypot(dx, dz)),
  )
}
// A flat roof or floor with its outline given as seen from above.
export function flat(
  f: Form,
  line: readonly Point[],
  y: number,
  holes: readonly Point[][] = [],
  down = false,
) {
  const turn = (l: readonly Point[]) => l.map(([x, z]) => [x, down ? z : -z])
  f.at(0, y, 0, 0, () => f.slab(turn(line), 0, 0, holes.map(turn)), down ? Math.PI / 2 : -Math.PI / 2)
}
// The coping: a thin slab of cement that throws a sharp shadow, stained along its edge.
function coping(f: Form, l: number, r: number, y: number, back: number, out = 0.14, thick = 0.17) {
  f.use('stucco', 0xc2bbab)
  f.box((l + r) / 2, y - thick, (out - back) / 2, r - l, thick, out + back, 0.012)
  f.use('zinc', zinc)
  f.box((l + r) / 2, y, (out - back) / 2, r - l - 0.02, 0.012, out + back - 0.03)
}

const bays = [
  [
    [-front.turn, front.wing],
    [-front.half, front.z],
  ],
  [
    [-front.half, front.z],
    [front.half, front.z],
  ],
  [
    [front.half, front.z],
    [front.turn, front.wing],
  ],
] as const
const setBack = 0.46

function bay(f: Form, i: number) {
  along(f, bays[i][0], bays[i][1], (long) => {
    const [L, R] = [-long / 2, long / 2]
    const w = recess.half
    const tone = worn(3 + 5 * i, 0, [[L, R, high - 0.17, 0.7]])
    // Broad strips between the doors, and the sunk field with its two narrow steps.
    for (const [l, r] of [
      [L, -w],
      [w, R],
    ])
      cut(f, [l, 0, r, high - 0.12], [], 0, tone, lime)
    f.use('stucco', lime, 0.95)
    for (const s of [-1, 1])
      for (const [k, d] of [
        [0, 0],
        [1, 0.05],
      ]) {
        const x = s * (w - 0.06 * k),
          to = -d - 0.05 - (k ? 0.01 : 0)
        const a: XYZ = [x, 0, -d],
          b: XYZ = [x, 0, to],
          c: XYZ = [x, high - 0.12, to],
          e: XYZ = [x, high - 0.12, -d]
        if (s < 0) f.quad(a, b, c, e)
        else f.quad(b, a, e, c)
        if (!k) f.box(s * (w - 0.03), 0, -0.05 - 0.03, 0.06, high - 0.12, 0.06)
      }
    const arch = segment(door.half, 0.0, door.spring, door.crown)
    cutBehind(f, [-w, 0, w, high - 0.1], arch, tone)
    // The smooth band round the arch.
    const outer = segment(door.half + 0.09, 0, door.spring + 0.05, door.crown + 0.09)
    f.use('stucco', 0xd3cdc0)
    f.slab(
      [...outer, ...[...arch].reverse()].map(([x, y]) => [x, y]),
      -recess.deep,
      recess.deep - 0.025,
    )
    // Deep plain sides.
    f.use('stucco', lime, 0.97)
    for (let k = 0; k + 1 < arch.length; k++) {
      const [a, b] = [arch[k], arch[k + 1]]
      f.quad(
        [a[0], a[1], -0.03],
        [b[0], b[1], -0.03],
        [b[0], b[1], -setBack - 0.3],
        [a[0], a[1], -setBack - 0.3],
      )
    }
    leaves(f, i)
    steps(f)
    coping(f, L - 0.02, R + 0.02, high, 0.5)
  })
}
// The front ends in a plain pier on either side, up to the gable of the way through.
function endPier(f: Form, s: number) {
  const [l, r] = s > 0 ? [front.turn, front.end] : [-front.end, -front.turn]
  f.at(0, 0, front.wing, 0, () => {
    cut(f, [l, 0, r, high - 0.1], [], 0, worn(60 + s, 0, [[l, r, high - 0.17, 0.7]]), lime)
    coping(f, l, r + 0.02, high, 0.5)
  })
}
function cutBehind(
  f: Form,
  area: readonly [number, number, number, number],
  arch: P[],
  tone: (x: number, y: number) => number,
) {
  f.at(0, 0, -recess.deep, 0, () => cut(f, area, [arch], 0.02, tone, lime))
}

// Iron and plate glass: a high light over two leaves, with fixed lights beside them.
function leaves(f: Form, i: number) {
  const z = -setBack
  const { half, spring, crown } = door
  const r = ((crown - spring) ** 2 + half * half) / (2 * (crown - spring))
  const top = (x: number) => crown - r + Math.sqrt(Math.max(0, r * r - x * x))
  f.use('metal', darkIron)
  const outer = segment(half, floor, spring, crown),
    inner = segment(half - 0.055, floor + 0.08, spring, crown - 0.055)
  f.slab(
    [...outer, ...[...inner].reverse()].map(([x, y]) => [x, y]),
    z - 0.03,
    0.06,
  )
  f.box(0, floor, z, 2 * half, 0.09, 0.07, 0.006)
  const post = (x: number, w = 0.055) =>
    f.box(x, floor, z, w, top(Math.abs(x) + w / 2) - floor - 0.02, 0.06, 0.006)
  f.box(0, 3.06, z, 2 * half, 0.075, 0.07, 0.008)
  const side = 0.78
  if (i === 1) for (const s of [-1, 1]) post(s * side, 0.07)
  // Two leaves meet in the middle.
  for (const s of [-0.026, 0.026]) f.box(s, floor + 0.05, z, 0.045, 3.02 - floor, 0.055, 0.006)
  const w = i === 1 ? side : half
  for (const s of [-1, 1]) {
    f.box(s * (w - 0.055), floor + 0.05, z, 0.04, 2.58, 0.05, 0.005)
    f.box((s * w) / 2, floor + 0.06, z, w - 0.08, 0.13, 0.045, 0.005)
    f.box((s * w) / 2, 2.98, z, w - 0.08, 0.05, 0.045, 0.005)
  }
  // Polished pulls: two bars that lean from the edge of each leaf down to its middle.
  f.use('metal', 0x9b9e9d)
  for (const s of [-1, 1])
    for (const d of [0, 0.085]) {
      const foot: XYZ = [s * (0.6 + d), floor + 0.36 + (d ? 0.03 : 0), z + 0.075],
        head: XYZ = [s * (0.09 + d * 0.9), floor + 1.05 + (d ? 0.06 : 0), z + 0.075]
      f.tube([foot, head], 0.011, 8)
      for (const p of [foot, head]) f.tube([[p[0], p[1], z + 0.02], p], 0.008, 6)
    }
  f.use('pane', 0xffffff)
  const glass = segment(half - 0.03, floor + 0.05, spring, crown - 0.03)
  f.slab(
    glass.map(([x, y]) => [x, y]),
    z - 0.004,
    0.008,
    [],
    true,
  )
  // Grey-blue net hangs in the two side doors.
  if (i !== 1) curtain(f, z - 0.09, top)
}
function curtain(f: Form, z: number, top: (x: number) => number) {
  for (const [l, r] of [
    [-1.52, 0.015],
    [-0.015, 1.52],
  ]) {
    // Each breadth is cut to the arch, its hem behind the iron frame, and the net is gathered in narrow falls.
    const n = 24
    f.use('cloth', 0x262a2d)
    for (let k = 0; k < n; k++) {
      const at = (i: number): [number, number] => [
        l + ((r - l) * i) / n,
        z - 0.018 - 0.018 * Math.sin(i * 2.3 + l),
      ]
      const [a, b] = [at(k), at(k + 1)]
      f.quad(
        [a[0], floor + 0.04, a[1]],
        [b[0], floor + 0.04, b[1]],
        [b[0], top(Math.abs(b[0])) + 0.04, b[1]],
        [a[0], top(Math.abs(a[0])) + 0.04, a[1]],
      )
    }
  }
}
function steps(f: Form) {
  // Three steps in the depth of the opening and out before it, all in cement.
  f.use('stone', concrete)
  const rise = floor / 3
  for (let k = 0; k < 3; k++) {
    const out = 0.86 - 0.32 * k
    f.box(
      0,
      k * rise,
      (out - setBack - 0.3) / 2,
      2 * (recess.half + 0.2 - 0.12 * k),
      rise,
      out + setBack + 0.3,
      0.014,
    )
  }
}

// The hollow eaves of the hall: the wall curves out under a thin slab.
export const tower = { apothem: 5, foot: high - 0.1, bend: 7.75, top: 9.12, out: 0.62 }
export const hexagon = (a: number): Point[] =>
  Array.from({ length: 6 }, (_, i): Point => {
    const t = ((i * 60 + 30) * Math.PI) / 180,
      r = a / Math.cos(Math.PI / 6)
    return [r * Math.sin(t), r * Math.cos(t)]
  })
export const light = { half: 1.6, flat: 0.95, low: 6.2, high: 7.55 }
export const lozenge = (grow = 0): P[] => {
  const [h, k] = [light.half + grow * 1.2, light.flat + grow * 0.7],
    [b, t] = [light.low - grow, light.high + grow],
    m = (b + t) / 2
  return [
    [k, b],
    [h, m],
    [k, t],
    [-k, t],
    [-h, m],
    [-k, b],
  ]
}
function crown(f: Form) {
  const { apothem, foot, bend, top, out } = tower
  const wide = (a: number) => a * Math.tan(Math.PI / 6)
  for (let i = 0; i < 6; i++)
    f.at(0, 0, 0, 60 * i, () => {
      const w = wide(apothem)
      f.at(0, 0, apothem, 0, () => {
        cut(f, [-w, foot, w, bend], [lozenge()], 0.3, worn(40 + i, foot, [[-w, w, bend, 1]]), lime)
        // A raised rim round each window, and the two low set-backs over the front.
        f.use('stucco', 0xd3cdc0)
        plate(f, lozenge(0.09), 0, 0.035, [lozenge()])
        f.use('metal', darkIron)
        plate(f, lozenge(), -0.2, 0.05, [lozenge(-0.06)])
        for (const x of [-0.32, 0.32]) f.box(x, light.low, -0.18, 0.035, light.high - light.low, 0.04)
        f.use('pane', 0xffffff)
        f.slab(
          lozenge(-0.03).map(([x, y]) => [x, y]),
          -0.182,
          0.006,
          [],
          true,
        )
      })
      f.use('stucco', lime)
      const n = 9
      const line = Array.from({ length: n + 1 }, (_, k): P => {
        const a = ((k / n) * Math.PI) / 2
        return [
          apothem + out * (1 - Math.cos(a)) ** 1.15,
          bend + (top - 0.15 - bend) * Math.sin(a) ** 0.95,
        ]
      })
      for (let k = 0; k < n; k++) {
        const [[a, y], [b, Y]] = [line[k], line[k + 1]]
        const normal = (j: number) => {
          const [p, q] = [line[Math.max(0, j - 1)], line[Math.min(n, j + 1)]]
          return new Vector3(0, -(q[0] - p[0]), q[1] - p[1]).normalize()
        }
        const [m, o] = [normal(k), normal(k + 1)]
        const p: XYZ = [-wide(a), y, a],
          q: XYZ = [wide(a), y, a],
          r: XYZ = [wide(b), Y, b],
          s: XYZ = [-wide(b), Y, b]
        f.tri(p, q, r, [m, m, o])
        f.tri(p, r, s, [m, o, o])
      }
      const e = apothem + out + 0.05
      f.use('stucco', 0xd4d1c7)
      f.quad([-wide(e), top - 0.15, e], [wide(e), top - 0.15, e], [wide(e), top, e], [-wide(e), top, e])
      f.quad(
        [-wide(e - 0.05), top - 0.15, e - 0.05],
        [wide(e - 0.05), top - 0.15, e - 0.05],
        [wide(e), top - 0.15, e],
        [-wide(e), top - 0.15, e],
      )
      f.use('zinc', zinc)
      f.tri([-wide(e), top, e], [wide(e), top, e], [0, top + 0.42, 0])
      f.box(0, top - 0.004, e - 0.02, 2 * wide(e), 0.016, 0.06)
    })
}

// Back and sides: plain roughcast under the same coping. Points run clockwise from above.
const roundSalon = (r: number, from: number, to: number, n: number): Point[] =>
  Array.from({ length: n + 1 }, (_, i): Point => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
    return [salon.x + r * Math.sin(a), salon.z - r * Math.cos(a)]
  })
export const rear: Point[] = [
  ...roundSalon(salon.r, 118, gruber.at + 27, 4),
  ...roundSalon(salon.r, gruber.at - 27, -12, 6),
  [3.7, -7.4],
  [3.7, -9],
  [2.8, -9.2],
  [2.8, -11.9],
  [1.5, -13.4],
  [-1.5, -13.4],
  [-2.8, -11.9],
  [-2.8, -9.2],
  [-3.7, -9],
  [-3.7, -7.4],
  [-5.6, -5.7],
  [-8, -1.3],
]
const left = (line: readonly Point[]) => [...line].reverse().map(([x, z]): Point => [-x, z])
function back(f: Form) {
  const line = [...shell, ...rear, ...left(shell)]
  line.forEach((p, i) => {
    const q = line[i + 1]
    if (!q) return
    // The ways through and the entrance have walls of their own.
    if (i === 0 || i === line.length - 2 || (p[0] === gate.p[0] && p[1] === gate.p[1])) return
    along(f, p, q, (long) => {
      const lit = Math.hypot(p[0] - windowWall(salon.r)[0][0], p[1] - windowWall(salon.r)[0][1]) < 1e-6
      cut(
        f,
        [-long / 2, -terrace, long / 2, high - 0.1],
        lit ? [windowLine()] : [],
        0.2,
        worn(i, -terrace, [[-long / 2, long / 2, high - 0.17, 0.9]]),
        0xd9d1c0,
      )
      coping(f, -long / 2 - 0.03, long / 2 + 0.03, high, 0.4, 0.1)
    })
  })
  // Roof over everything behind the coping, under the hall.
  f.use('zinc', 0x74797a)
  const over = [
    [-front.turn, front.wing],
    [-front.half, front.z],
    [front.half, front.z],
    [front.turn, front.wing],
    [front.end, front.wing],
    [8, 3],
    ...shell.slice(2),
    ...rear,
    ...left(shell).slice(0, 2),
    [-8, 3],
    [-front.end, front.wing],
  ].reverse() as Point[]
  flat(f, over, high - 0.03)
  entrance(f)
}

// The door on the court: two stone columns, iron leaves with pierced roses, a glazed canopy and
// the name of the club cut in the wall over it.
function entrance(f: Form) {
  along(f, gate.p, gate.q, (long) => {
    const [L, R] = [-long / 2, long / 2],
      [half, foot, head] = [1.5, 0.05, 3.1]
    const hole = box(-half, foot, half, head)
    cut(f, [L, -terrace, R, high - 0.1], [hole], 0.55, worn(77, -terrace, [[L, R, high, 0.8]]), 0xd9d1c0)
    coping(f, L, R, high, 0.4, 0.1)
    // Wall over the canopy, set forward, with its own coping.
    f.use('stucco', 0xcfc9bd)
    f.box(0, 3.55, 0.12, 3.9, 1.62, 0.26, 0.01)
    f.use('stucco', 0xc6c0b3)
    f.box(0, 3.72, 0.262, 3.1, 1.02, 0.03, 0.008)
    for (const [w, h, t] of [
      [3.34, 1.24, 0.05],
      [3.6, 1.44, 0.04],
    ])
      for (const s of [-1, 1]) {
        f.box((s * w) / 2, 4.23 - h / 2, 0.262, t, h, 0.034, 0.006)
        f.box(0, 4.23 + (s * h) / 2 - t / 2, 0.262, w + t, t, 0.034, 0.006)
      }
    coping(f, -2.05, 2.05, 5.32, 0.2, 0.42, 0.2)
    f.use('stone', concrete)
    for (let k = 0; k < 4; k++)
      f.box(0, -0.55 + 0.15 * k, 0.9 - 0.3 * k, 4.6 - 0.5 * k, 0.15, 1.6 - 0.1 * k, 0.02)
    f.box(0, -terrace, 0.9, 4.5, terrace - 0.55, 1.5)
    for (const s of [-1, 1])
      f.lathe(
        s * 1.22,
        -0.08,
        [
          [foot, 0.17],
          [foot + 0.06, 0.17],
          [foot + 0.07, 0.145],
          [head, 0.135],
        ],
        28,
      )
    // Canopy of wired glass in a light iron frame, hung on two rods.
    f.use('metal', darkIron)
    for (const z of [0.3, 0.75]) f.box(0, 3.18, z, 4.1, 0.045, 0.035)
    // Its deep edge is splayed at both corners.
    const rim: Point[] = [
      [-2.06, 0],
      [-2.06, 0.8],
      [-1.66, 1.2],
      [1.66, 1.2],
      [2.06, 0.8],
      [2.06, 0],
    ]
    for (let i = 0; i + 1 < rim.length; i++)
      along(f, rim[i], rim[i + 1], (l) => f.box(0, 3.13, 0, l + 0.03, 0.15, 0.045, 0.006))
    for (let k = 0; k <= 8; k++)
      f.box(-2.0 + (k * 4) / 8, 3.2, k % 8 ? 0.6 : 0.4, 0.03, 0.04, k % 8 ? 1.18 : 0.8)
    f.use('pane', 0xd9e2df)
    const sheet: Point[] = [
      [-2.04, 0],
      [2.04, 0],
      [2.04, 0.8],
      [1.65, 1.18],
      [-1.65, 1.18],
      [-2.04, 0.8],
    ]
    flat(f, sheet, 3.25)
    flat(f, sheet, 3.242, [], true)
    ironDoor(f, foot, head)
  })
}
export function ironDoor(f: Form, foot: number, head: number) {
  const { z, leaf: hinge } = doorway,
    half = 1.5,
    rail = 2.5
  f.use('metal', darkIron)
  for (const x of [-half + 0.03, -1.12, -hinge, hinge, 1.12, half - 0.03])
    f.box(x, foot, z, 0.05, head - foot, 0.05, 0.005)
  f.box(0, rail, z, 2 * half, 0.05, 0.06, 0.005)
  for (const s of [-1, 1]) f.box((s * (half + hinge)) / 2, foot, z, half - hinge, 0.1, 0.06, 0.005)
  f.use('pane', 0xe6ece8)
  const sheet = (l: number, r: number, low: number, high: number, at: number) =>
    f.slab(
      box(l, low, r, high).map(([x, y]) => [x, y]),
      at,
      0.006,
      [],
      true,
    )
  sheet(-half, half, rail, head, z - 0.03)
  for (const s of [-1, 1])
    sheet(Math.min(s * half, s * hinge), Math.max(s * half, s * hinge), foot, rail, z - 0.03)
  // Both leaves stand open into the hall, one a little less than the other.
  for (const s of [-1, 1])
    f.at(s * (hinge - 0.03), 0, z - 0.03, s * (s > 0 ? 84 : 79), () => {
      const w = hinge - 0.04
      // From the hinge towards the middle of the opening.
      const at = (d: number) => -s * d
      f.use('metal', darkIron)
      for (const d of [0.025, w - 0.025])
        f.box(at(d), foot + 0.01, 0, 0.05, rail - foot - 0.03, 0.045, 0.005)
      f.box(at(w / 2), foot + 0.01, 0, w, 0.1, 0.05, 0.005)
      f.box(at(w / 2), rail - 0.07, 0, w, 0.045, 0.045, 0.005)
      // A tall lozenge of twisted bar on each leaf, with a pierced rose at its middle.
      const [x, m] = [at(w / 2), (foot + rail) / 2 + 0.03]
      const [b, h] = [0.34, 1.12]
      f.tube(
        [
          [x, m - h, 0],
          [x + b, m, 0],
          [x, m + h, 0],
          [x - b, m, 0],
          [x, m - h, 0],
        ],
        0.013,
        6,
      )
      const ring = (r: number, t: number, lobes = 0) =>
        f.tube(
          Array.from({ length: 49 }, (_, i): XYZ => {
            const a = (i * Math.PI) / 24,
              q = r * (1 + (lobes ? 0.12 * Math.cos(lobes * a) : 0))
            return [x + q * Math.cos(a), m + q * Math.sin(a), 0]
          }),
          t,
          5,
        )
      ring(0.12, 0.022)
      ring(0.19, 0.008)
      ring(0.27, 0.01, 8)
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4
        f.bar(
          [x + 0.13 * Math.cos(a), m + 0.13 * Math.sin(a), 0],
          [x + 0.29 * Math.cos(a), m + 0.29 * Math.sin(a), 0],
          0.012,
        )
      }
      f.use('pane', 0xe6ece8)
      sheet(
        Math.min(at(0.03), at(w - 0.03)),
        Math.max(at(0.03), at(w - 0.03)),
        foot + 0.1,
        rail - 0.05,
        -0.02,
      )
    })
}

// Terrace: its wall over the hedge, two flights of steps, tubs of painted tiles and a plinth.
function grounds(f: Form) {
  const { count, high: rise, tread } = risers
  f.at(0, -terrace, 0, 0, () => {
    const runs = [
      [edge.left, stairs[1].left],
      [stairs[1].right, stairs[0].left],
      [stairs[0].right, edge.right],
    ]
    for (const [l, r] of runs) {
      f.use('stucco', 0xc0baab)
      cutFace(f, l, r)
      f.use('stone', concrete)
      f.box((l + r) / 2, terrace - 0.05, edge.z - 0.13, r - l, 0.09, 0.32, 0.015)
    }
    for (const { left: l, right: r } of stairs) {
      f.use('stone', 0xd3cab6)
      for (let k = 0; k < count - 1; k++) {
        const top = terrace - rise * (k + 1)
        f.box(
          (l + r) / 2,
          0,
          edge.z + tread * (k + 0.5),
          r - l + (k === count - 2 ? 0.5 : 0),
          top,
          tread + 0.02,
          0.018,
        )
      }
      f.box((l + r) / 2, 0, edge.z - 0.2, r - l, terrace, 0.42, 0.018)
      // Low cheeks at either end of the flight.
      for (const x of [l - 0.2, r + 0.2]) f.box(x, 0, edge.z + 0.38, 0.4, terrace + 0.04, 1.05, 0.02)
    }
  })
  // The wall sinks into the slope at either end.
  f.use('stucco', 0xbdb7a8)
  for (const [from, s] of [
    [edge.left, -1],
    [edge.right, 1],
  ])
    for (let k = 0; k < 15; k++) {
      const [a, b] = [from + (s * slopes.run * k) / 15, from + (s * slopes.run * (k + 1)) / 15]
      const [p, q] = s > 0 ? [a, b] : [b, a]
      const y = (x: number) => level(x, edge.z - 0.01) - terrace
      f.quad([p, -terrace, edge.z], [q, -terrace, edge.z], [q, y(q), edge.z], [p, y(p), edge.z])
    }
  for (const { x, z, w, d } of planters) tub(f, x, z, w, d)
  // Plinth of Sarrabezolles' gilded Minerva, on a low step.
  f.use('stone', 0xd9d4c8)
  f.box(statue.x, 0, statue.z, 2 * statue.half, 0.12, 2 * statue.half, 0.015)
  f.box(statue.x, 0.12, statue.z, 0.62, 1.0, 0.62, 0.012)
  // A block of cement closes the corner before the right tub (A45607S).
  f.use('stone', 0xb9b3a3)
  f.box(13.55, 0, 17.0, 1.7, 0.32, 0.4, 0.016)
}
function cutFace(f: Form, l: number, r: number) {
  f.at(0, 0, edge.z, 0, () => cut(f, [l, 0, r, terrace - 0.05], [], 0, worn(9, 0), 0xcfc8b8))
}
// Glazed tiles in uneven greens, blues and fawns, two courses under a cement rim.
const tiles = [
  0x8f978a, 0x7c8b81, 0x6b8183, 0x9d9a89, 0x76877a, 0x878f86, 0x5f7780, 0xa09d8f, 0x6a7a6e, 0x91998f,
]
function tub(f: Form, x: number, z: number, w: number, d: number) {
  const top = 0.31
  f.use('stone', 0xb9b3a3)
  f.box(x, 0, z, w - 0.02, 0.22, d - 0.02)
  for (let k = 0; k < 4; k++) {
    const wide = k % 2 ? d : w,
      out = k % 2 ? w / 2 : d / 2
    f.at(x, 0, z, 90 * k, () => {
      const n = Math.round(wide / 0.116),
        s = wide / n
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 2; j++) {
          f.use('glaze', tiles[Math.floor(f.random() * tiles.length)], f.vary(0.13))
          f.box(
            -wide / 2 + (i + 0.5) * s,
            0.012 + j * 0.112,
            out - 0.006 + 0.002 * f.random(),
            s - 0.005,
            0.107,
            0.02,
            0.003,
          )
        }
      f.use('stone', 0xd6d1c3)
      f.box(0, 0.236, out - 0.1, wide + 0.05, top - 0.236, 0.24, 0.016)
    })
  }
  f.use('stone', 0x3b3127)
  f.box(x, 0.2, z, w - 0.3, 0.07, d - 0.3)
}

// Slatted teak, painted a dark blue: armchairs, square tables and a bench.
const blue = 0x20293a
function armchair(f: Form, x: number, z: number, bearing: number, w = 0.6) {
  f.at(x, 0, z, bearing, () => {
    f.use('wood', blue, f.vary(0.08))
    const [h, d] = [w / 2, 0.52]
    for (const s of [-1, 1]) {
      f.box(s * (h - 0.025), 0, d / 2 - 0.025, 0.05, 0.66, 0.05, 0.004)
      f.box(s * (h - 0.025), 0, -d / 2 + 0.025, 0.05, 0.88, 0.05, 0.004)
      f.box(s * (h - 0.025), 0.64, 0, 0.065, 0.03, d + 0.02, 0.005)
      f.box(s * (h - 0.025), 0.37, 0, 0.03, 0.06, d - 0.08, 0.003)
      f.box(s * (h - 0.025), 0.12, 0, 0.03, 0.04, d - 0.08, 0.003)
      for (const q of [-0.09, 0.09]) f.box(s * (h - 0.025), 0.42, q, 0.018, 0.22, 0.035)
    }
    f.box(0, 0.36, d / 2 - 0.03, w - 0.08, 0.07, 0.03, 0.003)
    for (let i = 0; i < 6; i++) f.box(0, 0.42, d / 2 - 0.05 - i * 0.082, w - 0.02, 0.022, 0.066, 0.004)
    f.box(0, 0.82, -d / 2 + 0.025, w, 0.06, 0.035, 0.005)
    f.box(0, 0.5, -d / 2 + 0.025, w - 0.06, 0.045, 0.03, 0.004)
    const n = Math.round(w / 0.1)
    for (let i = 1; i < n; i++) f.box(-h + (w * i) / n, 0.54, -d / 2 + 0.025, 0.045, 0.29, 0.018, 0.003)
  })
}
function table(f: Form, x: number, z: number, bearing: number, w = 0.82) {
  f.at(x, 0, z, bearing, () => {
    f.use('wood', blue, f.vary(0.08))
    for (const s of [-1, 1])
      for (const t of [-1, 1]) f.box(s * (w / 2 - 0.06), 0, t * (w / 2 - 0.06), 0.06, 0.7, 0.06, 0.004)
    for (let k = 0; k < 4; k++)
      f.at(0, 0, 0, 90 * k, () => {
        f.box(0, 0.62, w / 2 - 0.06, w - 0.16, 0.07, 0.03, 0.003)
        f.box(0, 0.16, w / 2 - 0.06, w - 0.16, 0.04, 0.03, 0.003)
      })
    const n = 8
    for (let i = 0; i < n; i++)
      f.box(-w / 2 + ((i + 0.5) * w) / n, 0.7, 0, w / n - 0.008, 0.026, w, 0.004)
  })
}
export const seats: readonly (readonly [x: number, z: number, turn: number])[] = [
  [-4.6, 13.0, 12],
  [-4.3, 10.7, 8],
  [2.45, 11.8, 5],
  [5.4, 10.7, -3],
  [-1.9, 14.6, -4],
]
function furniture(f: Form) {
  for (const [i, [x, z, turn]] of seats.entries()) {
    table(f, x, z, turn)
    const r = (a: number, d: number): [number, number] => {
      const t = ((a + turn) * Math.PI) / 180
      return [x - d * Math.sin(t), z + d * Math.cos(t)]
    }
    const some = [
      [0, 0.78],
      [90, 0.8],
      [180, 0.76],
      [270, 0.82],
    ].filter((_, k) => (k + i) % 4 !== 3 || i === 1)
    for (const [a, d] of some)
      armchair(
        f,
        ...r(a + 9 * (f.random() - 0.5), d + 0.1 * f.random()),
        a + turn + 180 + 14 * (f.random() - 0.5),
      )
  }
  armchair(f, 1.75, 9.2, 4, 1.3)
}

export function club(f = new Form(97)) {
  f.at(0, terrace, 0, 0, () => {
    for (let i = 0; i < 3; i++) bay(f, i)
    for (const s of [-1, 1]) endPier(f, s)
    crown(f)
    back(f)
    for (const s of [1, -1]) roomForm(f, s)
    grounds(f)
    furniture(f)
    hallForm(f)
  })
  return f
}
