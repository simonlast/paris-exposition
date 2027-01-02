import { paper } from '../../kit/paintings.ts'
import { dice, hedge } from '../../plants/gardens.ts'
import { grow, type Seedling } from '../../plants/bedding.ts'
import { heap } from '../../plants/flowerBeds.ts'
import { marbres } from '../../kit/signs/saintPons.ts'
import { Form, letters, relief, type XYZ } from '../cours/form.ts'
import { portico } from './villePlan.ts'

// The portico where the quarries of Saint-Pons, Hérault, showed their marble (R36 on plan VI), at
// the back of the Garden of the birds. A45606S looks along it from the west and gives the front,
// the marbles, the planters, the pots and the back wall as far as the fifth column. Its camera was
// solved on the columns and the wine kiosks; A45409S puts the capitals at the same height. The east
// end mirrors the west one, whose door, sign and planter the plate shows. The ends and the back are
// plain.
const { left, right, front, back, floor, ledge, head, top, doors, steps, planters, block, stands } =
  portico
const white = 0xdfdcd4
const buff = 0xdccfb8
const middle = (left + right) / 2
const deep = 0.46
type P = number[]
const rect = (l: number, r: number, b: number, t: number): P[] => [
  [l, b],
  [r, b],
  [r, t],
  [l, t],
]

