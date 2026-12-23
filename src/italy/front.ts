import { raised, type Form, type XYZ } from '../cours/form.ts'
import { column, hall, ledge, level, nicheStatue, platform, steps } from './plan.ts'
import { along, arc, cap, curve, lobe, run, type Mason, type Point } from './mould.ts'
import { bead, egg, meander, stone, tones } from './parts.ts'
import { romanLine } from '../signs/roman.ts'

const both = [-1, 1]
const { recess, bay, setback } = hall

// The entrance front. Everything here is read from A47919S, A47918S and
// A45523S, with plan depths from Brasini's sheet.
export function entrance(f: Mason) {
  approach(f)
  walls(f)
  for (const s of both) {
    f.at(s * column.x, 0, 0, 0, () => pedestal(f))
    f.at(s * column.x, 0, column.z, 0, () => shaft(f, s < 0 ? 'ITALIA' : 'SACRA'))
    f.at(s * column.x, 0, 0, 0, () => impost(f))
  }
  canopy(f)
  tablet(f)
  doorway(f)
}

function approach(f: Mason) {
  f.use('marble', tones.step)
  const { count, rise, tread, landing, half, spread } = steps
  for (let i = 0; i < count; i++) {
    const w = i > 2 ? ledge : half - i * spread,
      d = landing + (count - 1 - i) * tread
    // A rounded nosing over a small shadow line.
    const y = i * rise
    const path: Point[] = [
      [-w, 0],
      [-w, d],
      [w, d],
      [w, 0],
    ]
    run(f, path, [
      [-0.03, y],
      [-0.03, y + rise - 0.055],
      ...curve([-0.012, y + rise - 0.055], [-0.012, y + rise], -0.5, 4),
      [-0.03, y + rise],
    ])
    f.quad([-w, y + rise, d - 0.03], [w, y + rise, d - 0.03], [w, y + rise, 0], [-w, y + rise, 0])
  }
  const p = platform
  for (const s of both) {
    const a = s * (half - 0.2),
      b = s * p.half
    const [l, r] = [Math.min(a, b), Math.max(a, b)]
    f.box((l + r) / 2, 0, p.depth / 2, r - l, p.rise, p.depth, 0.018)
    // Upright face between the kerb and the ledge.
    const face = landing + tread - 0.05,
      [c, e] = [Math.min(s * 1.8, s * (ledge - 0.05)), Math.max(s * 1.8, s * (ledge - 0.05))]
    f.box((c + e) / 2, p.rise, face / 2, e - c, 3 * rise - p.rise, face, 0.006)
    // A short granite post stands loose on the kerb on either side.
    f.use('travertine', 0x74685a)
    f.lathe(
      s * 5.3,
      2.05,
      [
        [p.rise, 0.19],
        [p.rise + 0.82, 0.165],
        [p.rise + 0.9, 0.13],
        [p.rise + 0.93, 0.001],
      ],
      14,
    )
    f.use('marble', tones.step)
  }
}

function walls(f: Mason) {
  const z = -setback
  for (const s of both) {
    const mid = (s * (hall.half + recess)) / 2,
      wide = hall.half - recess
    f.use('travertine', tones.pier)
    f.box(mid, level.band, z / 2, wide, level.meander + 0.05 - level.band, setback)
    // Lower part of the recess, a framed blank panel under a corniced head.
    const [a, b] = [s * bay, s * recess]
    const [l, r] = [Math.min(a, b), Math.max(a, b)]
    f.use('travertine', tones.wall)
    const panel = s > 0 ? [3.2, 5.95] : [-5.95, -3.2]
    f.slab(rect(l, level.band, r, level.string), z - 0.2, 0.2, [
      rect(panel[0], level.base, panel[1], 6.72),
    ])
    f.quad(
      [panel[0], level.base, z - 0.06],
      [panel[1], level.base, z - 0.06],
      [panel[1], 6.72, z - 0.06],
      [panel[0], 6.72, z - 0.06],
    )
    f.use('marble', tones.trim)
    const head: Point[] = [
      [0.02, 6.72],
      [0.05, 6.76],
      ...curve([0.05, 6.84], [0.13, 6.95], 0.25, 4),
      [0.13, 7],
      [0, 7.01],
    ]
    const ends: Point[] = [
      [panel[0] - 0.12, z],
      [panel[0] - 0.12, z + 0.001],
      [panel[1] + 0.12, z + 0.001],
      [panel[1] + 0.12, z],
    ]
    run(f, ends, head)
    // Roman brick above, pierced by a round-headed niche.
    const c = s * 4.71,
      n = { half: 0.7, sill: 9.86, spring: 11.88 }
    const hole = [
      [c - n.half, n.sill],
      [c + n.half, n.sill],
      ...arc(c, n.spring, n.half, 0, Math.PI, 20),
    ]
    f.use('brick', 0xffffff)
    f.slab(rect(l, level.string - 0.02, r, 14.3), z - 0.4, 0.4, [hole])
    // Plaster back and reveal, then a flat marble margin.
    f.use('travertine', tones.niche)
    f.slab(hole, z - 0.4, 0.02)
    f.use('marble', tones.trim)
    const [w, t] = [n.half + 0.115, 0.115]
    const outer = [[c - w, n.sill - t], [c + w, n.sill - t], ...arc(c, n.spring, w, 0, Math.PI, 20)]
    f.slab(outer, z, 0.035, [hole])
    f.box((l + r) / 2, level.fillet, z + 0.015, r - l, 0.055, 0.06)
    // Return beside the central bay.
    f.use('travertine', tones.wall)
    const X = s * bay
    const back: XYZ[] = [
      [X, level.band, z],
      [X, level.band, 0],
      [X, 14.8, 0],
      [X, 14.8, z],
    ]
    if (s < 0) f.quad(back[0], back[1], back[2], back[3])
    else f.quad(back[1], back[0], back[3], back[2])
    f.use('marble', tones.trim)
    f.box(mid, level.fillet, -0.02, wide + 0.05, 0.06, 0.09)
  }
  // Wall over the recesses. Its soffit is the straight architrave.
  f.use('travertine', tones.pier)
  f.box(0, 14.3, z / 2, recess * 2, level.meander + 0.05 - 14.3, setback)
  for (const s of both) {
    f.use('marble', tones.trim)
    const section: Point[] = [
      [0.05, 14.25],
      [0.05, 14.5],
      [0.075, 14.52],
      ...curve([0.075, 14.58], [0.17, 14.72], 0.28, 4),
      [0.17, 14.78],
      [0, 14.79],
    ]
    const inner = s * 1.72,
      outer = s * (recess + 0.2)
    const [l, r] = [Math.min(inner, outer), Math.max(inner, outer)]
    run(
      f,
      [
        [l, 0],
        [r, 0],
      ],
      section,
    )
    cap(f, l, 0, section, -1)
    cap(f, r, 0, section, 1)
    // The architrave curls into a small scroll past the opening.
    f.at(outer + s * 0.03, 14.42, 0.03, 0, () => scroll(f, 0.15, 0.09, s))
  }
  // Courses along the base of the recess and piers.
  const line: Point[] = [
    [-hall.half, -setback],
    [-hall.half, 0],
    [-recess, 0],
    [-recess, z],
    [-bay, z],
  ]
  const mirror = line.map(([x, y]): Point => [-x, y]).reverse()
  for (const path of [line, mirror]) {
    f.use('marble', tones.trim)
    run(f, path, stone.base)
    run(f, path, stone.string)
  }
}

