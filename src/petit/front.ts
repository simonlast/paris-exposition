import type { XYZ } from '../cours/form.ts'
import { Form } from '../cours/form.ts'
import { meander } from '../italy/parts.ts'
import { along, arc, curve, lobe, run, type Point } from '../italy/mould.ts'
import { crowns } from './crowns.ts'
import { endPediment } from './ends.ts'
import { porchGate } from './gate.ts'
import {
  arch,
  bowCentre,
  bowRadius,
  bowed,
  gate,
  hollow,
  level,
  mirror,
  pavilion,
  porch,
  wing,
} from './plan.ts'
import {
  baluster,
  column,
  courses,
  crown,
  curl,
  entablature,
  grille,
  hoop,
  modillions,
  rect,
  tone,
  urn,
  type Mason,
} from './parts.ts'

const deg = 180 / Math.PI
const sides = [-1, 1] as const
// Left to right whichever side of the porch it stands on.
const span = (s: number, a: number, b: number): [number, number] =>
  s > 0 ? [Math.min(a, b), Math.max(a, b)] : [-Math.max(a, b), -Math.min(a, b)]
const wall = (f: Mason, x0: number, x1: number, z: number, section: Point[]) =>
  run(
    f,
    [
      [x0, z],
      [x1, z],
    ],
    section,
  )

// Bands shared by everything that stands on the ground.
export const plinth: Point[] = [
  [0.16, 0],
  [0.16, level.plinth - 0.06],
  [0.12, level.plinth],
  [0, level.plinth + 0.02],
]
const string: Point[] = [
  [0, level.string - 0.06],
  [0.05, level.string - 0.05],
  ...curve([0.05, level.string - 0.03], [0.13, level.string + 0.08], -0.2, 3),
  [0.13, level.key + 0.4],
  [0.17, level.key + 0.42],
  [0.24, level.key + 0.45],
  [0.24, level.sill],
  [-0.4, level.sill + 0.001],
]
export function belt(f: Mason, path: Point[]) {
  f.use('stone', tone.pale)
  run(f, path, string)
  meander(f, path, level.key + 0.07, 0.26, 0.13, 0.46, 0.022)
}

// A sunk window: reveals, head, sill and joinery, in the plane of the wall.
export function sash(
  f: Mason,
  outline: number[][],
  z: number,
  bars: { up: number[]; across: number[]; arcs?: number },
) {
  f.use('glass', tone.dark)
  f.slab(outline, z - 0.01, 0.01)
  const xs = outline.map(([x]) => x),
    ys = outline.map(([, y]) => y)
  const [l, r, b, t] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  f.use('metal', 0x3a3b36)
  // How high the light reaches above x, under a round head.
  const head = (x: number) => {
    const w = (r - l) / 2
    return bars.arcs ? t - w + Math.sqrt(Math.max(0, w * w - x * x)) : t
  }
  for (const x of bars.up) f.box(x, b, z + 0.03, x ? 0.05 : 0.07, head(x) - b, 0.06)
  for (const y of bars.across) f.box((l + r) / 2, y, z + 0.03, r - l, 0.06, 0.06)
  if (bars.arcs) {
    const w = (r - l) / 2,
      y = t - w
    const n = 16
    const ring = (q: number) =>
      f.tube(
        Array.from({ length: n + 1 }, (_, i): XYZ => {
          const a = (Math.PI * i) / n
          return [q * Math.cos(a), y + q * Math.sin(a), z + 0.03]
        }),
        0.026,
        4,
      )
    ring(w * 0.5)
    ring(w - 0.03)
    for (const a of [0.25, 0.5, 0.75])
      f.bar(
        [w * 0.5 * Math.cos(a * Math.PI), y + w * 0.5 * Math.sin(a * Math.PI), z + 0.03],
        [w * Math.cos(a * Math.PI), y + w * Math.sin(a * Math.PI), z + 0.03],
        0.04,
      )
  }
  const frame = 0.05
  for (const x of [l + frame / 2, r - frame / 2]) f.box(x, b, z + 0.03, frame, head(Math.abs(x)) - b, 0.07)
}
// Voussoirs and a console that carries the belt over a basement light.
export function keystone(f: Mason, y: number, z: number, w = 0.42) {
  f.use('stone', tone.pale)
  const top = level.key + 0.02
  const rows = 9
  // The console swells at the top and draws back to the arch.
  const at = (t: number) => 0.1 + 0.26 * Math.sin(t * Math.PI * 0.62) ** 2
  for (let i = 0; i < rows; i++) {
    const a = i / rows,
      b = (i + 1) / rows
    const [p, q] = [y + (top - y) * a, y + (top - y) * b]
    const [m, n] = [w * (0.36 + 0.14 * a), w * (0.36 + 0.14 * b)]
    f.quad([-m, p, z + at(a)], [m, p, z + at(a)], [n, q, z + at(b)], [-n, q, z + at(b)])
    for (const s of sides) {
      const c: XYZ[] = [
        [s * m, p, z],
        [s * m, p, z + at(a)],
        [s * n, q, z + at(b)],
        [s * n, q, z],
      ]
      if (s > 0) f.quad(c[1], c[0], c[3], c[2])
      else f.quad(c[0], c[1], c[2], c[3])
    }
  }
  f.quad([-w * 0.36, y, z], [w * 0.36, y, z], [w * 0.36, y, z + 0.1], [-w * 0.36, y, z + 0.1])
  for (const x of [-0.1, 0, 0.1]) lobe(f, x, y + 0.2, z + 0.16, 0.035, 0.2, 0.05, 6, 2)
}