// One picture holds six kinds of marble, 1.4 m square each (tools/saint_pons.py).
const kinds = {
  turquin: [0, 0],
  dark: [1, 0],
  rose: [2, 0],
  cream: [0, 1],
  brown: [1, 1],
  black: [2, 1],
} as const
type Kind = keyof typeof kinds
const span = 1.4
export function saintPonsMarble() {
  const r = dice(36, 60)
  const p: number[] = [],
    uv: number[] = [],
    index: number[] = []
  // A sheet of so many cells, cut from a place of its own in the picture of its kind.
  const sheet = (kind: Kind, w: number, h: number, nu: number, at: (u: number, v: number) => XYZ) => {
    const [cx, cy] = kinds[kind]
    const room = (long: number) => Math.max(0, span - 0.04 - long)
    const [ou, ov] = [0.02 + room(w) * r(), 0.02 + room(h) * r()]
    const n = p.length / 3
    for (let j = 0; j <= 1; j++)
      for (let i = 0; i <= nu; i++) {
        p.push(...at(i / nu, j))
        uv.push(
          (cx + (ou + (Math.min(w, span - 0.04) * i) / nu) / span) / 3,
          // The first row of kinds is the upper half, and v rises.
          (1 - cy + (ov + Math.min(h, span - 0.04) * j) / span) / 2,
        )
      }
    for (let i = 0; i < nu; i++) {
      const [a, b] = [n + i, n + i + nu + 1]
      index.push(a, a + 1, b + 1, a, b + 1, b)
    }
  }
  // Upright slabs facing the garden, no wider than a sawn plate.
  const facing = (kind: Kind, a: number, b: number, y0: number, y1: number, z: number, most = 1.3) => {
    const n = Math.ceil((b - a) / most)
    const w = (b - a) / n
    for (let k = 0; k < n; k++)
      sheet(kind, w, y1 - y0, 1, (u, v) => [a + w * (k + u) - 0.0015 * u, y0 + (y1 - y0) * v, z])
  }
  // The end of a block at x, seen from the west (`out` -1) or the east.
  const end = (kind: Kind, x: number, z0: number, z1: number, y0: number, y1: number, out: number) =>
    sheet(kind, z1 - z0, y1 - y0, 1, (u, v) => [
      x,
      y0 + (y1 - y0) * v,
      out < 0 ? z0 + (z1 - z0) * u : z1 - (z1 - z0) * u,
    ])
  const lie = (kind: Kind, a: number, b: number, z0: number, z1: number, y: number) => {
    const n = Math.ceil((b - a) / 1.3)
    const w = (b - a) / n
    for (let k = 0; k < n; k++)
      sheet(kind, w, z1 - z0, 1, (u, v) => [a + w * (k + u), y, z1 - (z1 - z0) * v])
  }
  const e = 0.004
  // Low wall under the columns.
  const [l0, l1] = [stands[0] - 0.32, stands[7] + 0.32]
  facing('rose', l0, l1, floor, ledge, front + 0.14 + e)
  end('rose', l0 - e, front - 0.3, front + 0.14, floor, ledge, -1)
  end('rose', l1 + e, front - 0.3, front + 0.14, floor, ledge, 1)
  lie('rose', l0, l1, front - 0.4, front + 0.145, ledge + e)
  for (const [a, b] of planters) {
    facing('cream', a, b, 0, 0.92, front + 1 + e)
    end('brown', a - e, front + 0.14, front + 1, 0, 0.92, -1)
    end('brown', b + e, front + 0.14, front + 1, 0, 0.92, 1)
  }
  for (const [a, b] of doors) {
    // Two sawn slabs with a joint between them.
    facing('brown', a, b, 3.92, 4.9, front - 0.08 + e, 0.5)
    // Skirting and a hanging slab in the lobby behind each door.
    facing('black', a - 0.5, b + 0.9, floor, floor + 0.27, back + 0.27)
  }
  facing('black', doors[0][1] + 0.9, doors[1][0] - 0.5, floor, floor + 0.27, back + 0.27)
  // Slabs on the back wall, 2.1 m apart. The fourth is as tall as a door and has a white frame.
  for (let k = 0; k < 8; k++) {
    const x = slabs + 2.1 * k
    if (k === 3) facing('dark', x - 0.8, x + 0.8, floor, 4.31, back + 0.27, 0.81)
    else facing(k % 4 === 2 ? 'turquin' : 'dark', x - 0.38, x + 0.38, 2.07, 3.73, back + 0.29)
  }
  // Shafts. The first and the last stand against the pier and are square.
  const round = (x: number, z: number, y0: number, rr: number) =>
    sheet('turquin', 2 * Math.PI * rr, high(y0), 28, (u, v) => {
      const a = 2 * Math.PI * u
      const q = rr * (1 - 0.06 * v)
      return [x + q * Math.sin(a), y0 + 0.18 + high(y0) * v, z + q * Math.cos(a)]
    })
  for (const [k, x] of stands.entries())
    if (k % 7) round(x, axis, ledge, 0.148)
    else {
      const [y0, y1] = [ledge + 0.18, head - 0.24]
      facing('turquin', x - 0.145, x + 0.145, y0, y1, axis + 0.145)
      end('turquin', x - 0.145, axis - 0.145, axis + 0.145, y0, y1, -1)
      end('turquin', x + 0.145, axis - 0.145, axis + 0.145, y0, y1, 1)
    }
  for (const x of corners) round(x, axis + 0.02, ledge, 0.13)
  paper('saint-pons', p, uv, index, { tone: 0x6e6c6a, glaze: true })
}
const slabs = 46.2
const axis = front - 0.13
const corners = [left + 0.17, right - 0.17]
const high = (foot: number) => head - 0.24 - foot - 0.18

