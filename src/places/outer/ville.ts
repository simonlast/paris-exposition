import { worn } from '../../renderer/worn.ts'
import { ShapeUtils, Vector2, Vector3 } from 'three'
import { Form, type XYZ } from '../cours/form.ts'
import { heap } from '../../plants/flowerBeds.ts'
import { grow } from '../../plants/bedding.ts'
import { addJet } from '../../renderer/jets.ts'
import { bush, dice, hedge, shorn } from '../../plants/gardens.ts'
import { group, placement } from '../../kit/kit.ts'
import { paper } from '../../kit/paintings.ts'
import { chair } from './alsace.ts'
import { grille, iron, portalDoor } from './villeIron.ts'
import {
  attic,
  low,
  beds,
  door,
  eave,
  fountain,
  front,
  level,
  near,
  opening,
  outline,
  portal,
  urns,
  type Point,
  villeRise,
} from './villePlan.ts'

// The Pavillon de la Ville de Paris. White stone, a band of veined yellow marble under the
// eave, eight-cornered openings with grilles by Baguès, and two great vases of blue-grey
// stoneware by Gentil and Bourdet beside a portal three storeys high. A45409S, A45410S,
// A47657S and A47658S in colour; the ministry's 00159085 and 00159086. The carved figures
// rest with the others: their panels are left plain.
const white = 0xd6cfc0
type P = number[]
const rect = (l: number, r: number, b: number, t: number): P[] => [
  [l, b],
  [r, b],
  [r, t],
  [l, t],
]
// An opening with cut corners at the head. `out` widens it.
const eight = (c: number, half: number, low: number, head: number, cut: number, out = 0): P[] => {
  const k = out * 0.4142
  return [
    [c - half - out, low],
    [c + half + out, low],
    [c + half + out, head - cut + k],
    [c + half - cut + k, head + out],
    [c - half + cut - k, head + out],
    [c - half - out, head - cut + k],
  ]
}