function wingFront(f: Mason, s: 1 | -1) {
  const { first, bay, bays, column: line, wall: pier, glass, foot } = wing
  const [inner, outer] = [porch.side + 2.25, pavilion.axis - pavilion.half]
  const [l, r] = span(s, inner, outer)
  const mid = (k: number) => s * (first + bay * (k + 0.5))
  f.use('stone', tone.low)
  wall(f, l, r, foot, plinth)
  // Basement lights, 1.36 m wide.
  const half = 0.68,
    [lo, hi] = [1.55, 3.3]
  const cuts = Array.from({ length: bays }, (_, k) => mid(k)).sort((a, b) => a - b)
  f.use('stone', tone.wall)
  const pitch = (level.string - level.plinth) / 6
  const low = level.plinth + pitch,
    high = level.plinth + 4 * pitch
  wall(f, l, r, foot, courses(level.plinth, low, pitch))
  const edges = [l, ...cuts.flatMap((x) => [x - half, x + half]), r]
  for (let i = 0; i < edges.length; i += 2) wall(f, edges[i], edges[i + 1], foot, courses(low, high, pitch))
  wall(f, l, r, foot, [
    [0, high],
    [0, level.string],
  ])
  for (const x of cuts)
    f.at(x, 0, 0, 0, () => {
      // Splayed joints of the flat arch.
      f.use('stone', tone.deep)
      for (const q of [-0.62, -0.38, 0.38, 0.62])
        f.quad(
          [q * 1.0 - 0.012, high + 0.02, foot + 0.004],
          [q * 1.0 + 0.012, high + 0.02, foot + 0.004],
          [q * 1.42 + 0.012, high + 0.72, foot + 0.004],
          [q * 1.42 - 0.012, high + 0.72, foot + 0.004],
        )
      f.use('stone', tone.wall)
      f.slab(rect(-half, low, half, high), foot - 0.5, 0.5, [
        rect(-half + 0.001, low + 0.001, half - 0.001, high - 0.001),
      ])
      f.use('stone', tone.pale)
      f.box(0, low - 0.02, foot - 0.2, half * 2 + 0.04, 0.09, 0.5)
      sash(f, rect(-half, low, half, high), foot - 0.45, { up: [0], across: [low + (hi - lo) * 0.62] })
      keystone(f, high - 0.12, foot)
    })
  belt(f, [
    [l, foot],
    [r, foot],
  ])
  // Terrace behind the balconies.
  f.use('stone', tone.pale)
  f.quad([l, level.sill, foot], [r, level.sill, foot], [r, level.sill, glass], [l, level.sill, glass])
  // The window wall with its carved panels.
  const open = { half: 1.16, head: 11.75 }
  const holes = cuts.map((x) => rect(x - open.half, level.sill - 0.01, x + open.half, open.head))
  f.use('stone', tone.wall)
  for (let i = 0; i <= bays; i++) {
    const a = i ? cuts[i - 1] + open.half : l,
      b = i < bays ? cuts[i] - open.half : r
    f.box((a + b) / 2, level.sill, pier - 0.5, b - a, open.head - level.sill, 1)
  }
  f.quad([l, open.head, pier], [r, open.head, pier], [r, level.architrave, pier], [l, level.architrave, pier])
  for (const [i, x] of cuts.entries()) {
    f.use('stone', tone.wall)
    f.quad(
      [x - open.half, open.head, glass],
      [x + open.half, open.head, glass],
      [x + open.half, open.head, pier],
      [x - open.half, open.head, pier],
    )
    sash(f, holes[i], glass, { up: [], across: [] })
    f.at(x, 0, 0, 0, () => {
      f.use('metal', 0x3a3b36)
      f.box(0, level.sill, glass + 0.03, 0.07, open.head - level.sill, 0.07)
      for (const y of [7.42, 9.58]) f.box(0, y, glass + 0.03, open.half * 2, 0.07, 0.07)
      f.use('stone', tone.pale)
      // Impost blocks at the head of the piers.
      for (const q of sides)
        run(
          f,
          [
            [q * (open.half + 0.19) - 0.19, pier - 0.6],
            [q * (open.half + 0.19) - 0.19, pier],
            [q * (open.half + 0.19) + 0.19, pier],
            [q * (open.half + 0.19) + 0.19, pier - 0.6],
          ],
          [
            [0, 11.18],
            [0.04, 11.2],
            [0.04, 11.36],
            [0.09, 11.42],
            [0.1, 11.52],
            [0, 11.54],
          ],
        )
      // Frame of the carved panel.
      wall(f, -1.36, 1.36, pier, [
        [0, 12.44],
        [0.07, 12.47],
        [0.09, 12.56],
        [0.05, 12.6],
        [0, 12.64],
      ])
      along(
        f,
        [
          [-1.3, pier],
          [1.3, pier],
        ],
        12.52,
        0.08,
        0.09,
        () => lobe(f, 0, 0, 0, 0.03, 0.035, 0.025, 5, 1),
      )
    })
    f.at(x, level.sill + 0.02, line + 0.42, 0, () => grille(f, bay - 1.42, 1.06))
  }
  // Ceiling of the gallery.
  f.use('stone', tone.low)
  f.quad(
    [l, level.architrave + 0.02, pier],
    [r, level.architrave + 0.02, pier],
    [r, level.architrave + 0.02, wing.face],
    [l, level.architrave + 0.02, wing.face],
  )
  for (let k = 0; k <= bays; k++) {
    const x = s * (first + bay * k)
    f.use('stone', tone.pale)
    run(
      f,
      [
        [x - 0.72, pier],
        [x - 0.72, line + 0.72],
        [x + 0.72, line + 0.72],
        [x + 0.72, pier],
      ],
      [
        [0.03, level.sill],
        [0.03, level.sill + 0.1],
        [0, level.sill + 0.13],
        [0, level.block],
        [-0.72, level.block + 0.001],
      ],
    )
    column(f, x, line)
    if (k) urn(f, x, wing.face - 0.5)
  }
  // Balustrade between the posts.
  const face = wing.face - 0.42
  f.use('stone', tone.wall)
  wall(f, l, r, face, [
    [0.1, level.cornice + 0.02],
    [0.1, level.parapet - 0.14],
    [0.06, level.parapet - 0.1],
    [0, level.parapet],
    [-0.3, level.parapet + 0.001],
  ])
  f.use('stone', tone.pale)
  wall(f, l, r, face, [
    [-0.32, level.coping - 0.17],
    [0.03, level.coping - 0.17],
    [0.05, level.coping - 0.12],
    [0.05, level.coping - 0.04],
    [0, level.coping],
    [-0.36, level.coping + 0.001],
    [-0.36, level.coping - 0.17],
  ])
  for (let k = 0; k < bays; k++) {
    const x = mid(k)
    for (const q of sides) f.box(x + q * 1.22, level.parapet, face - 0.15, 0.42, 0.78, 0.3)
    for (let i = 0; i < 9; i++) baluster(f, x + (i - 4) * 0.215, face - 0.15)
  }
}