export function saintPons() {
  const f = new Form(36)
  f.use('gypsum', white, 0.96)
  f.box(middle, 0, (back + front) / 2 + 0.06, right - left, floor, front - back + 0.12, 0.015)
  f.use('stone', 0xb3aa9b)
  f.box(middle, floor, (front + back) / 2, right - left - 0.5, 0.008, front - back - 0.5)
  wall(f)
  for (const [k, x] of stands.entries())
    f.at(x, ledge, axis, 0, () => order(f, k % 7 ? 0.148 : 0.145, !(k % 7)))
  for (const x of corners) {
    f.use('gypsum', white)
    f.box(x, 0, axis + 0.02, 0.44, ledge, 0.44, 0.01)
    f.at(x, ledge, axis + 0.02, 0, () => order(f, 0.13, false))
  }
  // The low wall, faced with marble.
  f.use('stone', 0x9d8f86)
  f.box(
    (stands[0] + stands[7]) / 2,
    floor,
    front - 0.13,
    stands[7] - stands[0] + 0.64,
    ledge - floor,
    0.54,
  )
  // Planters of thin slabs, open at the top.
  for (const [a, b] of planters) {
    f.use('stone', 0xd2cab6)
    f.box((a + b) / 2, 0, front + 0.96, b - a, 0.92, 0.08, 0.004)
    for (const x of [a + 0.04, b - 0.04]) f.box(x, 0, front + 0.57, 0.08, 0.92, 0.86, 0.004)
    f.use('mud', 0x3a2f24)
    f.box((a + b) / 2, 0, front + 0.55, b - a - 0.1, 0.84, 0.8)
  }
  // A block of two courses beside the gap in the middle.
  f.use('gypsum', white)
  f.box((block[0] + block[1]) / 2, 0, front + 0.57, block[1] - block[0], 0.49, 0.86, 0.006)
  f.box((block[0] + block[1]) / 2, 0.494, front + 0.57, block[1] - block[0], 0.49, 0.86, 0.006)
  flights(f)
  for (const { x, big } of pots()) f.at(x, ledge + 0.004, axis, 0, () => (big ? jar(f) : bucket(f)))
  roof(f)
  return f
}

// Six steps down from each door between its planters, with a round nosing.
function flights(f: Form) {
  for (const [a, b] of [
    [steps.from, planters[1][0]],
    [planters[2][1], 2 * middle - steps.from],
  ]) {
    f.use('gypsum', white)
    for (let k = 0; k < 6; k++) {
      const y = floor - (floor * k) / 6
      const z = front + 0.13 + steps.tread * k
      if (k) f.box((a + b) / 2, 0, (front + z) / 2, b - a, y - 0.05, z - front - 0.02)
      f.box((a + b) / 2, y - 0.05, (front + z) / 2, b - a, 0.05, z - front, 0.014)
    }
  }
}