export const rect = (l: number, b: number, r: number, t: number) => [
  [l, b],
  [r, b],
  [r, t],
  [l, t],
]

// A scroll with a raised fillet and an eye.
export function scroll(f: Mason, r: number, depth: number, hand: number) {
  const turns = 2.1
  const points: XYZ[] = Array.from({ length: 34 }, (_, i) => {
    const t = i / 33,
      a = Math.PI / 2 - hand * t * turns * 2 * Math.PI,
      q = r * (1 - 0.8 * t)
    return [q * Math.cos(a), q * Math.sin(a), depth * (0.7 + 0.3 * t)]
  })
  const disc = arc(0, 0, r * 0.98, 0, 2 * Math.PI, 22).slice(0, -1)
  f.slab(disc, 0, depth * 0.55)
  f.tube(points, (t) => r * (0.13 - 0.05 * t), 5)
  lobe(f, 0, 0, depth * 0.55, r * 0.2, r * 0.2, depth * 0.6)
}

function pedestal(f: Mason) {
  const path = (w: number, d: number): Point[] => [
    [-w, 0],
    [-w, d],
    [w, d],
    [w, 0],
  ]
  // Footing block, torus, die with a sunk panel, belt and cap, bottom to top.
  f.use('marble', tones.trim)
  run(f, path(0.86, 0.9), [
    [0.05, 0.6],
    [0.05, 0.92],
    [0, 0.935],
    [0, level.footing],
    // The roll of the plinth, drawn in close to the block.
    ...stone.torus.map(([o, y]): Point => [o - 0.31, y]),
    [-0.03, level.torus + 0.02],
    [-0.03, level.cyma],
  ])
  run(f, path(0.82, 0.86), [
    [0, level.cyma],
    [0.05, level.cyma + 0.02],
    [0.05, level.band],
    [-0.02, level.band + 0.005],
    [-0.02, 3.5],
    [0.02, 3.53],
    [0.09, 3.6],
    [0.09, 3.655],
    [-0.4, 3.68],
  ])
  const z = 0.872
  f.use('marble', tones.shadow)
  f.slab(rect(-0.56, 1.86, 0.56, 2.32), z, 0.001)
  f.use('marble', tones.trim)
  const frame = rect(-0.62, 1.8, 0.62, 2.38)
  f.slab(frame, z - 0.002, 0.028, [rect(-0.56, 1.86, 0.56, 2.32)])
}