// A round-headed window between piers, with archivolt, imposts and keystone.
export function archedBay(f: Mason, half: number, impost: number, halfWide: number, top: number, z: number) {
  const hole = [[-half, level.sill], [half, level.sill], ...arc(0, impost, half, 0, Math.PI, 20)]
  f.use('stone', tone.wall)
  f.slab(rect(-halfWide, level.sill - 0.001, halfWide, top), z - 0.6, 0.6, [
    hole.map(([x, y]) => [x, y === level.sill ? y + 0.001 : y]),
  ])
  f.use('stone', tone.pale)
  hoop(
    f,
    impost,
    [
      [half + 0.42, z],
      [half + 0.42, z + 0.08],
      [half + 0.34, z + 0.09],
      [half + 0.32, z + 0.05],
      [half + 0.17, z + 0.05],
      [half + 0.16, z + 0.025],
      [half, z + 0.025],
      [half, z - 0.3],
    ],
    0,
    Math.PI,
    24,
  )
  for (const q of sides) {
    const x = q * (half + 0.24)
    run(
      f,
      [
        [x - 0.26, z - 0.5],
        [x - 0.26, z],
        [x + 0.26, z],
        [x + 0.26, z - 0.5],
      ],
      [
        [0, impost - 0.36],
        [0.04, impost - 0.34],
        [0.04, impost - 0.17],
        [0.1, impost - 0.1],
        [0.11, impost - 0.01],
        [0, impost],
      ],
    )
  }
  f.at(0, impost + half + 0.1, z, 0, () => {
    f.box(0, -0.2, 0.12, 0.34, 0.72, 0.26, 0.02)
    lobe(f, 0, 0.36, 0.25, 0.17, 0.12, 0.12, 8, 2)
    lobe(f, 0, -0.08, 0.25, 0.1, 0.09, 0.07, 8, 2)
  })
  sash(f, hole, z - 0.5, { up: [-half / 2, 0, half / 2], across: [8.05, impost - 0.7, impost], arcs: 1 })
  f.use('metal', 0x3a3b36)
  f.box(0, 7.92, z - 0.44, half * 2, 0.1, 0.12)
}
// The wide low window beneath, under splayed voussoirs.
export function lowArch(f: Mason, half: number, halfWide: number, z: number) {
  const spring = 3.0,
    rise = 0.62
  const bow = (w: number, y: number, up: number, n = 14) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = 1 - (2 * i) / n
      return [t * w, y + up * (1 - t * t)]
    })
  const sill = 1.35
  const out = half + 0.42
  const outer = [[-out, level.plinth], [out, level.plinth], ...bow(out, spring + 0.1, rise + 0.2)]
  const pitch = (level.string - level.plinth) / 6
  // Courses stop at the opening, step by step.
  f.use('stone', tone.wall)
  for (let i = 0; i < 6; i++) {
    const y0 = level.plinth + pitch * i,
      y1 = y0 + pitch
    const t = (y1 - spring - 0.1) / (rise + 0.2)
    const w = t < 0 ? out : t < 1 ? out * Math.sqrt(1 - t) : 0
    const w0 = (() => {
      const u = (y0 - spring - 0.1) / (rise + 0.2)
      return u < 0 ? out : u < 1 ? out * Math.sqrt(1 - u) : 0
    })()
    for (const [a, b] of w0 ? [[-halfWide, -w0], [w0, halfWide]] : [[-halfWide, halfWide]])
      wall(f, a, b, z, courses(y0, y1, pitch))
    if (w0 > w) {
      // Fill between the step and the curve.
      const n = 5
      for (const q of sides)
        for (let k = 0; k < n; k++) {
          const a = w + ((w0 - w) * k) / n,
            b = w + ((w0 - w) * (k + 1)) / n
          const at = (x: number) => Math.min(y1, spring + 0.1 + (rise + 0.2) * (1 - (x / out) ** 2))
          const c: XYZ[] = [
            [q * a, at(a), z],
            [q * b, at(b), z],
            [q * b, y1, z],
            [q * a, y1, z],
          ]
          if (q > 0) f.quad(c[0], c[1], c[2], c[3])
          else f.quad(c[1], c[0], c[3], c[2])
        }
    }
  }
  f.use('stone', tone.deep)
  for (let k = -4; k <= 4; k++) {
    if (!k) continue
    const x = (k * out) / 4.6
    const y = spring + 0.12 + (rise + 0.2) * (1 - (x / out) ** 2)
    const d = 0.42
    f.quad(
      [x - 0.012, y, z + 0.004],
      [x + 0.012, y, z + 0.004],
      [x * (1 + d * 0.5) + 0.012, y + d, z + 0.004],
      [x * (1 + d * 0.5) - 0.012, y + d, z + 0.004],
    )
  }
  // Splayed reveal down to the light.
  const inner = [[-half, sill], [half, sill], ...bow(half, spring, rise)]
  f.use('stone', tone.pale)
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length
    f.quad(
      [outer[i][0], outer[i][1], z],
      [outer[j][0], outer[j][1], z],
      [inner[j][0], inner[j][1], z - 0.55],
      [inner[i][0], inner[i][1], z - 0.55],
    )
  }
  sash(f, inner, z - 0.55, { up: [-half * 0.66, -half * 0.33, 0, half * 0.33, half * 0.66], across: [2.1, 2.85] })
}

// Balcony on two scrolled consoles.
export function balcony(f: Mason, step: number) {
  const deep = step + 1.55,
    wide = 3.35
  const plate: Point[] = [
    [-wide, step + 0.3],
    [-wide, deep - 0.45],
    ...arc(-wide + 0.9, deep - 0.45, 0.45, Math.PI, Math.PI / 2, 5).map(([x, y]): Point => [x - 0.45, y]),
    ...arc(wide - 0.9, deep - 0.45, 0.45, Math.PI / 2, 0, 5).map(([x, y]): Point => [x + 0.45, y]),
    [wide, deep - 0.45],
    [wide, step + 0.3],
  ]
  f.use('stone', tone.pale)
  run(f, plate, [
    [-1.4, level.sill - 0.1],
    [-0.2, level.sill - 0.09],
    [-0.14, level.sill],
    [-0.05, level.sill + 0.06],
    [0, level.sill + 0.12],
    [0, level.sill + 0.26],
    [-0.03, level.sill + 0.28],
    [-1.4, level.sill + 0.29],
  ])
  f.at(0, level.sill + 0.3, deep - 0.12, 0, () => grille(f, 3.4, 1.12))
  for (const q of sides) {
    f.at(q * 2.42, level.sill + 0.3, deep - 0.16, 0, () => grille(f, 1.4, 1.12))
    f.at(q * (wide - 0.1), level.sill + 0.3, deep - 0.75, q * 90, () => grille(f, 1.1, 1.12))
    f.at(q * 2.55, 0, step + 0.3, 0, () => bracket(f))
  }
}