function wall(f: Form) {
  // Seven arches stand on the capitals over a n block with a ledge, a step wider above.
  const low = 0.205,
    wide = 0.25,
    lip = 3.62,
    spring = 4.0,
    rise = 0.93,
    pier = deep - 0.05,
    face = deep + 0.03,
    eave = top - 0.105
  const arch = (l: number, r: number, more = 0): P[] => {
    const [c, half] = [(l + r) / 2, (r - l) / 2 - wide + more]
    const up = (rise * (r - l)) / 2.16 + more
    const off = Math.max(0.001, (up * up - half * half) / (2 * half))
    const turn = Math.acos(off / (half + off))
    const bow = (e: number) =>
      Array.from({ length: 16 }, (_, k): P => {
        const a = (turn * (k + 1)) / 16
        return [c + e * ((half + off) * Math.cos(a) - off), spring + (half + off) * Math.sin(a)]
      })
    return [[c + half, spring], ...bow(1), ...bow(-1).slice(0, -1).reverse(), [c - half, spring]]
  }
  // The first and the last run straight down beside the pier, so they are wider and higher.
  const ends = (i: number): [number, number] => [
    stands[i] - (i ? 0 : wide - 0.16),
    stands[i + 1] + (i === 6 ? wide - 0.16 : 0),
  ]
  const holes = stands.slice(1).map((_, i): P[] => {
    const [l, r] = ends(i)
    const jamb: P[] = [
      [low, head],
      [low, lip],
      [wide - 0.012, lip + 0.025],
      [wide, lip + 0.05],
    ]
    return [
      ...jamb.map(([w, y]): P => [r - (i === 6 ? wide : w), y]),
      ...arch(l, r),
      ...jamb.map(([w, y]): P => [l + (i ? w : wide), y]).reverse(),
    ]
  })
  const doorway = ([a, b]: readonly [number, number]): P[] => [
    [a, head],
    [a, 3.32],
    [b, 3.32],
    [b, head],
  ]
  f.at(0, 0, front - deep, 0, () => {
    f.use('gypsum', white)
    // The arcade stands a little before the piers with the doors.
    const [bay, bayEnd] = [stands[0] - 0.21, stands[7] + 0.21]
    f.slab(
      [
        [bay, head],
        ...holes.flatMap((o) => [...o].reverse()),
        [bayEnd, head],
        [bayEnd, top],
        [bay, top],
      ],
      0,
      face,
      [],
      true,
    )
    for (const [k, [a, b]] of [
      [left, bay],
      [bayEnd, right],
    ].entries())
      f.slab(
        [[a, head], ...doorway(doors[k]), [b, head], [b, top], [a, top]],
        0,
        pier,
        [rect(doors[k][0], doors[k][1], 3.92, 4.9)],
        true,
      )
    for (const [a, b] of [
      [left, doors[0][0]],
      [doors[0][1], stands[0] - 0.21],
      [stands[7] + 0.21, doors[1][0]],
      [doors[1][1], right],
    ])
      f.slab(rect(a, b, floor, head), 0, pier, [], true)
    // Behind the sunk square.
    for (const [a, b] of doors) f.box((a + b) / 2, 3.9, pier - 0.06, b - a + 0.04, 1.02, 0.06)
    // Three low steps of plaster under the roof, over the doors too. They reach 20, 36 and 53 cm
    // out, read on the soffit of A45606S laid flat.
    for (const [k, out] of [0.53, 0.36, 0.2].entries())
      f.box(
        middle,
        eave + 0.052 + 0.014 * (2 - k),
        face + out / 2 - 0.05,
        right - left,
        0.075,
        out + 0.1,
        0.006,
      )
    // Thin lines: two over every capital, and round every arch a bow in three parts. From the
    // ends of the outer ones a line runs up to the eave.
    f.use('gypsum', white, 0.88)
    for (const x of stands)
      for (const e of [-1, 1])
        f.box(x + 0.042 * e, head + 0.9, face, 0.01, eave - head - 0.9, 0.01, 0.002)
    for (let i = 0; i < 7; i++) {
      const bow = arch(...ends(i), 0.12)
      const crown = arch(...ends(i), 0.15)
      const line = (list: P[]) =>
        f.tube(
          list.map(([x, y]): XYZ => [x, y, face]),
          0.006,
          5,
        )
      line(crown.slice(12, 21))
      for (const part of [bow.slice(4, 11), bow.slice(22, 29).reverse()]) {
        line(part)
        const [x, y] = part[6]
        f.box(x, y, face, 0.01, eave - y, 0.01, 0.002)
      }
    }
    // Painted letters over the doors.
    for (const [a, b] of doors) {
      const x = (a + b) / 2
      f.use('stucco', 0x8c8262)
      f.at(x, 0, 0, 0, () => relief(f, marbres(), pier, 0.004))
      letters(f, 'HERAULT', x + 0.01, 3.362, pier, 0.34, 0.055, 0.0072, 0.004)
      for (const e of [-1, 1])
        f.tube(
          [-1, -0.5, 0, 0.5, 1].map((t): XYZ => [
            x + 0.01 + e * (0.2 - 0.018 * t * t),
            3.388 + 0.036 * t,
            pier,
          ]),
          0.0035,
          4,
        )
    }
  })
  // Ends, back and the buff wall inside.
  f.use('gypsum', white)
  for (const x of [left + 0.14, right - 0.14])
    f.box(x, floor, (front - deep + back) / 2, 0.28, top - floor, front - deep - back, 0.004)
  f.box(middle, 0, back + 0.1, right - left, top, 0.2, 0.004)
  f.use('gypsum', buff)
  f.box(middle, floor, back + 0.23, right - left - 0.56, top - floor, 0.06)
  for (const x of [left + 0.3, right - 0.3])
    f.box(x, floor, (front - deep + back) / 2, 0.04, top - floor, front - deep - back)
  // The white frame of the tallest slab.
  f.use('gypsum', white)
  const x = slabs + 2.1 * 3
  f.at(0, 0, back + 0.25, 0, () =>
    f.slab(rect(x - 1.1, x + 1.1, floor, 4.63), 0, 0.09, [rect(x - 0.8, x + 0.8, floor + 0.001, 4.31)]),
  )
}