// Attic base, fluted shaft with entasis, and Brasini's composite capital.
function shaft(f: Mason, word: string) {
  const { foot, neck } = column
  f.use('marble', tones.column)
  f.box(0, 3.67, 0, 1.52, 0.17, 1.52, 0.012)
  const torus = (y: number, r: number, h: number) =>
    Array.from({ length: 9 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 8
      return [y + h / 2 + (h / 2) * Math.sin(a), r + (h / 2) * Math.cos(a)]
    })
  f.lathe(
    0,
    0,
    [
      ...torus(3.84, 0.66, 0.17),
      [4.01, 0.63],
      [4.03, 0.63],
      [4.05, 0.6],
      [4.09, 0.585],
      [4.12, 0.6],
      [4.13, 0.62],
      ...torus(4.13, 0.6, 0.09),
      [4.22, 0.585],
      [4.24, 0.585],
      [4.3, foot],
    ],
    40,
  )
  const lo = 4.3,
    hi = 13.02,
    rings = 10,
    flutes = 24,
    cut = 5
  // Radius and slope around one flute, a segmental hollow between fillets.
  const around: { a: number; k: number }[] = []
  for (let i = 0; i < flutes; i++)
    for (let j = 0; j < cut; j++) {
      const t = j / cut
      const u = Math.min(1, Math.max(0, (t - 0.12) / 0.76))
      around.push({ a: ((i + t) * 2 * Math.PI) / flutes, k: Math.sin(Math.PI * u) })
    }
  const radius = (t: number) => foot - (foot - neck) * t ** 1.7
  const deep = (t: number) => 0.022 * Math.min(1, 14 * t, 14 * (1 - t))
  const at = (i: number, t: number): XYZ => {
    const { a, k } = around[i % around.length]
    const r = radius(t) - deep(t) * k
    return [r * Math.sin(a), lo + (hi - lo) * t, r * Math.cos(a)]
  }
  const levels = [
    0,
    0.012,
    0.035,
    ...Array.from({ length: rings - 3 }, (_, i) => 0.13 * (i + 1)),
    0.965,
    0.988,
    1,
  ]
  for (let j = 0; j < levels.length - 1; j++)
    for (let i = 0; i < around.length; i++) {
      const [t, T] = [levels[j], levels[j + 1]]
      f.quad(at(i, t), at(i + 1, t), at(i + 1, T), at(i, T), [
        i * 0.03,
        lo + 8.7 * t,
        i * 0.03 + 0.03,
        lo + 8.7 * t,
        i * 0.03 + 0.03,
        lo + 8.7 * T,
        i * 0.03,
        lo + 8.7 * T,
      ])
    }
  capital(f, word)
}
// Read from a crop of A47919S at 428 pixels per metre: a fluted collar, a crown
// of drooping tongues, a lettered drum, then one long tendril across each face
// that rises into the angle volutes, with acorns hanging from them.
function capital(f: Mason, word: string) {
  f.use('marble', tones.column)
  f.lathe(
    0,
    0,
    [
      [13.02, 0.49],
      [13.03, 0.53],
      [13.06, 0.545],
      [13.09, 0.53],
      [13.1, 0.485],
      [13.36, 0.485],
      [13.44, 0.5],
      [13.46, 0.47],
      [13.88, 0.47],
      [13.9, 0.5],
      [13.93, 0.515],
      [13.96, 0.5],
      [13.97, 0.42],
      [14.12, 0.43],
      [14.27, 0.5],
    ],
    48,
  )
  for (let i = 0; i < 24; i++) f.at(0, 0, 0, i * 15, () => f.box(0, 13.1, 0.483, 0.05, 0.27, 0.03, 0.01))
  // Sixteen tongues bend out and down over the collar.
  for (let i = 0; i < 16; i++)
    f.at(0, 0, 0, i * 22.5, () => {
      const row = (t: number): XYZ[] => {
        const a = t * 1.25,
          w = 0.088 * Math.sqrt(Math.max(0, 1 - Math.max(0, t * 1.5 - 0.5) ** 2))
        const y = 13.475 - 0.115 * (1 - Math.cos(a)) * 1.3,
          z = 0.478 + 0.088 * Math.sin(a)
        return [-1, -0.5, 0, 0.5, 1].map((u): XYZ => [w * u, y - 0.012 * u * u, z + 0.02 * (1 - u * u)])
      }
      const rows = Array.from({ length: 7 }, (_, k) => row(k / 6))
      for (let k = 0; k < 6; k++)
        for (let u = 0; u < 4; u++) {
          const [a, b, c, d] = [rows[k][u], rows[k][u + 1], rows[k + 1][u + 1], rows[k + 1][u]]
          f.quad(d, c, b, a, [0, 0, 1, 0, 1, 1, 0, 1])
          f.quad(a, b, c, d, [0, 0, 1, 0, 1, 1, 0, 1])
        }
    })
  // The words start left of the front and run on round the drum.
  f.use('marble', 0x8d867b)
  const turn = 28.6
  ;[...word].forEach((letter, i) =>
    f.at(0, 0, 0, (0.3 - i) * turn, () => {
      if (letter !== ' ') cut(f, letter, 0, 13.68, 0.476, letter === 'I' ? 0.04 : 0.13, 0.19)
    }),
  )
  f.use('marble', tones.column)
  // Concave abacus.
  const half = 0.755,
    hollow = 0.15
  const side = Array.from({ length: 13 }, (_, i) => {
    const t = (i / 12) * 2 - 1
    return [t * half * 0.93, half - hollow * (1 - t * t)]
  })
  const path = [0, 1, 2, 3].flatMap((q) =>
    side.map(([x, z]): Point => {
      const a = (q * Math.PI) / 2
      return [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)]
    }),
  )
  run(
    f,
    path,
    [
      [-0.3, 14.25],
      [-0.07, 14.26],
      [-0.05, 14.27],
      [-0.045, 14.33],
      [-0.02, 14.4],
      [0.02, 14.44],
      [0.02, 14.49],
      [-0.3, 14.5],
    ],
    true,
  )
  for (let q = 0; q < 4; q++) {
    f.at(0, 0, 0, 45 + q * 90, () => {
      f.at(0, 14.15, 0.85, 90, () => {
        f.at(0, 0, -0.05, 0, () => scroll(f, 0.115, 0.1, 1))
        f.at(0, 0, 0.05, 180, () => scroll(f, 0.115, 0.1, -1))
      })
      // An acorn in its cup hangs under each volute.
      f.tube(
        [
          [0, 14.06, 0.8],
          [0, 13.99, 0.765],
          [0, 13.95, 0.755],
        ],
        0.022,
        6,
      )
      f.lathe(
        0,
        0.755,
        [
          [13.79, 0],
          [13.805, 0.024],
          [13.84, 0.048],
          [13.89, 0.057],
          [13.915, 0.052],
          [13.917, 0.066],
          [13.945, 0.06],
          [13.965, 0.03],
          [13.97, 0],
        ],
        12,
      )
    })
    f.at(0, 0, 0, q * 90, () => {
      for (const s of both) {
        const stem = Array.from({ length: 13 }, (_, i): XYZ => {
          const t = i / 12,
            u = Math.min(1, Math.max(0, (t - 0.15) / 0.85))
          return [s * 0.56 * t, 13.955 + 0.3 * u * u * (3 - 2 * u), 0.505 + 0.105 * t * t]
        })
        f.tube(stem, 0.026, 8)
        // The web behind the tendril closes the corner to the bell.
        for (let i = 3; i < stem.length - 1; i++) {
          const [a, b] = [stem[i], stem[i + 1]]
          const back = (p: XYZ): XYZ => [p[0] * 0.98, p[1], p[2] - 0.03]
          const low = (p: XYZ): XYZ => [p[0] * 0.86, p[1] - 0.05, p[2] - 0.2]
          const face: [XYZ, XYZ, XYZ, XYZ] = [low(a), low(b), back(b), back(a)]
          f.quad(...(s > 0 ? face : (face.reverse() as typeof face)), [0, 0, 1, 0, 1, 1, 0, 1])
        }
        lobe(f, s * 0.27, 14.18, 0.5, 0.045, 0.085, 0.05, 12, 4)
      }
      for (const x of [-0.17, -0.12, 0.12, 0.17])
        f.box(x, 13.97, 0.47 - Math.abs(x) * 0.2, 0.02, 0.29, 0.03, 0.006)
      lobe(f, 0, 14.12, 0.47, 0.082, 0.135, 0.075, 16, 5)
      // Gilded ball on its disc.
      f.use('bronze', 0x9c8764)
      f.at(0, 14.385, 0.59, 0, () => {
        f.slab(arc(0, 0, 0.125, 0, 2 * Math.PI, 24).slice(0, -1), 0, 0.035)
        lobe(f, 0, 0, 0.035, 0.092, 0.092, 0.085, 16, 5)
      })
      f.use('marble', tones.column)
    })
  }
}
// Blocks between capital and cornice, stepped as in A47919S.
function impost(f: Mason) {
  const path = (w: number, d: number): Point[] => [
    [-w, 0],
    [-w, d],
    [w, d],
    [w, 0],
  ]
  f.use('marble', tones.trim)
  run(f, path(0.6, 0.62), [
    [0.05, 14.44],
    [0.05, 14.72],
    [0.09, 14.74],
    [0.09, 14.79],
    [0, 14.8],
  ])
  along(f, path(0.6, 0.62), 14.84, 0.03, 0.31, () => lobe(f, 0, 0, 0, 0.055, 0.055, 0.05))
  run(f, path(0.6, 0.62), stone.roll)
  f.use('travertine', tones.tuff)
  run(f, path(0.58, 0.6), [
    [0, 14.88],
    [-0.02, 15],
    [-0.02, 15.22],
  ])
  f.use('marble', tones.trim)
  run(f, path(0.58, 0.6), [
    [-0.02, 15.2],
    [0.04, 15.24],
    [0.08, 15.3],
    [0.08, 15.36],
    [-0.02, 15.38],
    [-0.02, 16.1],
  ])
  // Three uprights with guttae.
  for (const x of [-0.45, 0, 0.45]) {
    f.box(x, 15.39, 0.59, 0.28, 0.68, 0.06, 0.008)
    f.use('travertine', tones.shadow)
    for (const s of both) f.box(x + s * 0.06, 15.45, 0.602, 0.035, 0.5, 0.04)
    f.use('marble', tones.trim)
    for (let i = 0; i < 4; i++) f.box(x + (i - 1.5) * 0.065, 15.99, 0.625, 0.036, 0.06, 0.04)
  }
}
// The great cornice over the columns: cavetto, eleven modillions, egg and dart.
function canopy(f: Mason) {
  const w = 2.98,
    d = 0.6
  const path: Point[] = [
    [-w, 0],
    [-w, d],
    [w, d],
    [w, 0],
  ]
  f.use('marble', tones.trim)
  // Frieze between the two imposts.
  f.box(0, 14.8, panel / 2, 3.9, 1.32, panel)
  const under: Point[] = [
    [0, 16.06],
    [0.03, 16.09],
    ...curve([0.03, 16.1], [0.36, 16.35], 0.3, 7),
    [0.38, 16.38],
  ]
  run(f, path, under)
  run(f, path, [
    [0.38, 16.38],
    [0.38, 16.62],
  ])
  run(f, path, [
    [0.38, 16.62],
    [0.74, 16.62],
    [0.74, 16.66],
    ...curve([0.74, 16.66], [0.78, 16.86], -0.2, 4),
    [0.79, 16.88],
    ...curve([0.79, 16.9], [0.87, 17.05], 0.22, 4),
    [0.87, 17.1],
    [0.3, 17.32],
    [-0.6, 17.55],
  ])
  const count = 11
  for (let i = 0; i < count; i++) {
    const x = ((i - 5) * 2 * (w + 0.2)) / count
    f.at(x, 0, d, 0, () => modillion(f))
    if (i < count - 1)
      f.at(x + (w + 0.2) / count, 16.24, d + 0.18, 0, () => {
        lobe(f, 0, 0, 0, 0.06, 0.06, 0.1)
      })
  }
  for (const s of both)
    f.at(s * w, 0, 0.35, s < 0 ? 90 : -90, () => {
      modillion(f)
    })
  // Greek key on the wall behind the modillions and on each of their faces.
  meander(f, path, 16.41, 0.16, 0.385, 0.2)
  egg(f, path, 16.77, 0.77, 0.14, 0.095)
  run(f, path, bead(16.89, 0.8, 0.018))
  // Tile lip and antefixes along the top of the cornice.
  f.use('tile', 0xa29381)
  const top = path.map(([x, z]): Point => [x, z])
  along(f, top, 17.1, 0.85, 0.4, () => antefix(f, 0.092))
}
function modillion(f: Mason) {
  f.box(0, 16.3, 0.53, 0.27, 0.28, 0.32, 0.01)
  f.slab(
    [
      [-0.135, 16.3],
      [-0.11, 16.26],
      [0.11, 16.26],
      [0.135, 16.3],
    ],
    0.38,
    0.29,
  )
  f.box(0, 16.56, 0.54, 0.32, 0.05, 0.36, 0.006)
  meander(
    f,
    [
      [-0.1, 0.69],
      [0.1, 0.69],
    ],
    16.35,
    0.17,
    0.002,
    0.2,
  )
}
export function antefix(f: Mason, r: number) {
  const face = [[-r, 0], [r, 0], ...arc(0, r * 0.9, r, 0, Math.PI, 8)]
  f.use('tile', 0xa39480)
  f.slab(face, -0.03, 0.045)
  // Raised pale rim round a small brown rosette, seen best in A45523S.
  f.use('marble', tones.trim)
  f.slab([[-r, 0], [r, 0], ...arc(0, r * 0.9, r, 0, Math.PI, 8)], 0.015, 0.016, [
    arc(0, r * 0.95, r * 0.72, 0, 2 * Math.PI, 10).slice(0, -1),
  ])
  f.use('tile', 0xa8937e)
  lobe(f, 0, r * 0.95, 0.014, r * 0.42, r * 0.42, 0.045, 7, 2)
  f.use('tile', 0xa99a87)
  // Barrel tile running back from the ornament.
  const p = (k: number, z: number): XYZ => {
    const a = (k * Math.PI) / 4
    return [r * Math.cos(a), r * 0.9 * Math.sin(a) + (z < -0.1 ? 0.13 : 0), z]
  }
  for (let i = 0; i < 4; i++) f.quad(p(i, -0.03), p(i + 1, -0.03), p(i + 1, -0.42), p(i, -0.42))
}
// The inscribed stone between two statue niches. The statues are
// casts (src/sculptureSites.ts); the flying figures wait for the carving method.
// The two plates agree on the lettering and the Victories only when both lie
// this far in front of the wall.
export const panel = 0.45
// [text, height of its middle, height of the letters, width]. Read from
// A47919S and A45523S. research/atlas/italy.md says which words are inferred.
const inscription: [string, number, number, number][] = [
  ['QVAS A MAIORIBVS', 14.81, 0.125, 1.66],
  ['TRADITAS', 14.57, 0.12, 0.8],
  ['DIVTVRNO AMORE', 14.31, 0.125, 1.65],
  ['EXCOLVIT ARTES', 14.07, 0.125, 1.68],
  ['NE BELLI QVIDEM', 13.82, 0.125, 1.92],
  ['TEMPORE', 13.59, 0.12, 0.84],
  ['INTERMISSAS', 13.37, 0.12, 1.16],
  ['NVNC PACE FELICITER', 13.16, 0.09, 1.34],
  ['REDVCTA', 12.96, 0.11, 0.75],
  ['PATRIAE FINIBVS', 12.76, 0.105, 1.38],
  ['RESTITVTIS', 12.58, 0.105, 0.93],
  ['ITALA GENS', 12.38, 0.105, 0.98],
  ['RENOVATIS VIRIBVS', 12.17, 0.1, 1.42],
  ['ADGREDITVR', 11.98, 0.105, 1.11],
  ['SELECTAQVE OPERVM', 11.79, 0.095, 1.42],
  ['EXEMPLA', 11.61, 0.1, 0.74],
  ['VICTORIO EMMANVELE III', 11.43, 0.085, 1.49],
  ['FORTISSIMO REGE', 11.26, 0.085, 1.22],
  ['FAVENTE', 11.09, 0.09, 0.66],
  ['HOSPITIBVS AMICISQVE', 10.91, 0.08, 1.4],
  ['LIBENTI ANIMO', 10.75, 0.09, 1.05],
  ['OSTENDIT', 10.57, 0.09, 0.68],
  ['ANNO MCMXXV', 10.4, 0.09, 1.09],
]
const cut = (f: Mason, text: string, x: number, y: number, z: number, w: number, h: number) =>
  raised(f as unknown as Form, romanLine(text, x, y - h / 2, w, h), z + 0.001, z + 0.001)