// A moulding along a wall that starts at 0. Each point is [out, height]. `turn` says how far it
// runs on or stops short at either end, as the tangent of half the angle of the corner.
function run(
  f: Form,
  from: number,
  to: number,
  [a, b]: readonly [number, number],
  profile: readonly (readonly [number, number])[],
  caps = true,
) {
  for (let i = 1; i < profile.length; i++) {
    const [[o, y], [O, Y]] = [profile[i - 1], profile[i]]
    f.quad([from - a * o, y, o], [to + b * o, y, o], [to + b * O, Y, O], [from - a * O, Y, O])
  }
  if (!caps) return
  const shape = profile.map(([o, y]) => new Vector2(o, y))
  for (const t of ShapeUtils.triangulateShape(shape, [])) {
    const p = (i: number, x: number, k: number): XYZ => [
      x + k * profile[i][0],
      profile[i][1],
      profile[i][0],
    ]
    if (!a) f.tri(p(t[2], from, 0), p(t[1], from, 0), p(t[0], from, 0))
    if (!b) f.tri(p(t[0], to, 0), p(t[1], to, 0), p(t[2], to, 0))
  }
}
type Wall = {
  a: Point
  b: Point
  long: number
  bearing: number
  ends: [number, number]
  windows: number[]
  bays: (readonly [number, number])[]
  reliefs: number[]
  steps: boolean
  plain: boolean
  // The cut corners of the east end, whose doors stand open in A45409S and A45410S.
  open?: 'south' | 'north'
  // The east end, where the garden rises to its doors.
  garden: boolean
}
// The walls in order, each seen from outside from left to right.
function walls(): Wall[] {
  const bearing = (p: Point, q: Point) => (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI
  // The outline runs from the back of the west end round the front to the back of the east end.
  const loop = outline
  const n = loop.length
  const turn = (i: number) => {
    const [p, q, r] = [loop[(i + n - 1) % n], loop[i % n], loop[(i + 1) % n]]
    const t = ((bearing(q, r) - bearing(p, q) + 540) % 360) - 180
    return Math.tan((-t * Math.PI) / 360)
  }
  return loop.map((a, i): Wall => {
    const b = loop[(i + 1) % n]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const w: Wall = {
      a,
      b,
      long,
      bearing: bearing(a, b),
      ends: [turn(i), turn(i + 1)],
      windows: [],
      bays: [],
      reliefs: [],
      steps: false,
      plain: false,
      garden: a[0] > 30 && b[0] > 30,
    }
    if (long > 60) w.plain = true
    else if (long > 20) {
      const s = a[0] < 0 ? -1 : 1
      const at = (x: number) => s * x - a[0]
      w.windows = front.windows.map(at)
      w.reliefs = front.reliefs.map(at)
      w.bays = front.bays.map(([p, q]) => (s < 0 ? [at(q), at(p)] : [at(p), at(q)]) as [number, number])
    } else if (long > 3.9 && Math.abs(a[0]) > 30) {
      w.windows = [long / 2]
      w.steps = Math.abs(a[0] - b[0]) < 0.1
      if (w.garden && !w.steps) w.open = a[1] > -6 ? 'south' : 'north'
    }
    return w
  })
}
// Portal and splays: the wall of index 9 to 9 runs across the portal, which has its own front.
const isPortal = (w: Wall) => Math.abs(w.a[0]) < 6 && Math.abs(w.b[0]) < 6
// What is left of [from, to] beside the gaps.
function between(from: number, to: number, gaps: (readonly [number, number])[]) {
  const out: [number, number][] = []
  let at = from
  for (const [a, b] of [...gaps].sort((p, q) => p[0] - q[0])) {
    if (a > at + 0.02) out.push([at, a])
    at = Math.max(at, b)
  }
  if (to > at + 0.02) out.push([at, to])
  return out
}
const surround = 0.6

export function ville() {
  const f = new Form(38)
  for (const w of walls()) if (!isPortal(w)) f.at(w.a[0], 0, w.a[1], w.bearing, () => side(f, w))
  roofs(f)
  gate(f)
  for (const [x, z] of urns) f.at(x, 0, z, 0, () => urn(f))
  f.at(fountain.x, 0, fountain.z, 0, () => basin(f))
  // Folding chairs, as A47657S has them.
  for (const [x, z, t] of [
    [-3.95, 3.1, 175],
    [-3.3, 3.15, 188],
    [-5.3, 3.0, 160],
    [6.6, 3.2, 200],
    [-5.1, 22.2, 178],
    [-3.75, 22.0, 183],
    [-7.6, 22.3, 170],
    [3.0, 21.6, 60],
    [3.45, 22.0, 40],
    [4.15, 21.9, 8],
    [5.0, 22.0, -4],
    [5.9, 21.8, 5],
    [6.5, 22.3, -12],
  ])
    chair(f, x, z, t, 0xc3ad80)
  return f
}

function side(f: Form, w: Wall) {
  const { long, ends, windows, bays, reliefs } = w
  const hole = (c: number, out = 0) => eight(c, opening.half, level.sill, opening.head, opening.cut, out)
  const niche = (c: number) => rect(c - 0.69, c + 0.69, 2.2, 5.1)
  f.use('limewash', white)
  // Openings keep a finger's breadth to the outline.
  f.slab(rect(0, long, 0, eave + 0.05), -0.4, 0.4, [
    ...windows.map((c) => hole(c)),
    ...reliefs.map(niche),
  ])
  for (const c of reliefs) {
    f.use('limewash', white, 0.95)
    f.slab(
      niche(c).map(([x, y]) => [x + (x > c ? 0.02 : -0.02), y]),
      -0.09,
      0.02,
    )
    f.use('limewash', white, 1.03)
    f.slab(rect(c - 0.76, c + 0.76, 2.13, 5.17), 0, 0.03, [niche(c)])
  }
  const zones = windows.map((c): [number, number] => [
    c - opening.half - surround,
    c + opening.half + surround,
  ])
  f.use('limewash', white, 0.99)
  for (const [a, b] of between(0, long, zones))
    run(
      f,
      a,
      b,
      [a === 0 ? ends[0] : 0, b === long ? ends[1] : 0],
      [
        [0.09, 0],
        [0.09, level.plinth - 0.12],
        [0.06, level.plinth - 0.05],
        [0.02, level.plinth],
        [0, level.plinth],
      ],
    )
  for (const [a, b] of between(0, long, [...zones, ...bays]))
    run(
      f,
      a,
      b,
      [a === 0 ? ends[0] : 0, b === long ? ends[1] : 0],
      [
        [0, 4.84],
        [0.055, 4.87],
        [0.055, 4.95],
        [0.025, 4.97],
        [0.025, 5.3],
        [0.08, 5.36],
        [0.08, 5.43],
        [0.03, 5.46],
        [0, 5.46],
      ],
    )
  // The plain bays stand forward by the thickness of the marble, with a groove at either edge.
  for (const [a, b] of bays)
    for (const x of [a + 0.06, b - 0.06])
      if (x > 0.2 && x < long - 0.2) {
        f.box(x, level.plinth, 0.012, 0.1, eave - level.plinth, 0.05, 0.008)
        f.box(
          x + (x < (a + b) / 2 ? 0.14 : -0.14),
          level.plinth,
          0.004,
          0.06,
          eave - level.plinth,
          0.03,
          0.006,
        )
      }
  cornice(f, 0, long, ends, eave)
  for (const c of windows) f.at(c, 0, 0, 0, () => window_(f, w, long < 20))
  // The narrow walls beside the cut corners have none.
  if (!w.plain && long > 3)
    for (const [a, b] of marble(w))
      for (const x of [a + 0.42, b - 0.42])
        if (b - a > 1 || x < (a + b) / 2) f.at(x, 6.65, 0.02, 0, () => tile(f))
  // A low wall on the roof, set back a little. It is lower over the cut corners of the ends.
  const cut = long > 3 && long < 6
  const crest = cut ? low.wall : attic
  f.use('limewash', white, 1.02)
  run(
    f,
    0,
    long,
    ends,
    [
      [-0.12, eave + 0.2],
      [-0.12, crest - 0.06],
      [-0.08, crest - 0.05],
      [-0.08, crest],
      [-0.42, crest],
      [-0.42, eave + 0.2],
    ],
    false,
  )
  if (cut)
    for (const x of [0.35, long - 0.35])
      f.box(x, crest - 0.05, -0.26, 0.95, low.block - crest + 0.05, 0.42, 0.015)
}
// The marble shows between the openings, clear of the bays. Pairs of its ends at the wall.
function marble({ long, windows, bays }: Wall) {
  return between(0, long, [
    ...windows.map((c): [number, number] => [c - opening.half - surround, c + opening.half + surround]),
    ...bays,
  ])
}
// Slab, two fillets and a row of dentils in shade.
function cornice(
  f: Form,
  from: number,
  to: number,
  ends: readonly [number, number],
  y: number,
  out = 0.78,
) {
  f.use('limewash', white, 1.02)
  run(
    f,
    from,
    to,
    ends,
    [
      [0, y - 0.16],
      [0.06, y - 0.14],
      [0.06, y - 0.06],
      [0.14, y - 0.03],
      [0.14, y + 0.02],
      [out - 0.06, y + 0.05],
      [out - 0.05, y + 0.03],
      [out, y + 0.03],
      [out, y + 0.2],
      [out - 0.02, y + 0.22],
      [-0.2, y + 0.26],
    ],
    false,
  )
  const [a, b] = [from - ends[0] * 0.14 + 0.06, to + ends[1] * 0.14 - 0.06]
  const n = Math.max(1, Math.round((b - a) / 0.13))
  f.use('limewash', white, 0.97)
  for (let i = 0; i < n; i++)
    f.box(a + ((i + 0.5) * (b - a)) / n, y - 0.045, 0.175, 0.07, 0.075, 0.075, 0.006)
}

function window_(f: Form, { steps, open, garden }: Wall, end: boolean) {
  const { half, head, cut } = opening
  const inner = eight(0, half, level.sill, head, cut)
  // Two flat bands round the head, the outer one broad.
  f.use('limewash', white, 1.03)
  const ringOf = (o: number, i: number, z: number) => {
    const [a, b] = [eight(0, half, 4.86, head, cut, o), eight(0, half, 4.86, head, cut, i)]
    // Open at the foot: outer line one way, inner line back.
    f.slab([a[1], a[2], a[3], a[4], a[5], a[0], b[0], b[5], b[4], b[3], b[2], b[1]], 0, z)
  }
  ringOf(surround, 0.12, 0.1)
  ringOf(0.12, 0.004, 0.05)
  for (const e of [-1, 1]) {
    const [l, r] = [half + 0.004, half + surround]
    const x = (e * (l + r)) / 2
    f.use('limewash', white, 1.01)
    // Pier: foot, five flutes and a block of flowers.
    f.box(x, 0, 0.06, r - l + 0.08, level.plinth - 0.12, 0.24, 0.02)
    f.box(x, level.plinth - 0.12, 0.05, r - l + 0.03, 0.12, 0.17, 0.03)
    f.box(e * (half + 0.06), level.plinth, 0.02, 0.11, 4.86 - level.plinth, 0.07, 0.006)
    f.box(e * (r - 0.06), level.plinth, 0.03, 0.12, 4.86 - level.plinth, 0.1, 0.008)
    for (let i = 0; i < 5; i++)
      f.box(e * (half + 0.155 + 0.072 * i), level.plinth, 0.034, 0.06, 4.36 - level.plinth, 0.06, 0.016)
    // The grooves between them are a finger deep.
    f.box(e * (half + 0.3), level.plinth, 0.02, 0.36, 4.36 - level.plinth, 0.056)
    f.box(e * (half + 0.3), 4.36, 0.03, 0.4, 0.5, 0.12, 0.01)
    f.use('limewash', white, 0.96)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        flower(
          f,
          e * (half + 0.15 + 0.1 * i + 0.02 * (j % 2)),
          4.43 + 0.12 * j,
          0.088,
          0.058 + 0.01 * f.random(),
        )
  }
  // Pale knobs line the whole opening, a hand apart.
  f.use('glaze', 0xd9d1bf)
  const edge = eight(0, half - 0.012, level.sill, head - 0.012, cut)
  for (const [i, a] of edge.entries()) {
    const b = edge[(i + 1) % edge.length]
    if (a[1] === level.sill && b[1] === level.sill) continue
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const n = Math.max(1, Math.round(long / 0.215))
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n
      f.at(a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), -0.06, 0, () => f.lathe(0, 0, knob, 8))
    }
  }
  // Glass in thin iron, and the dark room behind it.
  const z = -0.26
  // An open door has glass only over its gable.
  const sash = open ? level.sill + 2.5 : level.sill
  f.use('metal', iron)
  f.slab(eight(0, half, level.sill, head, cut, 0.01), z, 0.05, [
    eight(0, half, level.sill + 0.06, head, cut, -0.055),
  ])
  for (const x of [-0.62, 0.62]) f.box(x, sash, z + 0.02, 0.035, head - sash - 0.23, 0.045, 0.005)
  f.box(0, 4.52, z + 0.02, 1.24, 0.035, 0.04, 0.005)
  for (const e of [-1, 1]) f.box(e * 0.81, 4.12, z + 0.02, 0.38, 0.035, 0.04, 0.005)
  f.use('pane', 0xc9d2d4)
  f.slab(open ? eight(0, half, sash, head, cut) : inner, z + 0.01, 0)
  f.use('cloth', 0x1b1613)
  f.slab(eight(0, half, level.sill - 0.1, head, cut, 0.3), -1.1, 0)
  // Behind the glass the opening is lined dark: its white sides shone through as a bright corner.
  f.slab(eight(0, half, level.sill, head, cut, 0.02), -0.95, 0.66, [
    eight(0, half, level.sill + 0.02, head, cut, -0.012),
  ])
  for (const e of [-1, 1]) f.box(e * (half + 0.2), 0.3, -0.7, 0.05, 5.6, 0.8)
  f.box(0, head + 0.16, -0.7, 2.5, 0.05, 0.8)
  f.use('wood', 0x4b3a2c)
  f.box(0, 0.3, -0.7, 2.4, level.sill - 0.3, 0.8)
  f.at(0, level.sill, z + 0.09, 0, () =>
    grille(f, half - 0.02, open === 'south' ? [95, 150] : open ? [150, 95] : [0, 0]),
  )
  if (garden && end) f.at(0, level.sill, 0, 0, () => tearoom(f, open))
  f.use('limewash', white, 0.98)
  f.box(0, 0, -0.17, 2 * half, level.sill, 0.46, 0.012)
  if (!end) return
  // Two steps between low cheeks, whose tops slope to the ground.
  if (steps)
    for (const [y, d] of [garden ? [0.4, 1.0] : [0.25, 0.95], [0.48, 0.5]])
      f.box(0, 0, d / 2, 2 * half + 0.1, y, d, 0.015)
  else if (!garden) f.box(0, 0, 0.24, 2 * half + 0.1, 0.12, 0.48, 0.012)
  const up = garden ? 0.2 : 0
  for (const e of [-1, 1])
    f.at(e * (half + 0.3), 0, 0.05, 90, () => {
      const l: P[] = [
        [0, 0],
        [1.05, 0],
        [1.05, up + 0.2],
        [0.85, up + 0.42],
        [0, up + 0.5],
      ]
      f.slab(l, -0.24, 0.48, [], true)
    })
}
const knob = [
  [-0.022, 0],
  [-0.013, 0.018],
  [0, 0.024],
  [0.013, 0.018],
  [0.022, 0],
]
// What the plates show behind the doors: shelves of white china and a pair of white chairs at the
// south door, and gathered white nets in the middle.
function tearoom(f: Form, open: Wall['open']) {
  if (open === 'south') {
    f.use('wood', 0x3a2a20)
    for (const y of [1.2, 1.58, 2.12]) f.box(-0.34, y, -0.93, 1.0, 0.03, 0.24, 0.003)
    for (const x of [-0.84, 0.16]) f.box(x, 0, -0.93, 0.04, 2.3, 0.26, 0.004)
    f.use('glaze', 0xd8d3c8)
    for (const [y, from, n] of [
      [1.23, -0.28, 5],
      [1.61, -0.7, 8],
      [2.15, -0.25, 3],
    ])
      for (let i = 0; i < n; i++) {
        const r = 0.035 + 0.02 * f.random()
        f.at(from + 0.105 * i, y, -0.9 + 0.05 * f.random(), 0, () =>
          f.lathe(
            0,
            0,
            [
              [0, 0],
              [0, 0.6 * r],
              [0.05 + 0.08 * f.random(), r],
              [0.05, 0],
            ],
            10,
          ),
        )
      }
    // A string of small lamps hangs across the room over the door.
    f.use('glaze', 0xd9a441)
    for (let i = 0; i < 14; i++) {
      const t = i / 13
      f.at(-0.85 + 1.5 * t, 2.98 - 0.3 * t * (1 - t) + 0.12 * t, -0.95, 0, () => f.lathe(0, 0, knob, 7))
    }
    f.at(-0.12, 0, -0.4, 78, () => armchair(f))
    f.at(0.62, 0, -0.45, 186, () => armchair(f))
  }
  if (!open)
    for (const x of [-0.5, 0, 0.5]) {
      // Thin and dim: only their edges catch some light. 'cloth' carries a printed pattern of its own.
      f.use('plaster', 0x8f8b80)
      const folds = 7
      const at = (k: number, t: number): XYZ => {
        const w = 0.055 + 0.075 * t ** 3 + 0.02 * (1 - t) ** 2
        const q = k / (2 * folds)
        return [
          x + (2 * q - 1) * w + 0.05 * t * t * Math.sign(x),
          2.52 + 0.98 * t,
          -0.98 + (k % 2 ? 0.02 : -0.012),
        ]
      }
      for (let k = 0; k < 2 * folds; k++)
        for (let j = 0; j < 8; j++)
          f.quad(at(k, j / 8), at(k + 1, j / 8), at(k + 1, (j + 1) / 8), at(k, (j + 1) / 8))
    }
}
// White armchair of plain boards, facing +z: a closed back from the seat up, arms and three legs a side.
function armchair(f: Form) {
  f.use('wood', 0xdcd8cf)
  f.box(0, 0.36, -0.25, 0.5, 0.52, 0.028, 0.004)
  f.box(0, 0.36, 0, 0.5, 0.05, 0.5, 0.004)
  for (const e of [-1, 1]) {
    for (const [z, y] of [
      [-0.25, 0.88],
      [0.02, 0.68],
      [0.25, 0.68],
    ])
      f.box(e * 0.255, 0, z, 0.036, y, 0.036, 0.004)
    f.box(e * 0.255, 0.67, 0.01, 0.06, 0.05, 0.56, 0.01)
  }
  f.box(0, 0.67, 0.265, 0.5, 0.05, 0.05, 0.01)
  f.use('cloth', 0x8a6a45)
  f.box(0, 0.41, 0.01, 0.44, 0.03, 0.42, 0.008)
}
function flower(f: Form, x: number, y: number, z: number, r: number) {
  const n = 5
  const turn = f.random() * 6
  for (let i = 0; i < n; i++) {
    const [a, b] = [turn + (i / n) * 2 * Math.PI, turn + ((i + 1) / n) * 2 * Math.PI]
    const m = (a + b) / 2
    const p = (q: number, t: number, h: number): XYZ => [x + q * Math.cos(t), y + q * Math.sin(t), z + h]
    const c = p(0, 0, 0.012)
    f.tri(c, p(r * 0.75, a, 0.004), p(r, m, 0.028))
    f.tri(c, p(r, m, 0.028), p(r * 0.75, b, 0.004))
    f.tri(p(r * 0.75, a, 0.004), p(r * 1.02, m - 0.2, 0), p(r, m, 0.028))
    f.tri(p(r, m, 0.028), p(r * 1.02, m + 0.2, 0), p(r * 0.75, b, 0.004))
  }
}
// Square tile with gilt scrolls: a disc between four corners (A45409S).
function tile(f: Form) {
  f.use('glaze', 0xbf9d62)
  f.slab(rect(-0.21, 0.21, -0.21, 0.21), 0, 0.03, [rect(-0.18, 0.18, -0.18, 0.18)])
  f.use('glaze', 0x8a6a40)
  f.slab(rect(-0.185, 0.185, -0.185, 0.185), 0, 0.01)
  f.use('glaze', 0xcaa96c)
  f.box(0, -0.05, 0.02, 0.1, 0.1, 0.03, 0.006)
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const curl: XYZ[] = Array.from({ length: 13 }, (_, i) => {
        const t = (i / 12) * 4.6
        const r = 0.062 - 0.0085 * t
        return [a * (0.105 - r * Math.cos(t)), b * (0.105 - r * Math.sin(t)), 0.018]
      })
      f.tube(curl, 0.011, 6)
      f.tube(
        [
          [a * 0.045, 0, 0.018],
          [a * 0.075, b * 0.03, 0.018],
        ],
        0.01,
        5,
      )
    }
}