// Moulded base and carved capital of white stone: a square lid on four hanging lobes, with swags of
// three cords between them.
function order(f: Form, r: number, square: boolean) {
  f.use('gypsum', white)
  f.box(0, 0, 0, 0.44, 0.085, 0.44, 0.008)
  if (square) {
    f.box(0, 0.085, 0, 2.5 * r, 0.05, 2.5 * r, 0.02)
    f.box(0, 0.135, 0, 2.25 * r, 0.045, 2.25 * r, 0.015)
    f.use('stone', 0x7f8086)
    f.box(0, 0.18, 0, 2 * r - 0.004, high(ledge), 2 * r - 0.004)
  } else {
    f.lathe(
      0,
      0,
      [
        [0.085, r * 1.36],
        [0.105, r * 1.42],
        [0.125, r * 1.36],
        [0.137, r * 1.2],
        [0.155, r * 1.2],
        [0.168, r * 1.16],
        [0.18, r * 1.03],
      ],
      32,
    )
    f.use('stone', 0x7f8086)
    f.lathe(
      0,
      0,
      [
        [0.17, r - 0.003],
        [0.18 + high(ledge), r * 0.94 - 0.003],
      ],
      28,
    )
  }
  f.use('gypsum', white, 1.02)
  const y = 0.18 + high(ledge)
  const w = 0.195
  f.box(0, y + 0.205, 0, 2 * w + 0.02, 0.035, 2 * w + 0.02, 0.008)
  f.lathe(
    0,
    0,
    [
      [y - 0.004, r * 0.98],
      [y + 0.03, r * 1.12],
      [y + 0.12, w * 1.0],
      [y + 0.21, w * 1.08],
    ],
    28,
  )
  for (let k = 0; k < 4; k++)
    f.at(0, 0, 0, 90 * k, () => {
      const c = w - 0.03
      // A n stalk that swells into a heavy bunch below the bell, ribbed on the slant.
      const drop = [
        [0.006, 0.2, 0.022],
        [0.012, 0.165, 0.026],
        [0.01, 0.12, 0.034],
        [0.006, 0.075, 0.05],
        [0.002, 0.03, 0.06],
        [-0.004, -0.01, 0.05],
        [-0.01, -0.035, 0.02],
      ]
      const limb = (t: number) => {
        const i = Math.min(5, Math.floor(6 * t)),
          k = 6 * t - i
        return drop[i].map((v, j) => v + k * (drop[i + 1][j] - v))
      }
      f.tube(
        drop.map(([out, up]): XYZ => [c + out, y + up, c + out]),
        (t) => limb(t)[2],
        16,
      )
      for (let n = 0; n < 7; n++)
        f.tube(
          Array.from({ length: 9 }, (_, i): XYZ => {
            const [out, up, r] = limb(0.3 + 0.65 * (i / 8))
            const a = Math.PI * (0.25 + (n - 3) * 0.2 + 0.16 * (i / 8 - 0.5))
            return [c + out + r * Math.cos(a), y + up, c + out + r * Math.sin(a)]
          }),
          (t) => 0.0075 * (0.5 + 0.5 * Math.sin(Math.PI * t)),
          6,
        )
      // Two small curls where the stalk leaves the lid.
      for (const e of [0, 1])
        f.tube(
          Array.from({ length: 9 }, (_, i): XYZ => {
            const a = (i / 8) * 1.6 * Math.PI,
              r = 0.024 * (1 - 0.07 * i)
            const u = c - 0.028 - r * Math.sin(a),
              v = w + 0.004
            return [e ? u : v, y + 0.176 + r * Math.cos(a), e ? v : u]
          }),
          0.008,
          6,
        )
      // Six fine cords hang from corner to corner, close upon the bell.
      for (const sag of [0.045, 0.067, 0.089, 0.111, 0.133, 0.155])
        f.tube(
          Array.from({ length: 13 }, (_, j): XYZ => {
            const t = j / 6 - 1,
              u = 0.128 * t,
              v = 0.2 - sag * (1 - t * t)
            const bell =
              v > 0.12
                ? w * (1 + (0.08 * (v - 0.12)) / 0.09)
                : r * 1.12 + ((w - r * 1.12) * (v - 0.03)) / 0.09
            return [u, y + v, Math.sqrt(bell * bell - u * u) + 0.002]
          }),
          0.0095,
          6,
        )
    })
}