function tablet(f: Mason) {
  const base = 10.12,
    head = 13.22
  f.use('travertine', tones.wall)
  // Central bay wall with a niche on either side of the slab.
  const niche = (s: number) => (s < 0 ? rect(-1.86, base, -0.92, head) : rect(0.92, base, 1.86, head))
  f.slab(rect(-bay, 7.1, bay, 14.9), -0.3, 0.3, [niche(-1), niche(1)])
  for (const s of both) {
    const [[l, b], , [r, t]] = niche(s)
    const z = -0.52
    f.use('brick', 0xddd5ca)
    f.quad([l, b, z], [r, b, z], [r, t, z], [l, t, z])
    f.use('travertine', tones.shadow)
    f.quad([l, b, -0.3], [l, b, z], [l, t, z], [l, t, -0.3])
    f.quad([r, b, z], [r, b, -0.3], [r, t, -0.3], [r, t, z])
    f.quad([l, t, -0.3], [l, t, z], [r, t, z], [r, t, -0.3])
    f.quad([l, b, z], [l, b, -0.3], [r, b, -0.3], [r, b, z])
    f.use('marble', tones.trim)
    const m = (l + r) / 2
    // Low square block under the statue (src/sculptureSites.ts sets the figure).
    f.box(m, b, nicheStatue.z, 0.8, nicheStatue.foot, 0.56, 0.01)
    // Little cornice over the figure, with its scrolled shoulder block.
    const lip: Point[] = [
      [0, 13.1],
      [0.03, 13.18],
      [0.1, 13.24],
      [0.1, 13.31],
      [0, 13.33],
    ]
    const edge: Point[] = [
      [m - 0.5, 0],
      [m - 0.5, 0.4],
      [m + 0.5, 0.4],
      [m + 0.5, 0],
    ]
    run(f, edge, lip)
    for (let i = 0; i < 3; i++) f.box(m + s * 0.02 + (i - 1) * 0.1, 13.1, 0.42, 0.05, 0.07, 0.06)
    f.box(m, 13.33, 0.19, 0.86, 0.38, 0.38, 0.012)
    f.at(s * 1.06, 13.5, 0.38, 0, () => scroll(f, 0.17, 0.08, -s))
  }
  // Inscription slab, broader above the figures than between them.
  f.use('marble', tones.tablet)
  const outline = [
    [-0.89, base + 0.14],
    [0.89, base + 0.14],
    [0.89, 13.71],
    [1.24, 13.71],
    [1.24, 15],
    [-1.24, 15],
    [-1.24, 13.71],
    [-0.89, 13.71],
  ]
  f.slab(outline, 0, panel + 0.02)
  // Cut in the stone itself: from the avenue the plates hardly show them.
  f.use('marble', 0xa39b8d)
  for (const [text, y, h, w] of inscription) cut(f, text, -0.05, y, panel + 0.02, w, h)
  // Titles of the medallions, on the flat field below the children.
  cut(f, 'IVVENTVS', -7.23, 5.2, 0.071, 0.62, 0.075)
  cut(f, 'IN ARTE', -7.23, 5.08, 0.071, 0.42, 0.075)
  cut(f, 'VIS', 7.25, 5.215, 0.071, 0.17, 0.075)
  cut(f, 'IN LABORE', 7.25, 5.09, 0.071, 0.56, 0.075)
  // Between the lilies of the left pedestal (La Construction moderne, plate 17).
  // The right pedestal has a word too, but it cannot be read.
  cut(f, 'SPQR', -column.x, level.band - 0.19, 0.911, 0.84, 0.15)
  // Red letters, by La Construction moderne of 1 November 1925. A45523S shows the red worn thin.
  f.use('marble', 0xa2624f)
  cut(f, 'ITALIA', -0.03, 7.165, 0.202, 1.58, 0.17)
  // Dado under the niches, with the four fluted consoles between.
  f.use('marble', tones.trim)
  const die: Point[] = [
    [-1.92, 0],
    [-1.92, 0.42],
    [-1.02, 0.42],
    [-1.02, 0.2],
    [1.02, 0.2],
    [1.02, 0.42],
    [1.92, 0.42],
    [1.92, 0],
  ]
  run(f, die, [
    [0.1, 8.02],
    [0.1, 8.1],
    ...curve([0.1, 8.12], [0, 8.42], 0.16, 5),
    [0, 9.76],
    [0.03, 9.79],
    [0.03, 9.85],
    ...curve([0.03, 9.87], [0.12, 9.98], 0.2, 4),
    [0.12, 10.03],
    [0, 10.05],
    [-0.02, 10.12],
    [-0.9, 10.12],
  ])
  for (const s of both) {
    const c = s * 1.47
    f.slab(rect(c - 0.36, 8.5, c + 0.36, 9.66), 0.418, 0.024, [rect(c - 0.3, 8.56, c + 0.3, 9.6)])
  }
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.53
    f.at(x, 0, 0.2, 0, () => bracket(f))
    if (i < 3) f.at(x + 0.265, 0, 0.2, 0, () => cone(f))
  }
}
// Fluted console with a scrolled head, from the balcony in A45523S.
function bracket(f: Mason) {
  const w = 0.13
  const side = [
    [0, 8.42],
    [0.1, 8.42],
    [0.12, 8.6],
    [0.13, 9.1],
    [0.2, 9.32],
    [0.3, 9.42],
    [0.33, 9.6],
    [0.3, 9.76],
    [0, 9.76],
  ]
  const n = side.length
  for (let i = 0; i < n; i++) {
    const [z, y] = side[i],
      [Z, Y] = side[(i + 1) % n]
    f.quad([-w, y, z], [w, y, z], [w, Y, Z], [-w, Y, Z])
  }
  for (const s of both)
    f.at(s * w, 0, 0, -s * 90, () =>
      f.slab(
        side.map(([z, y]) => [-s * z, y]),
        0,
        0.001,
      ),
    )
  for (let k = 0; k < 3; k++) f.box((k - 1) * 0.08, 8.5, 0.13, 0.03, 0.62, 0.035, 0.008)
  f.box(0, 9.34, 0.17, 0.27, 0.05, 0.3, 0.008)
}
function cone(f: Mason) {
  f.use('marble', 0xcdbd98)
  lobe(f, 0, 9.42, 0.07, 0.085, 0.14, 0.085, 10, 3)
  for (let r = 0; r < 5; r++)
    for (let i = 0; i < 6; i++) {
      const a = ((i + (r % 2) / 2) * Math.PI) / 5.5 - Math.PI / 2.2,
        k = Math.cos((r - 2) * 0.5)
      lobe(
        f,
        0.085 * k * Math.sin(a),
        9.42 + (r - 2) * 0.052,
        0.07 + 0.08 * k * Math.cos(a),
        0.018,
        0.024,
        0.02,
        5,
        1,
      )
    }
  f.use('marble', tones.trim)
  f.slab([[-0.09, 9.56], [0.09, 9.56], ...arc(0, 9.62, 0.09, 0, Math.PI, 8)], 0, 0.02)
}