function roofs(f: Form) {
  // Flat lead behind the low walls.
  const shape = outline.map(([x, z]) => new Vector2(x, z))
  f.use('zinc', 0x7d7f7c)
  for (const [a, b, c] of ShapeUtils.triangulateShape(shape, [])) {
    const p = (i: number): XYZ => [shape[i].x, eave + 0.32, shape[i].y]
    const up =
      (shape[b].x - shape[a].x) * (shape[c].y - shape[a].y) -
        (shape[b].y - shape[a].y) * (shape[c].x - shape[a].x) <
      0
    f.tri(p(a), p(up ? b : c), p(up ? c : b))
  }
}

// The portal: a tall block whose octagonal door stands in a frame of four steps and a border of flowers.
function gate(f: Form) {
  const { half, cornice: y, attic: top, back } = portal
  f.at(0, 0, portal.front, 0, () => {
    const deep = portal.front - back
    const field = rect(-2.95, 2.95, 8.15, 11.45)
    // The frames step back from the wall to the door, each a hand narrower (A47657S).
    const [step, deeper] = [0.165, 0.095]
    const frame = (i: number) =>
      eight(0, door.half, door.sill, door.head, door.cut, step * i).map(([a, b]) => [
        a,
        Math.max(b, door.sill),
      ])
    f.use('limewash', white)
    f.slab(rect(-half, half, 0, y), -0.6, 0.6, [frame(4), field])
    for (const e of [-1, 1])
      f.at(e * half, 0, 0, e * -90, () =>
        f.quad(
          [e > 0 ? 0 : -deep, 0, 0],
          [e > 0 ? deep : 0, 0, 0],
          [e > 0 ? deep : 0, y, 0],
          [e > 0 ? 0 : -deep, y, 0],
        ),
      )
    f.at(0, 0, -deep, 180, () => f.quad([-half, 0, 0], [half, 0, 0], [half, y, 0], [-half, y, 0]))
    // Back of the marble field.
    f.use('limewash', white, 0.96)
    f.slab(rect(-3, 3, 8.1, 11.5), -0.2, 0.08, [
      rect(-armsHalf, armsHalf, armsAt - armsHalf, armsAt + armsHalf),
    ])
    plinthOf(f, half)
    for (let i = 0; i < 4; i++) {
      f.use('limewash', white, 1 + 0.01 * i)
      f.slab(frame(i + 1), -0.6, 0.6 - deeper * (4 - i), [frame(i)])
    }
    border(f)
    // Band over the border, and the arms of the city on the marble.
    f.use('limewash', white, 1.04)
    f.box(0, 7.68, 0.03, 6.1, 0.44, 0.1, 0.015)
    f.at(0, armsAt, -0.19, 0, () => arms(f))
    for (const e of [-1, 1]) f.box(e * 2.98, 8.15, 0.01, 0.05, 3.32, 0.05, 0.006)
    // Mouldings that step out under the slab.
    const profile = [
      [0, y - 0.32],
      [0.05, y - 0.3],
      [0.05, y - 0.2],
      [0.11, y - 0.16],
      [0.11, y - 0.06],
      [0.2, y],
      [0.2, y + 0.08],
      [0.32, y + 0.12],
      [0.32, y + 0.2],
      [0.8, y + 0.24],
      [0.82, y + 0.28],
      [0.82, portal.top - 0.04],
      [0.8, portal.top],
      [0, portal.top + 0.04],
    ] as const
    // The mouldings are a warm stone. The edge of the slab above them is as white as the wall.
    for (const [colour, part] of [
      [0xbcae95, profile.slice(0, 11)],
      [white, profile.slice(10)],
    ] as const) {
      f.use('limewash', colour)
      const way = (from: number, to: number) => run(f, from, to, [1, 1], part)
      way(-half, half)
      for (const e of [-1, 1])
        f.at(e * half, 0, 0, e * -90, () => way(e > 0 ? 0 : -deep, e > 0 ? deep : 0))
      f.at(0, 0, -deep, 180, () => way(-half, half))
    }
    f.use('limewash', white, 1.02)
    const w = half - 0.1
    const low = portal.top
    f.box(0, low, -deep / 2, 2 * w, top - low - 0.35, deep - 0.2, 0.02)
    // The low wall on top steps up at the corners and leaves a trough for ivy between.
    for (const e of [-1, 1]) f.box(e * (w - 1.2), low, -0.35, 2.4, top - low, 0.5, 0.02)
    f.box(0, top - 0.42, -0.35, 2 * w - 4.7, 0.18, 0.46, 0.015)
    // Three steps between the bases of the vases.
    f.use('limewash', white, 0.9)
    for (const [i, d] of [1.62, 1.24, 0.86].entries()) f.box(0, 0, d / 2, 6.7, 0.21 * (i + 1), d, 0.018)
    f.at(0, door.sill, -0.42, 0, () => portalDoor(f, door.half, door.head - door.sill, door.cut))
    f.use('cloth', 0x17161a)
    f.slab(rect(-1.8, 1.8, 0.4, 6.6), -0.9, 0)
  })
}
function plinthOf(f: Form, half: number) {
  f.use('limewash', white, 0.98)
  for (const [a, b] of [
    [-half, -2.6],
    [2.6, half],
  ])
    run(
      f,
      a,
      b,
      [a < 0 ? 1 : 0, b > 2.7 ? 1 : 0],
      [
        [0.12, 0],
        [0.12, 1.34],
        [0.08, 1.42],
        [0, 1.44],
      ],
    )
}
// A border of loose petals round the frames: half shells that lap over each other, with small
// three-cornered shadows between them (A47657S).
function border(f: Form) {
  const strip = (l: number, r: number, b: number, t: number) => {
    f.use('limewash', white, 0.97)
    f.slab(rect(l, r, b, t), 0, 0.012)
    const n = Math.round((r - l) * (t - b) * 44)
    for (let i = 0; i < n; i++) {
      const q = 0.05 + 0.055 * f.random()
      const [x, y] = [l + q + (r - l - 2 * q) * f.random(), b + q + (t - b - 2 * q) * f.random()]
      f.use('limewash', white, 0.96 + 0.09 * f.random())
      const [turn, m, z] = [f.random() * 6.3, 8, 0.004 + 0.012 * f.random()]
      const p = (k: number, s: number, h: number): XYZ => [
        x + s * q * Math.cos(turn + (k / m) * 4.4),
        y + s * q * Math.sin(turn + (k / m) * 4.4),
        z + h,
      ]
      for (let k = 0; k < m; k++) {
        f.tri([x, y, z + 0.004], p(k, 0.72, 0.016), p(k + 1, 0.72, 0.016))
        f.quad(p(k, 0.72, 0.016), p(k, 1, 0.006), p(k + 1, 1, 0.006), p(k + 1, 0.72, 0.016))
        f.quad(p(k, 1, 0.006), p(k, 1, -0.02), p(k + 1, 1, -0.02), p(k + 1, 1, 0.006))
      }
    }
  }
  strip(-3.0, 3.0, 7.05, 7.62)
  for (const e of [-1, 1]) {
    strip(Math.min(e * 2.55, e * 3.0), Math.max(e * 2.55, e * 3.0), 1.45, 7.05)
  }
}
// The arms of Paris, cut into a square sunk in the marble field (A47657S): a full shield under
// a wide crown of towers, scrolls at its shoulders, a ribbon under its point. The plate shows
// those masses and the line under the lilies. The ship and lilies are the city's arms as they
// always are, and the sprays at the sides are read from their light and dark only.
const [armsAt, armsHalf] = [9.8, 0.69]
function arms(f: Form) {
  const rise = (d: number, soft: number) => Math.min(1, Math.max(0, d / soft)) ** 0.5
  // Distance inside the shield, straight above and drawn to a point below.
  const half = (y: number) =>
    y > 0.02 ? 0.42 : 0.42 * Math.max(0, 1 - ((0.02 - y) / 0.64) ** 2.2) ** 0.62
  const inShield = (x: number, y: number) =>
    Math.min(half(y) - Math.abs(x), 0.34 - 0.035 * Math.cos(x * 7.5) - y)
  const blob = (x: number, y: number, cx: number, cy: number, rx: number, ry: number, turn: number) => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    const [u, v] = [((x - cx) * c + (y - cy) * s) / rx, (-(x - cx) * s + (y - cy) * c) / ry]
    return Math.sqrt(Math.max(0, 1 - u * u - v * v))
  }
  const height = (x: number, y: number) => {
    let h = 0
    const m = Math.abs(x)
    // Sprays that climb from the ribbon to the shoulders.
    for (let i = 0; i < 9; i++) {
      const a = -1.28 + i * 0.2
      const [cx, cy] = [0.53 * Math.cos(a) + 0.02, 0.56 * Math.sin(a) + 0.02]
      for (const t of [-0.55, 0.5])
        h = Math.max(
          h,
          0.034 *
            blob(
              m,
              y,
              cx + 0.045 * Math.cos(a + 1.3 + t),
              cy + 0.045 * Math.sin(a + 1.3 + t),
              0.085,
              0.03,
              a + 1.3 + t,
            ),
        )
    }
    // A scroll rolls outwards from each shoulder.
    const [sx, sy] = [m - 0.5, y - 0.33]
    const around = Math.atan2(sy, sx)
    const coil = Math.hypot(sx, sy) - (0.075 + 0.02 * around)
    h = Math.max(h, 0.058 * Math.sqrt(Math.max(0, 1 - (coil / 0.034) ** 2)))
    // The ribbon under the point.
    const ribbon = y + 0.615 - 0.035 * Math.cos(x * 9)
    if (m < 0.44) h = Math.max(h, 0.03 * Math.sqrt(Math.max(0, 1 - (ribbon / 0.045) ** 2)))
    // The crown widens upwards: a rim, then five towers with gaps between.
    const wide = 0.25 + 0.16 * (y - 0.36)
    if (y > 0.36 && y < 0.63 && m < wide) {
      const round = Math.sqrt(Math.max(0, 1 - (x / wide) ** 2))
      const tower = Math.abs((((x / wide) * 2.5 + 7.5) % 1) - 0.5)
      if (y < 0.43) h = Math.max(h, 0.045 + 0.035 * round)
      else if (y < 0.53 || tower < 0.33)
        h = Math.max(h, 0.028 + 0.035 * round + (tower < 0.33 ? 0.012 : 0))
    }
    const d = inShield(x, y)
    if (d > 0) {
      // A full, cushioned shield with a raised edge.
      let s = 0.052 * rise(d, 0.05) + 0.022 * rise(d, 0.4) + (d < 0.028 ? 0.006 : 0)
      if (d > 0.035) {
        if (Math.abs(y - 0.075) < 0.012) s += 0.01
        // Lilies in the head of the shield.
        if (y > 0.09)
          for (const [cx, cy] of [
            [-0.27, 0.24],
            [0, 0.24],
            [0.27, 0.24],
            [-0.135, 0.145],
            [0.135, 0.145],
          ])
            s = Math.max(
              s,
              0.066 +
                0.02 *
                  Math.max(
                    blob(x, y, cx, cy + 0.008, 0.014, 0.042, 0),
                    blob(x, y, cx - 0.026, cy + 0.004, 0.012, 0.03, 0.5),
                    blob(x, y, cx + 0.026, cy + 0.004, 0.012, 0.03, -0.5),
                    blob(x, y, cx, cy - 0.016, 0.03, 0.007, 0),
                  ),
            )
        // The ship: a hull that lifts at both ends, a mast and a full sail.
        const keel = -0.27 + 1.5 * x * x
        const deck = -0.17 + 1.9 * x * x
        if (m < 0.23 && y > keel && y < deck)
          s += 0.03 * Math.sqrt(Math.max(0, 1 - (x / 0.235) ** 2)) + 0.008
        if (m < 0.01 && y > -0.18 && y < 0.05) s += 0.014
        s += 0.034 * blob(x, y, 0.015, -0.065, 0.13, 0.075, 0.08)
        // Waves under it.
        if (y < keel - 0.012 && y > -0.52)
          s += 0.008 * Math.max(0, Math.sin(y * 120 + 1.6 * Math.sin(x * 22)))
      }
      h = Math.max(h, s)
    }
    return h
  }
  const n = 140
  const at = (i: number) => -armsHalf + (2 * armsHalf * i) / n
  const e = (2 * armsHalf) / n
  // Edges as a chisel leaves them, a little round.
  const cut = (x: number, y: number) =>
    (2 * height(x, y) +
      height(x + e / 2, y + e / 2) +
      height(x - e / 2, y + e / 2) +
      height(x + e / 2, y - e / 2) +
      height(x - e / 2, y - e / 2) +
      0.5 * (height(x + e, y) + height(x - e, y) + height(x, y + e) + height(x, y - e))) /
    8
  const grid = Array.from({ length: n + 1 }, (_, j) =>
    Array.from({ length: n + 1 }, (_, i) => cut(at(i), at(j))),
  )
  const slope = (i: number, j: number) => {
    const g = (a: number, b: number) => grid[Math.min(n, Math.max(0, b))][Math.min(n, Math.max(0, a))]
    return new Vector3(
      (g(i - 1, j) - g(i + 1, j)) / (2 * e),
      (g(i, j - 1) - g(i, j + 1)) / (2 * e),
      1,
    ).normalize()
  }
  f.use('limewash', 0xd2c09a)
  const p = (i: number, j: number): XYZ => [at(i), at(j), grid[j][i]]
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      f.tri(p(i, j), p(i + 1, j), p(i + 1, j + 1), [slope(i, j), slope(i + 1, j), slope(i + 1, j + 1)])
      f.tri(p(i, j), p(i + 1, j + 1), p(i, j + 1), [slope(i, j), slope(i + 1, j + 1), slope(i, j + 1)])
    }
}