function pavilionFront(f: Mason, s: 1 | -1) {
  const { axis, half, front, step, breast } = pavilion
  f.at(s * axis, 0, 0, 0, () => {
    const back = step - 0.95
    // Foot of the projecting middle and of the corner piers.
    const foot: Point[] = [
      [-half, front],
      [-breast - 0.1, front],
      [-breast - 0.1, step + 0.3],
    ]
    const right = mirror(foot)
    const window = 2.12
    f.use('stone', tone.low)
    run(f, [...foot, [-window, step + 0.3]], plinth)
    run(f, [[window, step + 0.3], ...right], plinth)
    const pitch = (level.string - level.plinth) / 6
    f.use('stone', tone.wall)
    for (const path of [[...foot, [-window - 0.55, step + 0.3] as Point], [[window + 0.55, step + 0.3] as Point, ...right]])
      run(f, path, courses(level.plinth, level.string, pitch))
    lowArch(f, 1.67, window + 0.55, step + 0.3)
    f.use('stone', tone.low)
    f.quad([-window, 0, step + 0.42], [window, 0, step + 0.42], [window, 1.2, step + 0.42], [-window, 1.2, step + 0.42])
    belt(f, [...foot, ...right])
    balcony(f, step)
    // Blocks under the pairs, then the paired columns.
    for (const q of sides) {
      const [a, b] = span(q, 2.4, breast)
      f.use('stone', tone.pale)
      run(
        f,
        [
          [a, back],
          [a, step + 0.28],
          [b, step + 0.28],
          [b, back],
        ],
        [
          [0.03, level.sill],
          [0.03, level.sill + 0.1],
          [0, level.sill + 0.13],
          [0, level.block],
          [-0.9, level.block + 0.001],
        ],
      )
      for (const x of [3.12, 4.66]) column(f, q * x, step - 0.4)
    }
    // Channelled corner piers.
    f.use('stone', tone.pale)
    const corner: Point[] = [...foot.slice(0, 2), [-breast - 0.1, back - 0.6]]
    for (const path of [corner, mirror(corner)]) {
      f.use('stone', tone.pale)
      run(f, path, [
        [0.03, level.sill],
        [0.03, level.block],
        [0, level.block + 0.05],
        [0, level.base],
      ])
      f.use('stone', tone.wall)
      run(f, path, courses(level.base, level.architrave, 0.373))
    }
    archedBay(f, 1.86, 12.4, breast + 0.1, level.cornice + 2.4, back)
    // The upper wall runs into the gable, so trim it with the raking cornice.
    const e = entablature()
    for (const q of sides) {
      const [a, b] = span(q, 2.35, breast)
      const path: Point[] = [
        [a, back],
        [a, step + 0.12],
        [b, step + 0.12],
        ...(q > 0 ? ([[b, front]] as Point[]) : []),
      ]
      const whole: Point[] =
        q > 0
          ? [...path, [half, front]]
          : [
              [-half, front],
              [a, front],
              [a, step + 0.12],
              [b, step + 0.12],
              [b, back],
            ]
      f.use('stone', tone.pale)
      run(f, whole, e.architrave)
      f.use('stone', tone.wall)
      run(f, whole, e.frieze)
      f.use('stone', tone.pale)
      run(f, whole, e.cornice)
      modillions(f, whole)
    }
    gable(f, breast + 1.1, level.cornice, 2.75, step + 0.12)
    for (const q of sides) {
      urn(f, q * 3.6, front - 0.9, 0, level.post + 0.35)
      urn(f, q * (half - 0.42), front - 0.6, 0, level.post + 0.35)
    }
  })
}
// Raking cornice of a gable, its modillions and the wall behind.
export function gable(f: Mason, half: number, y: number, rise: number, z: number) {
  const slope = Math.atan2(rise, half)
  const long = Math.hypot(half, rise)
  const n = [-Math.sin(slope), Math.cos(slope)]
  const section: Point[] = [
    [0, -0.52],
    [0.14, -0.45],
    [0.15, -0.4],
    [0.15, -0.24],
    [0.68, -0.22],
    [0.68, -0.25],
    [0.72, -0.25],
    [0.72, -0.02],
    [0.78, 0.02],
    [0.9, 0.14],
    [0.9, 0.18],
    [-1.6, 0.2],
  ]
  for (const s of sides) {
    const at = (t: number, [o, h]: Point): XYZ => {
      // Mitred at the apex, cut upright.
      const x = -half + t * half,
        up = y + t * rise
      const k = h / n[1]
      return [-s * -x * 1, up + k, z + o].map((v, i) => (i ? v : s * -x)) as unknown as XYZ
    }
    f.use('stone', tone.pale)
    for (let i = 1; i < section.length; i++) {
      const [p, q] = [section[i - 1], section[i]]
      const c = [at(0, p), at(1, p), at(1, q), at(0, q)]
      if (s < 0) f.quad(c[0], c[1], c[2], c[3])
      else f.quad(c[1], c[0], c[3], c[2])
    }
    const count = Math.round(long / 0.4)
    for (let i = 1; i < count; i++) {
      const t = i / count
      const [x, up] = [s * half * (1 - t), y + rise * t - 0.33]
      f.box(x, up - 0.1, z + 0.4, 0.19, 0.2, 0.5, 0.012)
    }
  }
  // Fronton wall, kept behind the carved arms.
  f.use('stone', tone.wall)
  f.slab(
    [
      [-half, y - 0.1],
      [half, y - 0.1],
      [0, y + rise],
    ],
    z - 1,
    0.12,
    [],
    true,
  )
}
export function bracket(f: Mason) {
  f.use('stone', tone.pale)
  const w = 0.3
  const profile = [
    [0, 2.45],
    [0.16, 2.5],
    [0.22, 2.7],
    [0.16, 2.95],
    [0.22, 3.4],
    [0.45, 3.85],
    [0.85, 4.1],
    [1.02, 4.4],
    [0.98, 4.75],
    [0, 4.75],
  ]
  for (let i = 1; i < profile.length - 1; i++) {
    const [p, q] = [profile[i - 1], profile[i]]
    f.quad([-w, p[1], p[0]], [w, p[1], p[0]], [w, q[1], q[0]], [-w, q[1], q[0]])
  }
  f.at(0, 0, 0, 90, () => {
    f.slab(profile.map(([o, y]) => [-o, y]), -w, 2 * w, [], true)
  })
  for (const s of sides)
    f.at(s * w, 0, 0, s * 90, () => {
      const d = (z: number) => -s * z
      curl(f, d(0.7), 4.42, 0.3, 1.6, -Math.PI / 2, -s, 0.035, 18)
      curl(f, d(0.12), 2.72, 0.13, 1.4, Math.PI / 2, s, 0.025, 14)
    })
  // Leaf down its face, and husks below.
  for (let i = 0; i < 6; i++) lobe(f, 0, 4.45 - i * 0.14, 0.98 - i * 0.12, 0.2 - i * 0.02, 0.13, 0.07, 8, 2)
  for (let i = 0; i < 4; i++) lobe(f, 0, 2.42 - i * 0.1, 0.05, 0.13 - i * 0.03, 0.08, 0.1, 7, 2)
}