// Every other arch holds a great jar between two dark pots, the others four dark pots.
export const pots = () =>
  stands.slice(1).flatMap((r, i) => {
    const [l, c] = [stands[i], (stands[i] + r) / 2]
    return i % 2
      ? [0.21, 0.43, 0.62, 0.82].map((t) => ({ x: l + (r - l) * t, big: false }))
      : [
          { x: c - 0.62, big: false },
          { x: c, big: true },
          { x: c + 0.62, big: false },
        ]
  })
function jar(f: Form) {
  f.use('stucco', 0x9f9080, f.vary(0.05))
  f.lathe(
    0,
    0,
    [
      [0, 0],
      [0, 0.2],
      [0.03, 0.215],
      [0.2, 0.31],
      [0.38, 0.375],
      [0.5, 0.39],
      [0.56, 0.385],
      [0.58, 0.4],
      [0.6, 0.43],
      [0.65, 0.435],
      [0.665, 0.42],
      [0.66, 0.375],
      [0.6, 0.35],
    ],
    40,
  )
  // A cord hung in waves under the rim.
  f.tube(
    Array.from({ length: 65 }, (_, i): XYZ => {
      const a = (i / 64) * 2 * Math.PI
      const y = 0.53 - 0.045 * Math.abs(Math.cos(4 * a))
      return [0.392 * Math.cos(a), y, 0.392 * Math.sin(a)]
    }),
    0.013,
    6,
  )
  f.use('mud', 0x32291f)
  f.lathe(
    0,
    0,
    [
      [0.61, 0.36],
      [0.63, 0],
    ],
    20,
  )
}
function bucket(f: Form) {
  f.use('glaze', 0x3f4648, f.vary(0.12))
  f.lathe(
    0,
    0,
    [
      [0, 0],
      [0, 0.115],
      [0.015, 0.122],
      [0.26, 0.15],
      [0.265, 0.163],
      [0.3, 0.166],
      [0.305, 0.15],
      [0.27, 0.14],
    ],
    28,
  )
  f.use('mud', 0x32291f)
  f.lathe(
    0,
    0,
    [
      [0.275, 0.145],
      [0.285, 0],
    ],
    14,
  )
}

// A thin roof far out over the garden, its underside rising a little to a n lip.
function roof(f: Form) {
  const [z0, z1, y1] = [front, front + 2.05, top + 0.18]
  f.use('gypsum', white)
  const l = left - 0.06,
    r = right + 0.06
  f.quad([l, y1, z1], [l, top, z0], [r, top, z0], [r, y1, z1])
  f.box(middle, top, (z0 + back) / 2 - 0.05, r - l, 0.08, z0 - back + 0.1)
  f.quad([l, y1, z1], [r, y1, z1], [r, y1 + 0.085, z1], [l, y1 + 0.085, z1])
  const crest = y1 + 0.085
  for (const [x, e] of [
    [l, -1],
    [r, 1],
  ]) {
    const q: XYZ[] = [
      [x, top, back - 0.1],
      [x, top, z0],
      [x, y1, z1],
      [x, crest, z1],
      [x, crest, back - 0.1],
    ]
    for (let i = 2; i < q.length; i++)
      if (e < 0) f.tri(q[0], q[i - 1], q[i])
      else f.tri(q[0], q[i], q[i - 1])
  }
  f.use('zinc', 0x6d6e6b)
  f.box(middle, crest, (z1 + back - 0.1) / 2, r - l + 0.03, 0.025, z1 - back + 0.13, 0.005)
}