// Great vase of stoneware blocks: eight sides that hang a little further out with every course,
// a rim of blocks, and on two sides a handle that climbs past the rim and curls into a shell.
// Heights and widths are read off A47657S at 1.9 mm to the pixel of its enlargement. Against the
// white wall the stoneware is a neutral grey, with single blocks bluer or browner.
const glaze = [0x7f8288, 0x858583, 0x898780, 0x7a7d83, 0x827f79, 0x8d8c89, 0x757678]
const courses = [1.95, 2.42, 2.9, 3.38, 3.86, 4.36, 4.94]
function urn(f: Form) {
  const tone = () => f.use('stone', glaze[Math.floor(f.random() * glaze.length)], f.vary(0.13))
  f.use('limewash', white, 0.92)
  f.box(0, 0, 0, 2.2, 0.58, 1.5, 0.02)
  f.box(0, 0.58, 0, 1.12, 0.36, 1.12, 0.02)
  for (const x of [-0.29, 0.29]) {
    tone()
    f.box(x, 0.94, 0, 0.574, 0.35, 1.12, 0.025)
  }
  const side = Math.tan(Math.PI / 8)
  for (let k = 0; k < 8; k++)
    f.at(0, 0, 0, 45 * k, () => {
      // The neck: narrow fluted blocks between the foot and the first course.
      for (const x of [-0.13, -0.045, 0.045, 0.13]) {
        tone()
        f.box(x, 1.29, 0.33, 0.078, 0.5, 0.18, 0.03)
      }
      // A pointed stop closes the foot of each side.
      const foot = 0.5
      const half = foot * side - 0.03
      tone()
      f.box(0, 1.76, foot - 0.16, 2 * foot * side, 0.2, 0.3, 0.012)
      f.tri([-half, 1.77, foot - 0.005], [half, 1.77, foot - 0.005], [0, 1.8, foot + 0.06])
      f.tri([half, 1.77, foot - 0.005], [0, 1.94, foot - 0.005], [0, 1.8, foot + 0.06])
      f.tri([0, 1.94, foot - 0.005], [-half, 1.77, foot - 0.005], [0, 1.8, foot + 0.06])
      const out = (j: number) => 0.515 + 0.013 * j
      // The two halves of a side break at slightly different heights.
      const lift = (e: number, j: number) =>
        j < 1 || j > 5 ? 0 : e * (k % 2 ? 1 : -1) * [0, 0.05, -0.03, 0.06, -0.05, 0.03][j]
      for (let j = 0; j < 6; j++)
        for (const e of [-1, 1]) {
          const [low, high, r] = [
            courses[j] + lift(e, j),
            courses[j + 1] + lift(e, j + 1),
            out(j) + (e > 0 === !!(k % 2) ? 0.016 : 0),
          ]
          // Now and then a course is two flat blocks.
          const cut = f.random() < 0.35 ? low + (high - low) * (0.4 + 0.2 * f.random()) : high
          for (const [from, to] of [
            [low, cut],
            [cut, high],
          ]) {
            if (to - from < 0.01) continue
            tone()
            f.box((e * r * side) / 2, from, r - 0.14, r * side - 0.007, to - from - 0.008, 0.28, 0.014)
          }
        }
      f.at(0, 0, 0, 22.5, () => {
        // A cord of beads down every edge, from the rim to the foot.
        for (let y = 1.95, i = 0; y < 4.9; y += 0.105, i++) {
          const r = out(Math.min(5, (y - 1.95) / 0.5)) / Math.cos(Math.PI / 8)
          if (i % 4 === 0) f.use('stone', 0x97968f, f.vary(0.1))
          f.box(0, y, r - 0.05, 0.075, 0.099, 0.13, 0.02)
        }
      })
      // The rim, two blocks to a side.
      for (const e of [-1, 1]) {
        tone()
        f.box((e * 0.62 * side) / 2, 4.94, 0.48, 0.62 * side - 0.005, 0.3, 0.28, 0.028)
      }
    })
  f.use('mud', 0x2a2b2c)
  f.lathe(
    0,
    0,
    [
      [1.2, 0.36],
      [4.9, 0.44],
    ],
    8,
  )
  f.use('mud', 0x2c2822)
  f.lathe(
    0,
    0,
    [
      [5.1, 0.5],
      [5.12, 0],
    ],
    16,
  )
  for (const e of [-1, 1]) handle(f, e, tone)
}

