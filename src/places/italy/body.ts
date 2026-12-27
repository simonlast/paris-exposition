import type { XYZ } from '../cours/form.ts'
import { hall, level, lions, wing } from './plan.ts'
import { along, arc, curve, lobe, run, type Mason, type Point } from './mould.ts'
import { egg, lily, meander, moulded, stone, tones } from './parts.ts'
import { antefix, rect } from './front.ts'

const both = [-1, 1]
const { half, shoulder, setback, back } = hall
const [S, F] = [shoulder, -setback]
const L = level

// Flanks, attic, wing and porch. The river flank is documented by the
// Lombardy print, Rol 751 and the aerial A-144_0025; the north flank is taken
// to match it. The west front follows Brasini's own elevation.
export function body(f: Mason) {
  plinth(f)
  cornices(f)
  attic(f)
  for (const s of both) {
    // Shoulder faces seen beside the front.
    f.at((s * (half + S)) / 2, 0, F, 0, () => stage(f, (S - half) / 2, s > 0 ? 1 : -1))
    const mid = (F + back) / 2
    f.at(s * S, 0, mid, s * -90, () => flank(f, (F - back) / 2, [0]))
    const z = (back + wing.joint) / 2
    f.at(s * wing.half, 0, z, s * -90, () =>
      flank(
        f,
        (back - wing.joint) / 2,
        wing.windows.map((w) => s * (z - w)),
      ),
    )
    f.at(s * wing.porch, 0, (wing.joint + wing.back) / 2, s * -90, () =>
      stage(f, (wing.joint - wing.back) / 2, 0),
    )
    // Plain returns where the masses step.
    f.use('travertine', tones.wall)
    f.at((s * (S + wing.half)) / 2, 0, back, 180, () => plain(f, (S - wing.half) / 2, L.band, L.meander))
    f.at((s * (wing.half + wing.porch)) / 2, 0, wing.joint, 0, () =>
      plain(f, (wing.porch - wing.half) / 2, L.band, L.middle),
    )
  }
  // A plain core stops daylight showing through the joints between castings.
  // The entrance hall fills the lower part of the front block.
  f.use('travertine', tones.shadow)
  f.box(0, 12.7, (back - 1.35) / 2, 2 * half - 0.8, L.crown - 12.7, -1.35 - back - 0.35)
  f.box(0, 0.8, (hollow - 35.9) / 2, 2 * wing.half - 1.2, L.middle - 0.8, hollow + 35.9)
  porch(f)
  roofs(f)
  bollards(f)
}
const hollow = -14.4
// What stands in for the hall while its doors are shut.
export function core(f: Mason) {
  f.use('travertine', tones.shadow)
  f.box(0, 0.8, (back - 1.35) / 2, 2 * half - 0.8, 11.9, -1.35 - back - 0.35)
  f.box(0, 0.8, (back + hollow) / 2, 2 * wing.half - 1.2, L.middle - 0.8, back - hollow)
}
const plain = (f: Mason, w: number, b: number, t: number) =>
  f.quad([-w, b, 0], [w, b, 0], [w, t, 0], [-w, t, 0])