type Bedded =
  'pelargonium' | 'foliage' | 'ivyGeranium' | 'ivyGreen' | 'petunia' | 'petuniaLate' | 'trailer'
export function saintPonsPlants() {
  const r = dice(36, 7)
  const spots: Record<Bedded, Seedling[]> = {
    pelargonium: [],
    foliage: [],
    ivyGeranium: [],
    ivyGreen: [],
    petunia: [],
    petuniaLate: [],
    trailer: [],
  }
  const red = [0x9c3a2a, 0xa8452f, 0x8f3426],
    pink = [0xd9b3ab, 0xe2c6bd, 0xcf9f98]
  const any = (list: number[]) => list[Math.floor(list.length * r())]
  for (const { x, big } of pots()) {
    const y = ledge + (big ? 0.62 : 0.28)
    const wide = big ? 0.32 : 0.1
    const n = big ? 19 : 5
    for (let i = 0; i < n; i++) {
      const a = 2.39996 * i + r(),
        q = wide * Math.sqrt((i + 0.4) / n)
      // Leaves outnumber the heads, most of all round the rim.
      spots[i % 5 < 2 || (big && i > 11) ? 'foliage' : 'pelargonium'].push({
        x: x + q * Math.cos(a),
        y,
        z: axis + q * Math.sin(a),
        size: big ? 1.05 + 0.3 * r() : 0.75 + 0.25 * r(),
        height: big ? 1.05 + 0.35 * r() : 0.85 + 0.35 * r(),
        turn: 6.3 * r(),
        colour: any(big ? red : pink),
      })
    }
    // What hangs over the rims.
    for (let i = 0; i < (big ? 15 : 4); i++) {
      const a = (big ? 0.42 : 1.6) * i + r()
      const q = big ? 0.37 : 0.12
      spots.ivyGeranium.push({
        x: x + q * Math.cos(a),
        y: y + 0.02,
        z: axis + q * Math.sin(a),
        size: big ? 0.85 + 0.45 * r() : 0.55 + 0.25 * r(),
        turn: 6.3 * r(),
        colour: any(pink),
      })
    }
  }
  // The planters are a loose mass of leaves that leans over the rim, with a few small white and
  // violet flowers above it.
  const violet = [0xe6e0de, 0xded6dc, 0x8d86ab, 0xa29cbc]
  for (const [a, b] of planters) {
    const n = Math.round((b - a) / 0.2)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 4; j++) {
        const x = a + 0.1 + ((b - a - 0.2) * (i + 0.2 + 0.6 * r())) / n
        const z = front + 0.22 + 0.2 * (j + 0.2 + 0.6 * r())
        const flower = r()
        spots[flower < 0.05 ? 'petunia' : flower < 0.72 ? 'petuniaLate' : 'ivyGreen'].push({
          x,
          y: 0.83,
          z,
          size: (flower < 0.05 ? 0.45 : 0.8) + 0.3 * r(),
          height: 0.9 + 0.6 * r(),
          turn: 6.3 * r(),
          colour: any(violet),
        })
        if (j === 3 && r() < 0.7)
          spots[r() < 0.5 ? 'trailer' : 'ivyGreen'].push({
            x,
            y: 0.88,
            z: front + 0.95,
            size: 0.6 + 0.3 * r(),
            turn: 6.3 * r(),
          })
      }
  }
  for (const [kind, list] of Object.entries(spots))
    if (list.length) grow(kind as keyof typeof spots, list)
  // Clipped box along the foot of the planters.
  for (const [a, b] of [
    [planters[1][0] + 0.3, block[1] - 0.15],
    [planters[2][0] + 0.05, planters[2][1]],
  ])
    hedge((a + b) / 2, front + 1.17, b - a, 0.3, 0.25, 0, 0.3, 'dwarfBox')
  // Loose leaves in the outer planters.
  for (const [a, b] of [planters[0], planters[3]])
    heap('lowLeaves', (a + b) / 2, front + 0.55, b - a - 0.1, 0.7, { y: 0.84, tall: 1.6, step: 0.15 })
}