// A handle: a pier of blocks up the side of the vase, a broad stem above the rim, and a shell
// on edge with a boss in its middle. Deep lobes run round its whole back from face to face.
function handle(f: Form, e: number, tone: () => void) {
  const deep = 0.24
  for (const [low, high, out] of [
    [2.22, 2.72, 0.63],
    [2.72, 3.25, 0.67],
    [3.25, 3.8, 0.67],
    [3.8, 4.36, 0.67],
    [4.36, 4.94, 0.67],
    [4.94, 5.24, 0.68],
  ]) {
    tone()
    f.box(e * (out - 0.12), low, 0, 0.24, high - low - 0.007, 2 * deep - 0.04, 0.014)
  }
  const [cx, cy, r] = [0.69, 5.71, 0.285]
  tone()
  f.box(e * 0.54, 5.2, 0, 0.26, 0.4, 2 * deep - 0.03, 0.03)
  const disc: number[][] = []
  for (let i = 0; i < 28; i++)
    disc.push([e * cx + 0.215 * Math.cos((i / 14) * Math.PI), cy + 0.215 * Math.sin((i / 14) * Math.PI)])
  tone()
  f.slab(disc, 0.035 - deep, 2 * deep - 0.07, [], true)
  // Each lobe starts near the boss, swells over the edge, crosses the back and returns.
  const shell = 0x848582
  const lobe = (x: number, y: number, ax: number, ay: number, long: number) => {
    f.use('stone', shell, f.vary(0.1))
    const p = (q: number, z: number): XYZ => [e * (x + ax * q), y + ay * q, z]
    const path = [
      p(-long, deep - 0.035),
      p(-long * 0.45, deep - 0.012),
      p(-0.055, deep - 0.03),
      p(-0.034, deep - 0.09),
      p(-0.03, 0),
    ]
    f.tube(
      [
        ...path,
        ...path
          .slice(0, -1)
          .reverse()
          .map(([a, b, c]): XYZ => [a, b, -c]),
      ],
      (t) => 0.02 + 0.036 * Math.min(1, 5 * Math.min(t, 1 - t)),
      10,
    )
  }
  for (let i = 0; i < 3; i++) lobe(0.325 + 0.016 * i, 5.27 + 0.115 * i, -0.94, -0.34 + 0.12 * i, 0.2)
  for (let i = 0; i < 13; i++) {
    const a = Math.PI + 0.12 - (i / 13) * 2 * Math.PI
    lobe(cx + r * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a), 0.175)
  }
  f.use('stone', shell)
  for (const s of [-1, 1])
    f.tube(
      [
        [e * cx, cy, s * (deep - 0.06)],
        [e * cx, cy, s * (deep - 0.01)],
        [e * cx, cy, s * (deep + 0.03)],
        [e * cx, cy, s * (deep + 0.055)],
      ],
      (t) => 0.078 * Math.sqrt(Math.max(0.02, 1 - t ** 3)),
      14,
    )
}