const trace: Point[] = [
  [half, 0],
  [half, F],
  [S, F],
  [S, back],
  [wing.half, back],
  [wing.half, wing.joint],
  [wing.porch, wing.joint],
  [wing.porch, wing.back],
]
const mirror = (path: Point[]) => path.map(([x, z]): Point => [-x, z]).reverse()
function plinth(f: Mason) {
  f.use('marble', tones.trim)
  const north: Point[] = [[1.6, 0], ...trace, [3.3, wing.back]]
  for (const path of [north, mirror(north)]) {
    f.use('marble', tones.foot)
    moulded(f, path, ['footing'])
    f.use('marble', tones.trim)
    moulded(f, path, ['torus', 'bell', 'band'])
  }
  // Lilies mark the corners of the band.
  const spots: [number, number, number][] = [
    [half - 0.12, 0, 0],
    [half + 0.62, F, 0],
    [S, F - 0.15, -90],
    [S, F - 3.4, -90],
    [S, back + 3.4, -90],
    [S, back + 0.2, -90],
  ]
  for (const s of both)
    for (const [x, z, turn] of spots)
      f.at(s * x, L.band - 0.19, z, s * turn, () => f.at(0, 0, 0.205, 0, () => lily(f)))
  for (const s of both) for (const x of [1.78, 3.18]) f.at(s * x, L.band - 0.19, 0.915, 0, () => lily(f))
}
function cornices(f: Mason) {
  // Hall storeys first, then the cornice that becomes the eave of the wing.
  const sides = trace.slice(1)
  const loop: Point[] = [...sides, ...mirror(sides)]
  for (const path of [sides, mirror(sides)]) {
    f.use('marble', tones.trim)
    const low = path
    run(f, low, stone.string)
    run(f, low, stone.fillet)
  }
  f.use('marble', tones.trim)
  run(f, loop, stone.middle)
  egg(f, loop, L.middle + 0.17, 0.17, 0.4, 0.13)
  const top: Point[] = [
    [half, back],
    [S, back],
  ].map(([x, z]): Point => [x, z])
  const crown: Point[] = [
    [-half, 0],
    [half, 0],
    [half, F],
    [S, F],
    [S, back],
    [top[0][0], top[0][1]],
  ]
  const ring: Point[] = [[-half, back], [-S, back], [-S, F], [-half, F], ...crown]
  run(f, ring, stone.upper)
  egg(f, ring, L.egg + 0.155, 0.115, 0.137, 0.112)
  f.use('marble', tones.column)
  const key: Point[] = ring.slice(1, -1)
  f.use('marble', tones.wall)
  run(f, key, [
    [0.026, L.meander + 0.012],
    [0.026, L.egg - 0.012],
  ])
  f.use('marble', tones.column)
  meander(f, key, L.meander + 0.03, 0.17, 0.027, 0.165, 0.01)
}
function attic(f: Mason) {
  const base = L.lip - 0.1
  f.use('brick', tones.attic)
  f.quad([-half, base, 0], [half, base, 0], [half, L.attic, 0], [-half, L.attic, 0])
  for (const s of both)
    f.at(s * half, 0, back / 2, s * -90, () => {
      f.use('brick', tones.attic)
      plain(f, -back / 2, base, L.attic)
    })
  // The west wall above the wing is plain render with two small lights.
  f.at(0, 0, back, 180, () => {
    f.use('travertine', tones.wall)
    const holes = both.map((s) => rect(s * 3.9 - 0.61, 17.15, s * 3.9 + 0.61, 18.27))
    f.slab(rect(-half, 14, half, L.attic), -0.3, 0.3, holes)
    f.use('shade', 0x171513)
    for (const s of both) f.box(s * 3.9, 17.1, -0.3, 1.3, 1.2, 0.02)
    f.use('walnut', 0x5a4632)
    for (const s of both) f.box(s * 3.9, 17.15, -0.24, 0.05, 1.12, 0.05)
  })
  f.use('marble', tones.cornice)
  const ring: Point[] = [
    [-half, 0],
    [half, 0],
    [half, back],
    [-half, back],
  ]
  run(f, ring, stone.attic, true)
  // The square behind each mask is of the same stone as the wall and hardly shows on A47919S.
  f.use('marble', tones.cornice)
  for (const at of lionSites())
    f.at(...at, () => f.box(0, -lions.tall / 2, 0.03, lions.size, lions.tall, 0.07, 0.008))
}
// Middle of each lion head and its bearing.
export function lionSites(): [number, number, number, number][] {
  const o = 0.07
  return [
    ...lions.front.map((x): [number, number, number, number] => [x, lions.y, o, 0]),
    ...both.flatMap((s) =>
      lions.flank.map((d): [number, number, number, number] => [
        s * (half + o),
        lions.y,
        back / 2 + d,
        s * -90,
      ]),
    ),
  ]
}