export const door = { half: 1.06, sill: 0.75, head: 5.94, transom: 5.02, back: -0.34 }
function doorway(f: Mason) {
  const { half, sill, head, transom, back } = door
  const zone = 7.12
  f.use('travertine', tones.wall)
  f.slab(rect(-bay, sill - 0.2, bay, zone), -0.3, 0.3, [rect(-half, sill, half, head)])
  // Cornice, frieze for the name ITALIA, and eared shoulders below it.
  f.use('marble', tones.trim)
  const path: Point[] = [
    [-1.78, 0],
    [-1.78, 0.2],
    [1.78, 0.2],
    [1.78, 0],
  ]
  run(f, path, [
    [-0.02, 6.9],
    [0.05, 6.93],
    [0.05, 6.97],
    [0, 6.99],
    [0, 7.32],
    [0.04, 7.35],
    ...curve([0.04, 7.37], [0.17, 7.46], 0.2, 4),
    [0.2, 7.47],
    [0.2, 7.52],
    ...curve([0.22, 7.53], [0.4, 7.72], 0.2, 5),
    [0.46, 7.73],
    [0.46, 7.9],
    [0.4, 7.93],
    [0, 8.02],
    [-0.3, 8.03],
  ])
  f.box(0, 6.42, 0.03, 3.1, 0.52, 0.1)
  for (const s of both) {
    const console: Point[] = [
      [0.02, 6.42],
      [0.06, 6.62],
      [0.16, 6.78],
      [0.18, 6.92],
    ]
    const c = s * 1.42
    run(
      f,
      [
        [c - 0.2, 0],
        [c - 0.2, 0.05],
        [c + 0.2, 0.05],
        [c + 0.2, 0],
      ],
      console,
    )
    // Stepped outer margin with a small ear at mid height.
    f.box(s * 1.77, sill, 0.03, 0.18, 5.65, 0.1, 0.01)
    f.box(s * 1.87, 4.6, 0.03, 0.14, 1.3, 0.1, 0.01)
  }
  // Veined marble band with gilded studs and a twisted ribbon.
  const [i, o] = [1.24, 1.66]
  const band = [
    [-o, 1.66],
    [-i, 1.66],
    [-i, 6.09],
    [i, 6.09],
    [i, 1.66],
    [o, 1.66],
    [o, 6.52],
    [-o, 6.52],
  ]
  f.use('cipollino', 0xc9c6c0)
  f.slab(band, 0.05, 0.05)
  f.use('marble', tones.trim)
  for (const s of both) f.box((s * (i + o)) / 2, sill, 0.05, o - i + 0.06, 0.92, 0.14, 0.012)
  const jamb: Point[] = [
    [0, 0],
    [0, 0.06],
    [0.05, 0.12],
    [0.13, 0.14],
    [0.18, 0.14],
  ]
  for (let k = 1; k < jamb.length; k++) {
    const [a, z] = jamb[k - 1],
      [b, Z] = jamb[k]
    for (const s of both) {
      const p = (e: number, y: number, d: number): XYZ => [s * (half + e), y, d]
      const q: XYZ[] = [p(a, sill, z), p(b, sill, Z), p(b, head + b, Z), p(a, head + a, z)]
      if (s > 0) f.quad(q[0], q[1], q[2], q[3])
      else f.quad(q[1], q[0], q[3], q[2])
    }
    f.quad(
      [-half - a, head + a, z],
      [half + a, head + a, z],
      [half + b, head + b, Z],
      [-half - b, head + b, Z],
    )
  }
  // Reveals back to the leaves.
  f.quad([-half, sill, 0], [-half, sill, back], [-half, head, back], [-half, head, 0])
  f.quad([half, sill, back], [half, sill, 0], [half, head, 0], [half, head, back])
  f.quad([-half, head, 0], [-half, head, back], [half, head, back], [half, head, 0])
  const c = (i + o) / 2
  const rails: { from: Point; to: Point; n: number }[] = [
    { from: [-c, 1.95], to: [-c, 6.3], n: 6 },
    { from: [c, 1.95], to: [c, 6.3], n: 6 },
    { from: [-c, 6.3], to: [c, 6.3], n: 4 },
  ]
  for (const { from, to, n } of rails) {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
    const l = Math.hypot(dx, dy)
    for (let k = 0; k <= n; k++) {
      const t = k / n
      f.use('marble', tones.trim)
      lobe(f, from[0] + dx * t, from[1] + dy * t, 0.1, 0.095, 0.095, 0.03, 12, 2)
      f.use('gilt', 0xffffff)
      lobe(f, from[0] + dx * t, from[1] + dy * t, 0.115, 0.055, 0.055, 0.06, 10, 3)
    }
    f.use('marble', tones.ribbon)
    for (const s of both) {
      const ribbon: XYZ[] = Array.from({ length: n * 10 + 1 }, (_, k) => {
        const t = k / (n * 10),
          a = 0.13 * s * Math.sin(t * n * Math.PI)
        return [
          from[0] + dx * t - (dy / l) * a,
          from[1] + dy * t + (dx / l) * a,
          0.102 + 0.008 * s * Math.cos(t * n * Math.PI),
        ]
      })
      f.tube(ribbon, 0.022, 4)
    }
  }
  grille(f, half, transom, head, back)
}
// The leaves are cast apart from the front, so that they can swing.
export function leaf(f: Mason, s: number) {
  const { half, sill, transom: top, back: z } = door
  const kick = 0.42,
    height = (top - sill - kick) / 4
  {
    const c = (s * half) / 2,
      w = half - 0.02
    f.use('walnut', 0x5d3f27)
    f.box(c, sill, z - 0.05, w, top - sill, 0.08, 0.008)
    f.use('olive', 0x6f4e30)
    f.box(c, sill + 0.02, z - 0.1, w - 0.03, top - sill - 0.04, 0.02, 0.006)
    f.use('bronze', 0x66746c)
    f.box(c, sill, z - 0.008, w - 0.04, kick - 0.03, 0.022, 0.004)
    f.use('gilt', 0xffffff)
    for (let a = 0; a < 6; a++)
      for (const y of [0.07, 0.32])
        lobe(f, c + (a - 2.5) * 0.17, sill + y, z + 0.003, 0.017, 0.017, 0.016, 6, 1)
    for (let k = 0; k < 4; k++) {
      const y = sill + kick + k * height,
        m = y + height / 2
      const ring = (a: number, b: number, d: number, D: number, tone: number) => {
        f.use('walnut', tone)
        const P = (e: number, q: number): XYZ[] => [
          [c - e, m - e, q],
          [c + e, m - e, q],
          [c + e, m + e, q],
          [c - e, m + e, q],
        ]
        const [A, B] = [P(a, z - 0.01 + d), P(b, z - 0.01 + D)]
        for (let q = 0; q < 4; q++) f.quad(A[q], A[(q + 1) % 4], B[(q + 1) % 4], B[q])
      }
      // Raised frame, sloping bevel, gilt fillet, then the sunk square.
      ring(0.41, 0.4, 0, 0.06, 0x5a3b24)
      ring(0.4, 0.375, 0.06, 0.06, 0x70492c)
      ring(0.375, 0.36, 0.06, 0.036, 0x4b301d)
      ring(0.36, 0.335, 0.036, 0.052, 0x7b5434)
      ring(0.335, 0.32, 0.052, 0.046, 0x573821)
      ring(0.32, 0.24, 0.046, 0.004, 0x94714c)
      ring(0.24, 0.225, 0.004, 0.024, 0x4f321d)
      f.use('bronze', 0x5c5a51)
      const e = 0.225
      f.quad(
        [c - e, m - e, z + 0.008],
        [c + e, m - e, z + 0.008],
        [c + e, m + e, z + 0.008],
        [c - e, m + e, z + 0.008],
      )
      f.use('bronze', 0xc6c3b8)
      f.tube(
        arc(c, m, 0.17, 0, 2 * Math.PI, 20).map(([x, y]): XYZ => [x, y, z + 0.015]),
        0.016,
        5,
      )
      // An inner ring interlaced with four loops, from A45523S.
      f.tube(
        arc(c, m, 0.09, 0, 2 * Math.PI, 16).map(([x, y]): XYZ => [x, y, z + 0.017]),
        0.012,
        4,
      )
      for (let q = 0; q < 4; q++) {
        const a = (q * Math.PI) / 2
        const loop = arc(c + 0.13 * Math.cos(a), m + 0.13 * Math.sin(a), 0.062, 0, 2 * Math.PI, 12)
        f.tube(
          loop.map(([x, y]): XYZ => [x, y, z + 0.021]),
          0.011,
          4,
        )
        const b = a + Math.PI / 4
        lobe(
          f,
          c + 0.185 * Math.cos(b) * 1.1,
          m + 0.185 * Math.sin(b) * 1.1,
          z + 0.01,
          0.022,
          0.022,
          0.016,
          6,
          1,
        )
      }
      lobe(f, c, m, z + 0.01, 0.045, 0.045, 0.045, 9, 2)
      // Four-sided studs, two on every rail and two on the stiles between.
      f.use('bronze', 0xb3a68b)
      const stud = (x: number, y: number) => lobe(f, x, y, z - 0.01, 0.026, 0.026, 0.03, 4, 1)
      for (const a of both) {
        stud(c + a * 0.46, y + 0.02)
        for (const q of both) stud(c + a * 0.46, m + q * 0.17)
        stud(c + a * 0.16, y + 0.02)
        if (k === 3) for (const x of [0.46, 0.16]) stud(c + a * x, y + height - 0.02)
      }
    }
  }
}
function grille(f: Mason, half: number, sill: number, head: number, z: number) {
  const h = head - sill,
    m = sill + h / 2
  f.use('shade', 0x0d0d0c)
  f.quad(
    [-half, sill, z - 0.08],
    [half, sill, z - 0.08],
    [half, head, z - 0.08],
    [-half, head, z - 0.08],
  )
  f.use('bronze', 0x76837a)
  for (const s of both) {
    const c = s * 0.72
    f.slab(rect(c - 0.36, sill, c + 0.36, head), z - 0.03, 0.03, [
      arc(c, m, 0.2, 0, 2 * Math.PI, 24).slice(0, -1),
    ])
    const spiral: XYZ[] = Array.from({ length: 44 }, (_, i) => {
      const t = i / 43,
        a = s * t * 5 * Math.PI,
        r = 0.2 * (1 - 0.9 * t)
      return [c + r * Math.cos(a), m + r * Math.sin(a), z - 0.015]
    })
    f.tube(spiral, 0.012, 4)
    for (let q = 0; q < 4; q++) {
      const a = Math.PI / 4 + (q * Math.PI) / 2
      f.tube(
        arc(c + 0.24 * Math.cos(a), m + 0.24 * Math.sin(a), 0.05, 0, 2 * Math.PI, 9).map(
          ([x, y]): XYZ => [x, y, z + 0.004],
        ),
        0.009,
        4,
      )
    }
  }
  // Raised centre box.
  f.box(0, sill - 0.05, z - 0.02, 0.86, h - 0.04, 0.14, 0.012)
  for (const s of both) f.box(s * 0.36, sill - 0.05, z + 0.03, 0.09, h - 0.04, 0.1, 0.02)
  f.use('bronze', 0x8a968a)
  f.slab(rect(-0.27, sill + 0.09, 0.27, head - 0.14), z + 0.05, 0.012)
}