// The fountain before the door: a vase of gilt marble on a white block, with four spouts
// between planted boxes. The dancers carved round the vase rest with the other figures.
function basin(f: Form) {
  f.use('limewash', 0xe0dcd2)
  const [w, notch] = [0.95, 0.35]
  const cross: P[] = []
  for (let k = 0; k < 4; k++) {
    const turn = ([x, y]: P): P =>
      [
        [x, y],
        [-y, x],
        [-x, -y],
        [y, -x],
      ][k]
    for (const p of [
      [w, -w],
      [w, -notch],
      [w - 0.09, -notch + 0.05],
      [w - 0.13, 0],
      [w - 0.09, notch - 0.05],
      [w, notch],
      [w, w - 0.02],
    ])
      cross.push(turn(p))
  }
  const [low, top] = [0.02, 2.15]
  cross.forEach((p, i) => {
    const q = cross[(i + 1) % cross.length]
    f.quad([q[0], low, q[1]], [p[0], low, p[1]], [p[0], top, p[1]], [q[0], top, q[1]])
  })
  for (const [a, b, c] of ShapeUtils.triangulateShape(
    cross.map(([x, y]) => new Vector2(x, y)),
    [],
  )) {
    const p = (i: number): XYZ => [cross[i][0], top, cross[i][1]]
    f.tri(p(a), p(c), p(b))
  }
  for (let k = 0; k < 4; k++)
    f.at(0, 0, 0, 90 * k, () => {
      // Spout, small basin on the ground, and one of the boxes.
      f.use('metal', 0xa58a5a)
      f.box(0, 1.77, w - 0.02, 0.08, 0.075, 0.3, 0.01)
      f.use('limewash', 0xd3cbb9)
      f.slab(
        [
          [-0.78, 0],
          [0.78, 0],
          [0.78, 0.09],
          [-0.78, 0.09],
        ],
        w + 0.5,
        0.12,
        [],
        true,
      )
      for (const e of [-1, 1]) f.box(e * 0.72, 0, w + 0.22, 0.12, 0.09, 0.6)
      f.use('stone', 0x59564b)
      f.box(0, 0, w + 0.2, 1.36, 0.035, 0.6)
      f.at(w + 0.1, 0, w + 0.1, 45, () => {
        f.use('limewash', 0xded9cd)
        const r = 0.72
        const eightSided = (q: number): P[] =>
          Array.from({ length: 8 }, (_, i) => [
            q * Math.cos(((i + 0.5) / 8) * 2 * Math.PI),
            q * Math.sin(((i + 0.5) / 8) * 2 * Math.PI),
          ])
        const [o, n] = [eightSided(r), eightSided(r - 0.1)]
        for (let i = 0; i < 8; i++) {
          const j = (i + 1) % 8
          f.quad(
            [o[j][0], 0, o[j][1]],
            [o[i][0], 0, o[i][1]],
            [o[i][0], 0.72, o[i][1]],
            [o[j][0], 0.72, o[j][1]],
          )
          f.quad(
            [o[j][0], 0.72, o[j][1]],
            [o[i][0], 0.72, o[i][1]],
            [n[i][0], 0.72, n[i][1]],
            [n[j][0], 0.72, n[j][1]],
          )
          f.quad(
            [n[i][0], 0.6, n[i][1]],
            [n[j][0], 0.6, n[j][1]],
            [n[j][0], 0.72, n[j][1]],
            [n[i][0], 0.72, n[i][1]],
          )
        }
        f.use('mud', 0x3b3226)
        f.lathe(
          0,
          0,
          [
            [0.64, 0.66],
            [0.68, 0],
          ],
          8,
        )
      })
    })
  // Four fluted feet carry the slab under the vase.
  const gilt = 0xb9a679
  f.use('stone', gilt)
  for (const x of [-0.58, 0.58])
    for (const z of [-0.58, 0.58])
      f.lathe(
        x,
        z,
        [
          [top, 0.19],
          [top + 0.2, 0.18],
        ],
        28,
        0.07,
        9,
      )
  f.use('stone', 0x5d5343)
  f.box(0, top, 0, 0.5, 0.2, 0.5)
  f.use('stone', gilt, 1.04)
  f.lathe(
    0,
    0,
    [
      [top + 0.2, 0],
      [top + 0.2, 0.83],
      [top + 0.2, 0.83],
      [top + 0.3, 0.83],
      [top + 0.3, 0.83],
      [top + 0.32, 0.8],
      [top + 0.36, 0.735],
      [top + 0.8, 0.745],
      [top + 1.25, 0.76],
      [top + 1.42, 0.77],
      [top + 1.46, 0.815],
      [top + 1.54, 0.822],
      [top + 1.56, 0.8],
      [top + 1.56, 0.71],
      [top + 1.45, 0.69],
    ],
    56,
  )
  f.use('mud', 0x3b3226)
  f.lathe(
    0,
    0,
    [
      [top + 1.48, 0.76],
      [top + 1.54, 0],
    ],
    20,
  )
}