// The bowed end with three tall windows, seen from the entrance to the fair.
function pavilionEnd(f: Mason, s: 1 | -1) {
  const { axis, half, front, back, turn } = pavilion
  const bays = [-14.2, 0, 14.2]
  const edge = 21.6
  // Path pieces run left to right as seen from outside: back to front on the
  // left end and front to back on the right.
  const bend = (from: number, to: number, out: number, n = 6): Point[] =>
    Array.from({ length: n + 1 }, (_, i): Point => {
      const a = (from + ((to - from) * i) / n) / deg
      const r = bowRadius + out
      return [s * (axis + bowCentre + r * Math.cos(a)), r * Math.sin(a)]
    })
  const order2 = (path: Point[]) => (s > 0 ? path.reverse() : path)
  const limit = Math.asin(turn / bowRadius) * deg
  const whole = (out: number, proud = out): Point[] =>
    order2([
      [s * (axis + half + proud), back],
      ...bowed(-1, out).map(([, z], i, all): Point => {
        const a = Math.asin(Math.max(-1, Math.min(1, z / (bowRadius + out))))
        void i
        void all
        return [s * (axis + bowCentre + (bowRadius + out) * Math.cos(a)), z]
      }),
      [s * (axis + half + proud), front + (proud ? 0.0 : 0)],
    ])
  const low = whole(0.3)
  f.use('stone', tone.low)
  run(f, low, plinth)
  belt(f, low)
  // Channelled basement between the three lights.
  const pitch = (level.string - level.plinth) / 6
  const gap = 5.55
  const pieces: [number, number][] = [
    [-limit, bays[0] - gap],
    [bays[0] + gap, bays[1] - gap],
    [bays[1] + gap, bays[2] - gap],
    [bays[2] + gap, limit],
  ]
  for (const [a, b] of pieces) {
    f.use('stone', tone.wall)
    run(f, order2(bend(a, b, 0.3, 4)), courses(level.plinth, level.string, pitch))
  }
  for (const [z0, z1] of [
    [back, -turn],
    [turn, front],
  ])
    run(
      f,
      order2([
        [s * (axis + half + 0.3), z0],
        [s * (axis + half + 0.3), z1],
      ]),
      courses(level.plinth, level.string, pitch),
    )
  for (const a of bays) {
    const r = bowRadius + 0.3
    const chord = r * Math.cos(gap / deg),
      wide = r * Math.sin(gap / deg)
    const [x, z] = [s * (axis + bowCentre), 0]
    f.at(x, 0, z, s > 0 ? 90 - a - 180 : -90 + a + 180, () => {
      lowArch(f, 1.3, wide, chord)
      f.at(0, 0, chord, 0, () => keystone(f, 3.5, 0, 0.5))
    })
    const R = bowRadius - 1
    f.at(x, 0, z, s > 0 ? 90 - a - 180 : -90 + a + 180, () => {
      archedBay(f, 1.45, 11.95, R * Math.sin(7.1 / deg), level.architrave + 0.05, R * Math.cos(7.1 / deg) + 0.12)
      f.at(0, level.sill + 0.02, bowRadius - 0.12, 0, () => grille(f, 3.55, 1.1))
    })
  }
  for (const a of [-edge + 0.6, -7.1, 7.1, edge - 0.6]) {
    const r = bowRadius - 0.52
    f.at(s * (axis + bowCentre), 0, 0, s > 0 ? 90 - a - 180 : -90 + a + 180, () => {
      f.use('stone', tone.pale)
      run(
        f,
        [
          [-0.72, r - 0.6],
          [-0.72, r + 0.72],
          [0.72, r + 0.72],
          [0.72, r - 0.6],
        ],
        [
          [0.03, level.sill],
          [0.03, level.sill + 0.1],
          [0, level.sill + 0.13],
          [0, level.block],
          [-0.72, level.block + 0.001],
        ],
      )
      column(f, 0, r)
    })
  }
  // Channelled piers at both corners.
  for (const [a, b] of [
    [-limit, -edge - 0.6],
    [edge + 0.6, limit],
  ]) {
    f.use('stone', tone.pale)
    const p = (n = 4) => {
      const arcPath = bend(a, b, 0, n)
      const end: Point = a < 0 ? [s * (axis + half), back] : [s * (axis + half), front]
      return order2(a < 0 ? [end, ...arcPath] : [...arcPath, end])
    }
    run(f, p(), [
      [0.03, level.sill],
      [0.03, level.block],
      [0, level.block + 0.05],
      [0, level.base],
    ])
    f.use('stone', tone.wall)
    run(f, p(), courses(level.base, level.architrave, 0.373))
    // Return of the pier into the window wall.
    const q = a < 0 ? b : a
    const [c, d] = [bend(q, q, 0, 1)[0], bend(q, q, -1.1, 1)[0]]
    const ends = (a < 0) === s < 0 ? [c, d] : [d, c]
    run(f, ends, [
      [0, level.sill],
      [0, level.architrave],
    ])
  }
  f.use('stone', tone.low)
  // Soffit over the columns.
  const [i0, o0] = [bend(-edge - 1, edge + 1, -1.2, 14), bend(-edge - 1, edge + 1, 0, 14)]
  for (let i = 0; i < 14; i++) {
    const y = level.architrave + 0.02
    const c: XYZ[] = [
      [i0[i][0], y, i0[i][1]],
      [i0[i + 1][0], y, i0[i + 1][1]],
      [o0[i + 1][0], y, o0[i + 1][1]],
      [o0[i][0], y, o0[i][1]],
    ]
    if (s < 0) f.quad(c[0], c[1], c[2], c[3])
    else f.quad(c[3], c[2], c[1], c[0])
  }
  crown(f, whole(0))
  // Parapet with a post over each outer column. It stops behind the posts of the
  // pediment, whose carved field runs down between them (plates 17 and 18).
  const line = whole(-0.42)
  const stop = 2.6
  const post = Math.asin(stop / (bowRadius - 0.42)) * deg
  f.use('stone', tone.wall)
  for (const q of sides) {
    const at = bend(q * post, q * post, -0.42, 1)[0]
    const half = line.filter(([, z]) => z * q > stop)
    run(f, half[0][1] * half[0][1] > half.at(-1)![1] ** 2 ? [...half, at] : [at, ...half], [
      [0.1, level.cornice + 0.02],
      [0.1, level.parapet - 0.1],
      [0, level.parapet],
      [0, level.coping - 0.17],
      [0.05, level.coping - 0.12],
      [0.05, level.coping - 0.03],
      [-0.36, level.coping],
    ])
  }
  for (const a of [-limit + 0.4, -edge + 2, edge - 2, limit - 0.4])
    f.at(s * (axis + bowCentre), 0, 0, s > 0 ? 90 - a - 180 : -90 + a + 180, () =>
      urn(f, 0, bowRadius - 0.95),
    )
  f.at(s * (axis + bowCentre), 0, 0, -s * 90, () => endPediment(f, bowRadius - 0.36))
}