// Coursed stone with sunk courses that end in roundels, between two x limits.
const courses = [2.83, 3.28, 3.74, 4.06, 4.55, 4.89, 5.36, 5.72, 6.16, 6.52, 7.02]
function rustic(f: Mason, a: number, b: number, bosses: number[]) {
  const w = b - a,
    c = (a + b) / 2
  f.use('travertine', tones.boss)
  f.quad([a, L.band, 0], [b, L.band, 0], [b, 7.42, 0], [a, 7.42, 0])
  for (let i = 0; i < courses.length - 1; i++) {
    const [y, Y] = [courses[i], courses[i + 1]]
    if (i % 2 === 0) {
      f.use('travertine', tones.course)
      f.box(c, y + 0.012, 0, w, Y - y - 0.024, 0.11, 0.014)
      continue
    }
    const m = (y + Y) / 2
    for (const x of bosses) {
      f.use('travertine', tones.course)
      f.box(x, y + 0.012, 0.01, Y - y, Y - y - 0.024, 0.09, 0.01)
      f.use('marble', tones.trim)
      f.at(x, m, 0.055, 0, () => {
        f.slab(arc(0, 0, 0.175, 0, 2 * Math.PI, 18).slice(0, -1), 0, 0.03)
        lobe(f, 0, 0, 0.03, 0.13, 0.13, 0.035, 12, 2)
      })
    }
    // Upright joints of the sunk course.
    f.use('travertine', tones.boss)
    const n = Math.max(1, Math.round((w - 1) / 1.35))
    for (let k = 0; k < n; k++) {
      const u = (w - 0.9) / n
      if (u > 0.5) f.box(a + 0.45 + u * (k + 0.5), y + 0.02, 0.012, u - 0.03, Y - y - 0.04, 0.05, 0.01)
    }
  }
  f.use('marble', tones.trim)
  f.box(c, 7.02, 0.02, w, 0.07, 0.13, 0.012)
}
function quoins(f: Mason, x: number, hand: number, b: number, t: number) {
  const n = Math.round((t - b) / 0.52),
    h = (t - b) / n
  f.use('travertine', tones.pier)
  for (let i = 0; i < n; i++) {
    const w = i % 2 ? 0.62 : 1
    f.box(x - (hand * w) / 2, b + i * h + 0.004, 0, w, h - 0.008, 0.03)
  }
}
// One undivided bay. `open` names the free edge that carries the roundels.
function stage(f: Mason, w: number, open: number) {
  rustic(f, -w, w, open ? [open * (w - 0.24)] : [-w + 0.3, w - 0.3])
  f.use(open ? 'travertine' : 'brick', open ? tones.pier : tones.brick)
  const top = open ? L.meander : L.middle
  plain(f, w, 7.42, top)
  if (!open) for (const s of both) quoins(f, s * w, s, L.string, 13.6)
}
function flank(f: Mason, w: number, windows: number[]) {
  const frame = 2.12
  const stops = [-w, ...[...windows].sort((a, b) => a - b).flatMap((c) => [c - frame, c + frame]), w]
  for (let i = 0; i < stops.length; i += 2) {
    const [a, b] = [stops[i], stops[i + 1]]
    rustic(f, a, b, i === 0 ? [a + 0.24] : i === stops.length - 2 ? [b - 0.24] : [])
  }
  f.use('brick', tones.brick)
  const upper = Math.abs(w - (F - back) / 2) < 0.01 ? L.meander : L.middle
  const holes = windows.map((c) => rect(c - 1.7, L.string + 0.05, c + 1.7, 10.95))
  f.slab(rect(-w, 7.42, w, upper), -0.25, 0.25, holes)
  for (const s of both) {
    quoins(f, s * w, s, L.string, 13.62)
    if (upper > L.middleLip) quoins(f, s * w, s, L.middleLip, L.meander)
  }
  for (const c of windows) f.at(c, 0, 0, 0, () => opening(f, frame))
}
// Window under a corniced panel, from the Lombardy print. The figures and
// festoon of the panel wait for the carving method.
function opening(f: Mason, frame: number) {
  const n = { half: 0.8, sill: 3.12, spring: 5.72 }
  const hole = [[-n.half, n.sill], [n.half, n.sill], ...arc(0, n.spring, n.half, 0, Math.PI, 22)]
  const o = 0.16
  f.use('travertine', tones.course)
  f.slab(rect(-frame, L.band, frame, L.frieze), -0.45, 0.45 + o, [hole])
  f.use('marble', tones.trim)
  // Raised margin round the arch, sill, shoulders and roundels.
  const w = n.half + 0.16
  const rim = [[-w, n.sill], [w, n.sill], ...arc(0, n.spring, w, 0, Math.PI, 22)]
  f.slab(rim, o, 0.04, [hole])
  f.box(0, L.band + 0.06, o + 0.03, 2 * w + 0.3, 0.24, 0.2, 0.02)
  for (const s of both) {
    f.box(s * (frame - 0.21), L.band, o, 0.42, L.frieze - L.band, 0.12, 0.014)
    f.at(s * 1.22, 6.62, o, 0, () => {
      f.slab(arc(0, 0, 0.23, 0, 2 * Math.PI, 20).slice(0, -1), 0, 0.045)
      lobe(f, 0, 0, 0.045, 0.16, 0.16, 0.05, 14, 3)
    })
  }
  f.box(0, 7.02, o, 2 * frame - 0.84, 0.07, 0.1, 0.012)
  // Grille of square bars with rings, before dark leaded glass.
  f.use('shade', 0x11151a)
  f.slab(hole, -0.45, 0.02)
  f.use('iron', 0x24211e)
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.27,
      top = n.spring + Math.sqrt(Math.max(0, n.half ** 2 - x ** 2))
    f.box(x, n.sill, -0.16, 0.022, top - n.sill, 0.022)
  }
  for (let j = 0; j < 9; j++) {
    const y = n.sill + 0.2 + j * 0.37
    const e = y > n.spring ? Math.sqrt(Math.max(0, n.half ** 2 - (y - n.spring) ** 2)) : n.half
    f.box(0, y, -0.15, 2 * e, 0.022, 0.018)
    if (y + 0.18 < n.spring)
      for (const x of [-0.405, -0.135, 0.135, 0.405])
        f.tube(
          arc(x, y + 0.195, 0.085, 0, 2 * Math.PI, 10).map(([X, Y]): XYZ => [X, Y, -0.14]),
          0.008,
          4,
        )
  }
  // Panel over the string course: sunk field, stepped head with small ears.
  const P = { half: 1.7, foot: L.string, head: 10.95 }
  f.use('travertine', tones.wall)
  f.slab(rect(-P.half - 0.25, P.foot, P.half + 0.25, P.head + 0.1), -0.2, 0.28, [
    rect(-P.half, P.foot + 0.3, P.half, P.head - 0.12),
  ])
  f.use('marble', tones.tablet)
  f.quad(
    [-P.half, P.foot + 0.3, -0.12],
    [P.half, P.foot + 0.3, -0.12],
    [P.half, P.head - 0.12, -0.12],
    [-P.half, P.head - 0.12, -0.12],
  )
  f.use('marble', tones.trim)
  f.box(0, P.foot, 0.08, 2 * P.half + 0.7, 0.3, 0.3, 0.02)
  const head: Point[] = [
    [0, 10.9],
    [0.03, 10.92],
    [0.03, 11.06],
    ...curve([0.05, 11.08], [0.16, 11.2], 0.22, 4),
    [0.2, 11.21],
    [0.2, 11.31],
    [0, 11.36],
    [-0.3, 11.38],
  ]
  const e = P.half + 0.42
  run(
    f,
    [
      [-e, 0],
      [-e, 0.08],
      [e, 0.08],
      [e, 0],
    ],
    head,
  )
  for (const s of both) f.box(s * (P.half + 0.22), 10.55, 0.05, 0.3, 0.36, 0.18, 0.02)
}