// Marble, hedges and ivy, in the same frame.
// A thread of water hangs from each spout in A47657S and A47658S.
function spouts() {
  for (let k = 0; k < 4; k++)
    group(fountain.x, 0, fountain.z, 90 * k, () => {
      const frame = placement(),
        at = (y: number, z: number) => new Vector3(0, y, z).applyMatrix4(frame)
      addJet({
        from: at(1.78, 1.08),
        push: new Vector3(0, 0, 0.1).transformDirection(frame).multiplyScalar(0.1),
        floor: at(0.04, 1.08).y,
        bore: 0.0017,
      })
    })
}
export function villeGarden() {
  spouts()
  veins()
  for (const [x, z, w, d] of beds) {
    for (const e of [-1, 1]) {
      hedge(x, z + e * (d / 2 - 0.2), w, 0.4, 0.85)
      hedge(x + e * (w / 2 - 0.2), z, 0.4, d - 0.8, 0.85)
    }
    heap('bigleaf', x, z, w - 0.7, d - 0.7, {
      tall: 1,
      size: 1.2,
      step: 0.2,
      dome: 0.4,
      power: 2.6,
      lean: 0.8,
    })
    for (let a = -w / 2 + 0.75; a < w / 2 - 0.6; a += 0.95)
      bush(x + a, z + 0.18 * Math.sin(5 * a), 0.62, 1.35 + 0.2 * Math.sin(3 * a + x), 0)
  }
  for (const [x, z, w, d] of near) {
    for (const e of [-1, 1]) {
      hedge(x, z + e * (d / 2 - 0.22), w, 0.44, 0.86)
      hedge(x + e * (w / 2 - 0.22), z, 0.44, d - 0.88, 0.86)
    }
    heap('rhododendronGreen', x, z, w - 0.8, d - 0.8, {
      y: 0.35,
      tall: 1.5,
      size: 1.5,
      step: 0.34,
      dome: 0.25,
      power: 3,
      lean: 0.5,
    })
  }
  // Low hedge at the foot of the wings, then a clipped ball under each figure and pointed yews.
  for (const e of [-1, 1]) {
    for (const [a, b] of [
      [8.6, 13.1],
      [16.7, 19.2],
      [22.9, 25.8],
      [29.5, 34.2],
    ])
      hedge(e * ((a + b) / 2), 2.75, b - a, 0.5, 0.62)
    for (const x of [10.1, 32.4])
      shorn(e * x, 0, 3.5, [
        [0.7, 0],
        [0.86, 0.4],
        [0.8, 0.85],
        [0.5, 1.2],
        [0, 1.32],
      ])
    for (const x of [12.6, 17.6, 23.6, 30.2])
      shorn(e * x, 0, 3.4, [
        [0.5, 0],
        [0.52, 0.4],
        [0.36, 1.3],
        [0.16, 2.2],
        [0, 2.5],
      ])
    // Boxes beside the doors of the ends.
    for (const [x, z] of [
      [39.3, -3.58],
      [39.3, -8.22],
    ])
      hedge(e * x, z, 0.75, 1.65, 0.8, villeRise(e * x, z) - 0.02)
    // Ivy in the troughs on the roofs.
    for (const x of [14, 21.3, 28.6]) hedge(e * x, 1.05, 6.2, 0.45, 0.62, attic - 0.3)
    // At the east end A45409S shows it above the wall by a hand or two, uneven and loose, on both
    // sides of the block at the corner.
    for (const [x, z, turn, long] of [
      [38.0, -5.9, 90, 3.3],
      [36.5, -9.1, 45, 3.4],
    ])
      group(e * x, 0, z, e * turn, () => {
        const many = Math.round(long / 0.55),
          r = dice(x, e)
        for (let i = 0; i < many; i++)
          hedge(
            ((i + 0.5) / many - 0.5) * long,
            0.1 * (r() - 0.5),
            long / many + 0.06,
            0.4,
            0.3 + 0.16 * r(),
            low.wall - 0.3,
          )
      })
  }
  // Two pointed yews at the corners of the east end, from A45409S and A45410S.
  // The southern one is seen whole: blunt at the top, and wider at the foot.
  for (const [x, z] of [
    [35.95, 0.5],
    [38.7, -10.1],
  ])
    shorn(
      x,
      villeRise(x, z) - 0.02,
      z,
      [
        [0.5, 0],
        [0.52, 0.4],
        [0.43, 0.95],
        [0.33, 1.85],
        [0.25, 2.5],
        [0.21, 2.8],
        [0.12, 2.98],
        [0, 3.04],
      ],
      0.42,
      false,
      0.36,
    )
  hedge(0, portal.front - 0.72, 2 * portal.half - 5, 0.4, 0.55, portal.attic - 0.5)
  // The vase, and the boxes round its foot.
  for (const [a, b] of [
    [0, 0],
    [0.45, 0.3],
    [-0.4, 0.4],
    [0.1, -0.5],
  ])
    bush(fountain.x + a, fountain.z + b, 0.78, 0.84, 3.6)
  // It hangs over the upper third of the vase all round.
  ivyOver(fountain.x, fountain.z, 0.8, 3.7, 46, 1)
  ivyOver(fountain.x, fountain.z, 0.84, 3.62, 30, 0.7)
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      (bush(fountain.x + a * 1.05, fountain.z + b * 1.05, 0.55, 0.26, 0.64),
        ivyOver(fountain.x + a * 1.05, fountain.z + b * 1.05, 0.62, 0.72, 16, 0.8))
}
// Ivy that spills over a round rim: thick at the edge, some of it far down the side.
function ivyOver(x: number, z: number, r: number, y: number, n: number, long: number) {
  const roll = dice(x, z)
  grow(
    'ivyGreen',
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 2 * Math.PI + 0.25 * roll()
      const [u, v] = [Math.cos(a), Math.sin(a)]
      return {
        x: x + r * u,
        y: y + 0.03 * roll(),
        z: z + r * v,
        size: 0.55 + 0.25 * roll(),
        height: long * (0.4 + 0.55 * roll()),
        turn: 6.3 * roll(),
        tilt: new Vector3(u, 0.55 - 0.75 * roll(), v).normalize(),
      }
    }),
  )
}
// Yellow marble under the eaves and over the door, from the pictures of the marble itself.
function veins() {
  const points: number[] = [],
    uv: number[] = [],
    index: number[] = []
  let k = 0
  const panel = (line: P[], place: (x: number, y: number) => XYZ) => {
    k++
    const at = points.length / 3
    // Every slab is cut from another part of the block, and book-matched to the next.
    const [du, dv, s] = [(k * 0.37) % 1, (k * 0.61) % 1, k % 2 ? 1 : -1]
    line.forEach(([x, y]) => {
      points.push(...place(x, y))
      uv.push(du + (s * x) / (worn ? 4.23 : 1.9), dv + y / 1.62)
    })
    const shape = line.map(([x, y]) => new Vector2(x, y))
    for (const [a, b, c] of ShapeUtils.triangulateShape(shape, [])) index.push(at + a, at + b, at + c)
  }
  for (const w of walls()) {
    if (isPortal(w) || w.plain) continue
    const a = (w.bearing * Math.PI) / 180
    const place = (x: number, y: number): XYZ => [
      w.a[0] + x * Math.cos(a) - 0.014 * Math.sin(a),
      y,
      w.a[1] + x * Math.sin(a) + 0.014 * Math.cos(a),
    ]
    // Joints about every metre and a half.
    for (const [p, q] of marble(w)) {
      const n = Math.max(1, Math.round((q - p) / 1.55))
      for (let i = 0; i < n; i++)
        panel(
          rect(p + ((q - p) * i) / n, p + ((q - p) * (i + 1)) / n - 0.004, level.marble, eave - 0.14),
          place,
        )
    }
    // Over the cut heads it runs up to the frame.
    for (const c of w.windows) {
      const { half, head, cut } = opening
      const k = surround * 0.4142
      for (const e of [-1, 1]) {
        const line = [
          [c + e * (half + surround), head - cut + k],
          [c + e * (half + surround), eave - 0.14],
          [c, eave - 0.14],
          [c, head + surround],
          [c + e * (half - cut + k), head + surround],
        ]
        panel(e > 0 ? line : line.reverse(), place)
      }
    }
  }
  paper(worn ? 'ville-marble-quiet' : 'ville-marble', points, uv, index, {
    tone: 0xcbbfa8,
    oil: true,
    mirror: true,
  })
  // The field over the door, three slabs wide.
  // It is cut out round the arms.
  const [r, low, high] = [2.96, 8.14, 11.46]
  const [b, t] = [armsAt - armsHalf, armsAt + armsHalf]
  const field: number[][] = [],
    place: number[] = [],
    faces: number[] = []
  for (const [x, X, y, Y] of [
    [-r, -armsHalf, low, high],
    [armsHalf, r, low, high],
    [-armsHalf, armsHalf, low, b],
    [-armsHalf, armsHalf, t, high],
  ]) {
    const at = field.length
    for (const [u, v] of rect(x, X, y, Y)) {
      field.push([u, v, portal.front - 0.115])
      place.push((u + r) / (2 * r), (v - low) / (high - low))
    }
    faces.push(at, at + 1, at + 2, at, at + 2, at + 3)
  }
  paper('ville-marble-portal', field.flat(), place, faces, { tone: 0xbbaa84, oil: true })
}