function porchFront(f: Mason) {
  const { side, block, front, shoulder } = porch
  const { y, cornice, soffit, plain, band, wall: inner } = arch
  const e = entablature()
  // Heavy foot with three rolls.
  const base: Point[] = [
    [0.42, 0],
    [0.42, 0.85],
    [0.36, 0.9],
    [0.36, 1.5],
    ...curve([0.44, 1.55], [0.44, 2.1], 0.34, 7),
    [0.34, 2.13],
    [0.34, 2.32],
    ...curve([0.4, 2.36], [0.4, 2.8], 0.34, 7),
    [0.28, 2.84],
    [0.24, 2.92],
    ...curve([0.3, 2.96], [0.3, 3.3], 0.34, 6),
    [0.18, 3.34],
    ...curve([0.16, 3.4], [0.06, 3.7], 0.25, 5),
    [0.06, 4.1],
    [0.12, 4.16],
    [0.3, 4.3],
    [0.34, 4.42],
    [0.34, 4.6],
    [0.1, 4.7],
    [0.08, level.sill],
    [0.03, level.sill + 0.02],
    [0.03, level.block],
    [-0.5, level.block + 0.002],
  ]
  for (const s of sides) {
    const at = (list: [number, number][]): Point[] => {
      const path = list.map(([x, z]): Point => [s * x, z])
      return s < 0 ? path : path.reverse()
    }
    const outline = at([
      [side, 9.5],
      [side, shoulder],
      [block, shoulder],
      [block, front],
      [6.42, front],
      [6.42, 14.05],
      [5.4, 14.05],
      [5.4, 13.1],
      [4.62, 13.1],
      [4.62, 12.55],
      [gate.half, 12.55],
      [gate.half, gate.z - 0.4],
    ])
    f.use('stone', tone.wall)
    run(f, outline, base)
    // Wall behind the columns, channelled on the flank.
    const wallZ = 14.15
    f.use('stone', tone.wall)
    run(
      f,
      at([
        [side, 9.5],
        [side, wallZ],
        [6.35, wallZ],
        [6.35, 12.95],
        [band, 12.95],
      ]),
      [
        [0.06, level.block],
        [0.06, level.block + 0.2],
        [0.12, level.block + 0.24],
        [0.02, level.base],
        [0, level.base + 0.02],
        [0, level.architrave],
      ],
    )
    for (const x of [7.17, 8.98]) column(f, s * x, porch.column - 0.12)
    column(f, s * 5.9, 13.4)
    // Entablature over the pair and round the re-entrant column.
    const over = at([
      [side, 9.5],
      [side, shoulder],
      [block - 0.03, shoulder],
      [block - 0.03, front],
      [6.45, front],
      [6.45, 13.95],
      [band - 0.14, 13.95],
      [band - 0.14, 12.6],
    ])
    f.use('stone', tone.pale)
    run(f, over, e.architrave)
    f.use('stone', tone.wall)
    run(f, over, e.frieze)
    const top = at([
      [side, 9.5],
      [side, shoulder],
      [block - 0.03, shoulder],
      [block - 0.03, front],
      [soffit + 0.1, front],
    ])
    f.use('stone', tone.pale)
    run(f, top, e.cornice)
    modillions(f, top)
    // Roof of the block, where the winged figure stands.
    f.box(s * 8.75, level.cornice, 12.5, 3.3, 0.35, 5.4)
    f.box(s * 9.05, level.cornice + 0.35, 13.6, 2.2, 0.42, 2.4, 0.03)
    // The hollow between wing and porch.
    const curveTo = (z: number) => {
      const p = hollow(-1, z)
      return s < 0 ? p : mirror(p)
    }
    const bow = curveTo(wing.foot)
    f.use('stone', tone.low)
    run(f, bow, plinth)
    f.use('stone', tone.wall)
    run(f, bow, courses(level.plinth, level.string, (level.string - level.plinth) / 6))
    belt(f, bow)
    f.use('stone', tone.wall)
    run(f, curveTo(wing.face - 0.75), courses(level.sill, level.architrave, 0.39))
    crown(f, curveTo(wing.face))
    f.use('stone', tone.wall)
    run(f, curveTo(wing.face - 0.42), [
      [0.1, level.cornice + 0.02],
      [0.1, level.parapet - 0.1],
      [0, level.parapet],
      [0, level.coping - 0.17],
      [0.05, level.coping - 0.12],
      [0.05, level.coping - 0.03],
      [-0.36, level.coping],
    ])
    // Sunk strip between the paired columns, ready for its hanging flowers.
    f.use('stone', tone.pale)
    const strip = rect(s * 8.07 - 0.4, 6.6, s * 8.07 + 0.4, 13.7)
    f.slab(strip, wallZ, 0.06, [rect(s * 8.07 - 0.36, 6.68, s * 8.07 + 0.36, 13.62)])
  }
  // The great arch, from its cornice in to the carved band.
  const N = 56
  const at = (section: Point[], from = 0, to = Math.PI, n = N) => hoop(f, y, section, from, to, n)
  f.use('stone', tone.pale)
  at([
    [cornice, 8.5],
    [cornice, 16.1],
    [cornice - 0.05, 16.14],
    [cornice - 0.12, 16.1],
    [cornice - 0.24, 15.98],
    [cornice - 0.27, 15.94],
    [cornice - 0.5, 15.94],
    [cornice - 0.5, 15.9],
    [cornice - 0.56, 15.38],
    [soffit + 0.16, 15.36],
    [soffit + 0.1, 15.28],
    [soffit, 15.24],
    [soffit, 15.1],
  ])
  for (let i = 0; i < 58; i++) {
    const a = ((i + 0.5) / 58) * Math.PI
    const r = cornice - 0.68
    f.at(r * Math.cos(a), y + r * Math.sin(a), 15.62, 0, () => {
      const c = Math.cos(a),
        d = Math.sin(a)
      // A block turned to the middle of the arch.
      const p = (u: number, v: number, w: number): XYZ => [u * c - v * d, u * d + v * c, w]
      const [U, V, W] = [0.12, 0.1, 0.24]
      f.quad(p(-U, V, W), p(-U, -V, W), p(U, -V, W), p(U, V, W))
      f.quad(p(-U, V, -W), p(-U, -V, -W), p(-U, -V, W), p(-U, V, W))
      f.quad(p(U, -V, W), p(-U, -V, W), p(-U, -V, -W), p(U, -V, -W))
      f.quad(p(-U, V, W), p(U, V, W), p(U, V, -W), p(-U, V, -W))
    })
  }
  f.use('stone', tone.wall)
  at([
    [soffit, 15.1],
    [plain, 15.02],
    [plain - 0.05, 14.96],
    [plain - 0.05, 14.05],
    [plain - 0.1, 13.95],
    [band + 0.12, 13.9],
  ])
  f.use('stone', tone.pale)
  at([
    [band + 0.12, 13.9],
    [band + 0.1, 13.98],
    [band + 0.03, 13.98],
    [band, 13.9],
    [band, 13.05],
    [band - 0.04, 12.98],
    [inner + 0.1, 12.78],
    [inner + 0.06, 12.84],
    [inner, 12.82],
    [inner, 12.2],
  ])
  // Eggs along the edge of the band.
  for (let i = 0; i < 120; i++) {
    const a = ((i + 0.5) / 120) * Math.PI
    lobe(f, (band + 0.08) * Math.cos(a), y + (band + 0.08) * Math.sin(a), 13.95, 0.05, 0.05, 0.05, 6, 1)
  }
  // The band runs down as a jamb on each side.
  for (const s of sides) {
    const c = (x: number, h: number, z: number): XYZ => [s * x, h, z]
    const strip = (a: number, za: number, b: number, zb: number) => {
      const q = [c(a, level.block, za), c(b, level.block, zb), c(b, y, zb), c(a, y, za)]
      if (s < 0) f.quad(q[0], q[1], q[2], q[3])
      else f.quad(q[1], q[0], q[3], q[2])
    }
    f.use('stone', tone.pale)
    strip(band, 13.05, band - 0.04, 12.98)
    strip(band - 0.04, 12.98, inner + 0.1, 12.78)
    strip(inner + 0.1, 12.78, inner + 0.06, 12.84)
    strip(inner + 0.06, 12.84, inner, 12.82)
    strip(inner, 12.82, inner, 12.2)
  }
  // Lunette over the door.
  const door = [
    [-gate.half, level.gate],
    [gate.half, level.gate],
    ...arc(0, gate.impost, gate.half, 0, Math.PI, 28),
  ]
  f.use('stone', tone.wall)
  f.slab(
    [[-inner, level.gate - 0.01], [inner, level.gate - 0.01], ...arc(0, y, inner, 0, Math.PI, 32)],
    gate.z - 0.6,
    12.2 - gate.z + 0.6,
    [door.map(([x, h]) => [x, h === level.gate ? h + 0.001 : h])],
  )
  f.use('stone', tone.pale)
  hoop(
    f,
    gate.impost,
    [
      [4.5, 12.2],
      [4.5, 12.56],
      [4.38, 12.6],
      [4.3, 12.55],
      [4.22, 12.47],
      [3.95, 12.46],
      [3.93, 12.5],
      [3.85, 12.5],
      [3.83, 12.42],
      [3.4, 12.4],
      [gate.half, 12.36],
      [gate.half, 11.6],
    ],
    0,
    Math.PI,
    40,
  )
  for (let i = 0; i < 64; i++) {
    const a = ((i + 0.5) / 64) * Math.PI
    lobe(f, 4.08 * Math.cos(a), gate.impost + 4.08 * Math.sin(a), 12.46, 0.07, 0.07, 0.04, 6, 1)
  }
  for (const s of sides) {
    const x = s * 3.94
    // Fluted pilaster and its capital.
    f.use('stone', tone.wall)
    f.box(x, level.block, 12.2, 1.08, gate.impost - 0.75 - level.block, 0.5, 0.02)
    f.use('stone', tone.deep)
    for (let i = -2; i <= 2; i++) f.box(x + i * 0.18, level.block + 0.35, 12.452, 0.085, 4.95, 0.004)
    f.use('stone', tone.pale)
    for (let i = -2; i <= 2; i++) {
      for (let k = 0; k < 9; k++) {
        lobe(f, x + i * 0.18, level.block + 0.5 + k * 0.17, 12.45, 0.034, 0.075, 0.035, 6, 1)
        lobe(f, x + i * 0.18, gate.impost - 2.55 + k * 0.17, 12.45, 0.034, 0.075, 0.035, 6, 1)
      }
    }
    run(
      f,
      [
        [x - 0.56, gate.z],
        [x - 0.56, 12.46],
        [x + 0.56, 12.46],
        [x + 0.56, gate.z],
      ],
      [
        [0, gate.impost - 0.78],
        [0.04, gate.impost - 0.76],
        [0.04, gate.impost - 0.68],
        [0, gate.impost - 0.66],
        [0.01, gate.impost - 0.36],
        ...curve([0.02, gate.impost - 0.34], [0.12, gate.impost - 0.18], -0.2, 4),
        [0.14, gate.impost - 0.16],
        [0.14, gate.impost - 0.03],
        [0, gate.impost],
      ],
    )
    for (let i = -3; i <= 3; i++)
      lobe(f, x + i * 0.15, gate.impost - 0.5, 12.47, 0.06, 0.13, 0.05, 7, 2)
  }
  // Tablet that carries the seated City, and its keystone.
  f.use('stone', tone.pale)
  run(
    f,
    [
      [-1.95, 12.2],
      [-1.95, 12.75],
      [1.95, 12.75],
      [1.95, 12.2],
    ],
    [
      [-0.3, 16.92],
      [0, 16.94],
      [0.03, 17.02],
      [0.12, 17.1],
      [0.14, 17.24],
      [-0.5, 17.26],
    ],
  )
  f.box(0, 15.6, 12.6, 0.78, 1.32, 0.62, 0.03)
  for (const s of sides) {
    f.box(s * 0.33, 15.6, 12.93, 0.1, 1.32, 0.06, 0.02)
    lobe(f, s * 0.34, 16.8, 12.95, 0.13, 0.13, 0.08, 8, 2)
  }
  stairs(f)
}
// A lower apron that follows the plan of the porch, then a flight that
// narrows upwards. Every tread is one long curve (album images 18, 28 and 29).
function stairs(f: Mason) {
  const rise = 0.161
  const apron = 5
  const low = (i: number): Point[] => {
    const o = -i * 0.36
    const c = 21.1 + o
    const w = 8.5
    const bulge = 3.9
    const R = (w * w + bulge * bulge) / (2 * bulge)
    const a0 = Math.asin(w / R)
    return [
      [-12.1 - o, 11],
      [-12.1 - o, c],
      ...Array.from({ length: 21 }, (_, k): Point => {
        const a = a0 * ((2 * k) / 20 - 1)
        return [R * Math.sin(a), c + bulge - R + R * Math.cos(a)]
      }),
      [12.1 + o, c],
      [12.1 + o, 11],
    ]
  }
  const nosing = (path: Point[], y: number, deep: number) => {
    run(f, path, [
      [-0.02, y - rise],
      [-0.02, y - 0.045],
      [0.012, y - 0.04],
      [0.015, y - 0.008],
      [0, y],
      [-deep, y],
    ])
  }
  f.use('stone', tone.step)
  for (let i = 0; i < apron; i++) nosing(low(i), rise * (i + 1), i === apron - 1 ? 6.5 : 0.4)
  f.quad([-10, rise * apron, 18.5], [10, rise * apron, 18.5], [10, rise * apron, 12], [-10, rise * apron, 12])
  const flight = Math.round((level.gate - rise * apron) / rise)
  const up = (level.gate - rise * apron) / flight
  for (let i = 0; i < flight; i++) {
    const t = i / (flight - 1)
    // Treads bow outwards less and less towards the door.
    const w = 7.05 - 3.55 * t
    const z = 19.4 - 7 * t - (i > 9 ? 0.55 : 0)
    const bulge = 1.55 * (1 - 0.62 * t)
    const path = Array.from({ length: 17 }, (_, k): Point => {
      const u = (k / 16) * 2 - 1
      return [u * w, z + bulge * (1 - u * u) - 0.4]
    })
    path.unshift([-w, z - 1.3])
    path.push([w, z - 1.3])
    const y = rise * apron + up * (i + 1)
    run(f, path, [
      [-0.02, y - up],
      [-0.02, y - 0.045],
      [0.012, y - 0.04],
      [0.015, y - 0.008],
      [0, y],
      [i === 9 ? -1.2 : i === flight - 1 ? -3 : -0.5, y],
    ])
  }
  // No cheeks: the ends of the steps stand free or die into the foot of the
  // porch, as the square-on album view shows.
  for (const s of sides) {
    // Pedestal of the group beside the flight.
    f.at(s * 8.05, 0, 17.5, 0, () => {
      const box = (w: number, d: number): Point[] => [
        [-w, -d],
        [-w, d],
        [w, d],
        [w, -d],
      ]
      const y = rise * apron
      f.use('stone', tone.pale)
      run(
        f,
        box(1.45, 1.1),
        [
          [0.22, y - 0.3],
          [0.22, y + 0.42],
          [0.1, y + 0.47],
          ...curve([0.1, y + 0.5], [-0.02, y + 0.68], -0.25, 5),
          [-0.05, y + 1.22],
          ...curve([-0.02, y + 1.26], [0.12, y + 1.4], 0.25, 4),
          [0.12, y + 1.5],
          [-0.02, y + 1.54],
          [-1.1, y + 1.56],
        ],
        true,
      )
      f.box(0, y + 1.5, 0, 2.4, 0.16, 1.8, 0.03)
      for (const q of sides)
        for (const w of sides) {
          f.at(q * 1.42, y + 0.95, w * 1.05, q * 45 * (w > 0 ? 1 : 3), () => {
            curl(f, 0, 0.12, 0.2, 1.4, -Math.PI / 2, 1, 0.035, 14)
            for (let i = 0; i < 4; i++) lobe(f, 0, 0.05 - i * 0.12, 0.02, 0.12 - i * 0.02, 0.1, 0.07, 7, 2)
          })
        }
    })
  }
}
// Hall seen through the gate: a pale vault that darkens inwards.
function hall(f: Mason) {
  f.use('stone', 0x3b3831)
  const w = 5.2,
    z0 = gate.z - 0.6,
    z1 = 0
  f.quad([-w, level.gate, z0], [w, level.gate, z0], [w, level.gate, z1], [-w, level.gate, z1])
  f.quad([-w, level.gate, z1], [w, level.gate, z1], [w, 17, z1], [-w, 17, z1])
  f.quad([-w, level.gate, z0], [-w, level.gate, z1], [-w, 17, z1], [-w, 17, z0])
  f.quad([w, level.gate, z1], [w, level.gate, z0], [w, 17, z0], [w, 17, z1])
  f.quad([-w, 17, z1], [w, 17, z1], [w, 17, z0], [-w, 17, z0])
}