// West front: a triumphal arch between two iron-barred lights.
function porch(f: Mason) {
  f.at(0, 0, wing.back, 180, () => {
    const w = wing.porch
    const arch = { half: 1.85, spring: 5.45 }
    const jamb = arch.half + 1.4
    const lights = both.map((s) => {
      const c = s * 4.75
      return [[c - 0.45, 3.5], [c + 0.45, 3.5], ...arc(c, 5.1, 0.45, 0, Math.PI, 14)]
    })
    for (const s of both) {
      const [a, b] = s < 0 ? [-w, -jamb] : [jamb, w]
      const c = s * 4.75
      // Coursed wall left open round the light.
      const inner = s < 0 ? [a, c - 0.75, c + 0.75, b] : [a, c - 0.75, c + 0.75, b]
      rustic(f, inner[0], inner[1], [s < 0 ? inner[0] + 0.24 : inner[0] + 0.24])
      rustic(f, inner[2], inner[3], [inner[3] - 0.24])
      f.use('travertine', tones.course)
      f.slab(rect(c - 0.75, L.band, c + 0.75, L.frieze), -0.4, 0.45, [lights[s < 0 ? 0 : 1]])
      f.use('shade', 0x11151a)
      f.box(c, 3.4, -0.4, 1, 2.3, 0.02)
      f.use('iron', 0x24211e)
      for (const x of [-0.24, 0, 0.24]) f.box(c + x, 3.5, -0.12, 0.02, 1.95, 0.02)
      for (let i = 0; i < 6; i++)
        f.tube(
          arc(c, 3.75 + i * 0.3, 0.14, 0, 2 * Math.PI, 12).map(([x, y]): XYZ => [x, y, -0.11]),
          0.009,
          4,
        )
    }
    // Upper wall in large squared blocks.
    f.use('travertine', tones.pier)
    const round = arc(0, arch.spring, arch.half, 0, Math.PI, 28)
    f.slab(
      [
        [-jamb, 0],
        [-arch.half, 0],
        ...round.slice().reverse(),
        [arch.half, 0],
        [jamb, 0],
        [jamb, L.frieze],
        [-jamb, L.frieze],
      ],
      -0.9,
      0.9,
    )
    f.slab(rect(-w, L.frieze, w, L.middle), -0.4, 0.4, [])
    // Archivolt with voussoirs.
    f.use('marble', tones.trim)
    for (let i = 0; i < 13; i++) {
      const [p, q] = [(i * Math.PI) / 13 + 0.006, ((i + 1) * Math.PI) / 13 - 0.006]
      const inner = arc(0, arch.spring, arch.half, p, q, 3),
        outer = arc(0, arch.spring, arch.half + 0.42, q, p, 3)
      f.slab([...inner, ...outer], 0, 0.07)
    }
    // Piers in three framed stages.
    for (const s of both) {
      const c = s * (arch.half + 0.7)
      const pier: Point[] = [
        [c - 0.7, 0],
        [c - 0.7, 0.26],
        [c + 0.7, 0.26],
        [c + 0.7, 0],
      ]
      f.use('marble', tones.trim)
      run(f, pier, [
        [0.08, 0],
        [0.08, 1.05],
        [0.03, 1.12],
        [0.03, 1.38],
        [0.1, 1.42],
        [0.1, 1.5],
        [0, 1.56],
        [0, 3.3],
        [0.1, 3.38],
        [0.1, 3.5],
        [0, 3.56],
        [0, 5.3],
        [0.12, 5.38],
        [0.12, 5.5],
        [0, 5.56],
        [0, 7.72],
        [0.08, 7.78],
        [0.08, 8.05],
        [0, 8.1],
        [-0.3, 8.12],
      ])
      for (const [y, Y] of [
        [1.72, 3.18],
        [3.72, 5.16],
        [5.72, 7.58],
      ]) {
        f.slab(rect(c - 0.56, y, c + 0.56, Y), 0.255, 0.04, [
          rect(c - 0.47, y + 0.09, c + 0.47, Y - 0.09),
        ])
        f.use('travertine', tones.shadow)
        f.quad(
          [c - 0.47, y + 0.09, 0.263],
          [c + 0.47, y + 0.09, 0.263],
          [c + 0.47, Y - 0.09, 0.263],
          [c - 0.47, Y - 0.09, 0.263],
        )
        f.use('marble', tones.trim)
      }
    }
    // Entablature, inscribed attic and its small cornice.
    const wide: Point[] = [
      [-jamb, 0],
      [-jamb, 0.2],
      [jamb, 0.2],
      [jamb, 0],
    ]
    run(f, wide, [
      [0, 8.1],
      [0, 8.72],
      [0.06, 8.78],
      ...curve([0.06, 8.8], [0.2, 8.95], -0.18, 4),
      [0.36, 8.98],
      [0.36, 9.12],
      ...curve([0.38, 9.14], [0.5, 9.28], 0.2, 4),
      [0.5, 9.3],
      [-0.1, 9.42],
    ])
    egg(f, wide, 8.88, 0.17, 0.2, 0.08)
    run(f, wide, [
      [-0.08, 9.36],
      [-0.08, 9.62],
      [-0.12, 9.66],
      [-0.12, 11.05],
      ...curve([-0.08, 11.1], [0.08, 11.27], 0.2, 4),
      [0.1, 11.35],
      [-0.2, 11.42],
    ])
    // Vaulted porch and its inner door, in shade.
    const deep = -3.4
    f.use('travertine', tones.niche)
    const inside = [...round, [-arch.half, 0]]
    let [px, py] = [arch.half, 0]
    for (const [x, y] of inside) {
      f.quad([px, py, -0.9], [px, py, deep], [x, y, deep], [x, y, -0.9])
      ;[px, py] = [x, y]
    }
    f.slab([[-arch.half, 0], [arch.half, 0], ...round], deep - 0.02, 0.02)
    f.use('marble', tones.trim)
    f.slab(rect(-1.25, 0, 1.25, 4.55), deep, 0.06, [rect(-1, 0.02, 1, 4.2)])
    f.use('walnut', 0x6a4527)
    for (const s of both) {
      f.box(s * 0.5, 0.02, deep + 0.02, 0.97, 4.18, 0.03)
      for (let i = 0; i < 4; i++) f.box(s * 0.5, 0.2 + i * 1, deep + 0.045, 0.72, 0.8, 0.03, 0.012)
    }
    f.use('marble', tones.step)
    f.box(0, 0, -1.4, 3.7, 0.12, 4)
    f.box(0, 0, 0.45, 4.2, 0.08, 0.5, 0.012)
    gates(f, arch.half)
  })
}
// Iron gates folded back against the porch, drawn after the 1:50 sheet.
function gates(f: Mason, half: number) {
  f.use('iron', 0x26231f)
  for (const s of both)
    f.at(s * (half - 0.06), 0.14, -0.95, s * 82, () => {
      const w = half - 0.12
      f.at(s < 0 ? w / 2 : -w / 2, 0, 0, 0, () => {
        f.box(0, 0.05, 0, w, 0.42, 0.012)
        for (const y of [0.05, 0.47, 1.35, 2.5]) f.box(0, y, 0, w, 0.035, 0.035)
        for (const x of [-w / 2, 0, w / 2]) f.box(x, 0, 0, 0.04, x ? 2.75 : 3.1, 0.04)
        for (const q of both)
          for (let i = 0; i < 6; i++)
            f.bar([q * 0.03, 0.5 + i * 0.15, 0], [q * (w / 2), 0.38 + i * 0.15 + 0.35, 0], 0.02)
        for (const q of both)
          for (let j = 0; j < 4; j++)
            for (const e of both) {
              const c = q * 0.42 + e * 0.17,
                y = 1.55 + j * 0.27
              const curl: XYZ[] = Array.from({ length: 15 }, (_, i) => {
                const t = i / 14,
                  a = e * t * 3 * Math.PI
                return [
                  c + 0.12 * (1 - 0.75 * t) * Math.cos(a),
                  y + 0.12 * (1 - 0.75 * t) * Math.sin(a),
                  0,
                ]
              })
              f.tube(curl, 0.01, 4)
            }
      })
    })
}