// Coal smoke stays wherever rain does not reach, and lies on every ledge.
export function weather(form: Form) {
  const part = form.parts.get('stone')!
  for (let i = 0; i < part.count; i++) {
    const [y, up] = [part.p[i * 3 + 1], part.n[i * 3 + 1]]
    let k = 1
    if (up < -0.25) k = 0.62
    else if (up > 0.6 && y > 5) k = 0.72
    // Long shade under the great cornice, and splashed dirt at the foot.
    if (Math.abs(up) < 0.6) {
      if (y > 14.6 && y < 16.3) k *= 0.9
      if (y < 1.2) k *= 0.86
      if (y > 11.7 && y < 14.65) k *= 0.94
    }
    for (let j = 0; j < 3; j++) part.c[i * 3 + j] *= k
  }
}

export function petitFront() {
  const form = new Form(1900)
  const f = form as unknown as Mason
  for (const s of sides) {
    wingFront(f, s)
    const { axis, half } = pavilion
    const [l, r] = span(s, porch.side + 2.3, axis - half + 0.02)
    crown(f, [
      [l, wing.face],
      [r, wing.face],
    ])
    // The pavilion's return towards the wing.
    const x = s * (axis - half)
    const back: Point[] =
      s < 0
        ? [
            [x, pavilion.front],
            [x, wing.glass],
          ]
        : [
            [x, wing.glass],
            [x, pavilion.front],
          ]
    f.use('stone', tone.low)
    run(f, back, plinth)
    f.use('stone', tone.wall)
    run(f, back, courses(level.plinth, level.string, (level.string - level.plinth) / 6))
    belt(f, back)
    f.use('stone', tone.wall)
    run(f, back, courses(level.sill, level.architrave, 0.373))
    crown(f, back)
    pavilionFront(f, s)
    pavilionEnd(f, s)
  }
  porchFront(f)
  porchGate(f)
  crowns(f)
  hall(f)
  weather(form)
  return form
}