// Pan and cover tiles on one slope. s runs along the eave, t up the slope.
const course = 0.42
type Slope = { half: number; rise: number; reach: (s: number) => number; from?: number }
function slope(f: Mason, { half: w, rise, reach, from = -w }: Slope) {
  const l = Math.hypot(1, rise),
    [c, n] = [1 / l, rise / l]
  const at = (s: number, t: number, up: number): XYZ => [s, t * n + up * c, -t * c + up * n]
  const rows = Math.max(1, Math.round((w - from) / 0.39)),
    pitch = (w - from) / rows
  for (let i = 0; i < rows; i++) {
    const s = from + (i + 0.5) * pitch
    const [a, b] = [s - pitch / 2, s + pitch / 2]
    const [ra, rb] = [reach(a) * l, reach(b) * l]
    f.use('tile', 0x8d7966)
    f.quad(at(a, 0, 0), at(b, 0, 0), at(b, Math.max(0, rb), 0), at(a, Math.max(0, ra), 0))
    const top = reach(s) * l
    const count = Math.ceil(top / course)
    for (let k = 0; k < count; k++) {
      const t = k * course,
        e = Math.min(top, t + course + 0.04)
      const tone = f.vary(0.17)
      f.use('tile', f.random() < 0.12 ? 0x9b7a60 : 0xb09a83, tone)
      const r = 0.1,
        q = 0.078
      for (let j = 0; j < 4; j++) {
        const p = (m: number, front: boolean): XYZ => {
          const g = (m * Math.PI) / 4,
            R = front ? r : q
          return at(s + R * Math.cos(g), front ? t : e, R * Math.sin(g) + (front ? 0.022 : 0))
        }
        f.quad(p(j, true), p(j + 1, true), p(j + 1, false), p(j, false))
      }
    }
  }
}
function hip(f: Mason, a: XYZ, b: XYZ, r = 0.13) {
  f.use('tile', 0xc4b6a2)
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.45)
  const at = (t: number): XYZ => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ]
  for (let i = 0; i < n; i++)
    f.tube([at(i / n), at(Math.min(1, (i + 1.08) / n))], (t) => r * (1 - 0.15 * t), 8)
}
function roofs(f: Mason) {
  // Hall. Four equal slopes meet a short ridge along the front.
  const o = 0.06,
    y = L.eave
  const [w, d] = [half + o, -back / 2 + o]
  const rise = (L.ridge - y) / d
  f.use('tile', 0xa8937d)
  const ring: Point[] = [
    [-half, 0],
    [half, 0],
    [half, back],
    [-half, back],
  ]
  run(
    f,
    ring,
    [
      [0, y - 0.05],
      [o, y - 0.03],
      [o, y],
    ],
    true,
  )
  f.at(0, 0, back / 2, 0, () => {
    const long = { half: w, rise, reach: (s: number) => Math.min(d, w - Math.abs(s)) }
    const end = { half: d, rise, reach: (s: number) => d - Math.abs(s) }
    f.at(0, y, d, 0, () => slope(f, long))
    f.at(0, y, -d, 180, () => slope(f, long))
    f.at(w, y, 0, -90, () => slope(f, end))
    f.at(-w, y, 0, 90, () => slope(f, end))
    for (const s of both) {
      for (const q of both) hip(f, [s * w, y + 0.06, q * d], [s * (w - d), L.ridge + 0.06, 0])
    }
    hip(f, [-(w - d), L.ridge + 0.07, 0], [w - d, L.ridge + 0.07, 0], 0.15)
  })
  // A low upstand of tiles carries the antefixes, with a dark gap at its head.
  f.use('tile', 0x8d7a6c)
  run(
    f,
    ring,
    [
      [0.15, L.crown + 0.03],
      [0.15, y - 0.055],
      [0.13, y - 0.05],
      [0.06, y - 0.045],
    ],
    true,
  )
  f.use('tile', 0xa99a87)
  along(f, ring, y - 0.02, o + 0.1, 0.39, () => antefix(f, 0.086), true)
  // Small tiles on the lip of the coping and over the front cornice.
  for (const [at, out] of [
    [L.crown, 0.35],
    [L.lip, 0.35],
  ] as const) {
    f.use('tile', 0xb7a690)
    const path = at === L.crown ? ring : ring.slice(0, 2)
    along(
      f,
      path,
      at - 0.01,
      out - 0.09,
      0.42,
      () => f.box(0, 0, 0, 0.13, 0.07, 0.2, 0.02),
      at === L.crown,
    )
  }
  // Tiled ledge where the attic stands back from each flank.
  for (const s of both) {
    const reachIn = S + 0.36 - half
    f.at(s * (S + 0.36), L.lip, (F + back) / 2, s * -90, () => {
      const w = (F - back) / 2 + 0.36
      slope(f, { half: w, rise: 0.36, reach: (q) => Math.min(reachIn, w + s * q) })
      f.use('tile', 0xa99a87)
      along(
        f,
        [
          [-w, 0],
          [w, 0],
        ],
        0,
        0,
        0.42,
        () => antefix(f, 0.11),
      )
    })
    f.at(s * (S + 0.36 - reachIn / 2), L.lip, F + 0.36, 0, () =>
      slope(f, { half: reachIn / 2, rise: 0.36, reach: (q) => Math.max(0, reachIn / 2 - s * q) }),
    )
  }
  // Wing, hipped at the west end and butting against the hall.
  const e = wing.half + 0.44,
    p = wing.porch + 0.44
  const tail = wing.back - 0.44
  const pitch = 0.38
  const eave = L.middleLip + 0.02
  const length = back - tail
  const ridge = eave + pitch * p
  for (const s of both) {
    f.at(s * p, eave, (back + tail) / 2, s * -90, () => {
      const w = length / 2
      // West is towards +x here on the north side and -x on the south.
      slope(f, { half: w, rise: pitch, reach: (q) => Math.min(p, w - s * q) })
      f.use('tile', 0xa99a87)
      along(
        f,
        [
          [-w, 0],
          [w, 0],
        ],
        -0.02,
        0,
        0.39,
        () => antefix(f, 0.105),
      )
    })
    hip(f, [s * p, eave + 0.06, tail], [0, ridge + 0.06, tail + p])
  }
  f.at(0, eave, tail, 180, () => {
    slope(f, { half: p, rise: pitch, reach: (q) => p - Math.abs(q) })
    f.use('tile', 0xa99a87)
    along(
      f,
      [
        [-p, 0],
        [p, 0],
      ],
      -0.02,
      0,
      0.39,
      () => antefix(f, 0.105),
    )
  })
  hip(f, [0, ridge + 0.07, tail + p], [0, ridge + 0.07, back], 0.15)
  // Soffit between the wing wall and the wider eave of the porch.
  f.use('marble', tones.trim)
  for (const s of both)
    f.box((s * (e + p)) / 2, eave - 0.06, (back + wing.joint) / 2, p - e + 0.02, 0.05, back - wing.joint)
}
// Round-headed stone bollards against the foot of the walls.
function bollards(f: Mason) {
  f.use('travertine', tones.course)
  const post = (x: number, z: number) =>
    f.lathe(
      x,
      z,
      [
        [0, 0.3],
        [0.1, 0.3],
        [0.92, 0.275],
        [0.93, 0.29],
        [0.98, 0.29],
        [0.99, 0.275],
        ...Array.from({ length: 6 }, (_, i) => [
          1.08 + 0.27 * Math.sin((i * Math.PI) / 10),
          0.27 * Math.cos((i * Math.PI) / 10),
        ]),
        [1.35, 0.001],
      ],
      18,
    )
  for (const s of both) {
    post(s * 8.35, 0.72)
    post(s * 9.02, 0.35)
    post(s * 9.75, -0.45)
    for (const z of [-3.2, -5.4, -7.8, -10.4]) post(s * 9.72, z)
  }
}
