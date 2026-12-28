import { raised, type Form, type XYZ } from '../cours/form.ts'
import { column, hall, ledge, level, nicheStatue, platform, steps } from './plan.ts'
import { along, arc, cap, curve, lobe, run, type Mason, type Point } from './mould.ts'
import { bead, egg, meander, shaded, stone, tones } from './parts.ts'
import { romanLine } from '../../kit/signs/roman.ts'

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
      [-0.03, y + rise - 0.095],
    ])
    // Dirt sits under the nosing where no broom reaches: a dark line along every step of A47919S.
    f.use('marble', tones.soot)
    run(f, path, [
      [-0.03, y + rise - 0.095],
      [-0.03, y + rise - 0.055],
      [-0.012, y + rise - 0.055],
    ])
    f.use('marble', tones.step)
    run(f, path, [...curve([-0.012, y + rise - 0.055], [-0.012, y + rise], -0.5, 4), [-0.03, y + rise]])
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
    f.use('brick', tones.brick)
    // It runs a little behind the pier and the bay, so that no light shows between.
    f.slab(rect(l - 0.04, level.string - 0.02, r + 0.04, 14.3), z - 0.4, 0.4, [hole])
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
  // Soot has made this block darker than the pale stone above and below it (A47919S).
  f.use('marble', tones.sooty)
  f.box(0, 3.67, 0, 1.52, 0.17, 1.52, 0.012)
  f.use('marble', tones.column)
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
      const u = Math.min(1, Math.max(0, (t - 0.08) / 0.84))
      around.push({ a: ((i + t) * 2 * Math.PI) / flutes, k: Math.sin(Math.PI * u) })
    }
  const radius = (t: number) => foot - (foot - neck) * t ** 1.7
  const deep = (t: number) => 0.013 * Math.min(1, 14 * t, 14 * (1 - t))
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
  // Rain washes the fillets and leaves the hollows between them greyer (A47919S).
  for (let i = 0; i < around.length; i++) {
    const hollow = (around[i].k + around[(i + 1) % around.length].k) / 2
    f.use('marble', shaded(tones.column, 1 - 0.1 * hollow))
    for (let j = 0; j < levels.length - 1; j++) {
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
  }
  f.use('marble', tones.column)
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
  along(f, path(0.6, 0.62), 14.84, 0.03, 0.48, () => lobe(f, 0, 0, 0, 0.055, 0.055, 0.05))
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
  // On the scan of A47919S four narrow slots, 31 cm apart, part this face into flat strips. They
  // are the darkest lines of the front. Over the middle strip and the corners hang guttae.
  const face = 0.58
  f.use('marble', tones.trim, 0.13)
  for (const s of both) for (const x of [0.16, 0.47]) f.box(s * x, 15.44, face, 0.05, 0.62, 0.012)
  f.use('marble', tones.trim)
  const strip = (l: number, r: number, low: number, high: number) =>
    f.box((l + r) / 2, low, face + 0.035, r - l, high - low, 0.07, 0.004)
  strip(-0.14, 0.14, 15.4, 15.99)
  for (const s of both) {
    strip(s > 0 ? 0.18 : -0.45, s > 0 ? 0.45 : -0.18, 15.46, 16.06)
    strip(s > 0 ? 0.49 : -0.59, s > 0 ? 0.59 : -0.49, 15.4, 15.99)
  }
  guttae(f, 0, face, 5)
  for (const s of both) guttae(f, s * 0.55, face, 2)
}
// Pegs in a row before a dark gap.
function guttae(f: Mason, x: number, z: number, n: number) {
  f.use('marble', tones.trim, 0.13)
  f.box(x, 15.99, z, 0.056 * n, 0.07, 0.012)
  f.use('marble', tones.trim)
  for (let i = 0; i < n; i++) f.box(x + (i - (n - 1) / 2) * 0.056, 15.995, z + 0.035, 0.03, 0.06, 0.06)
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
  // The hollow under the blocks is of the grey stone: on the scan of A47919S a third as bright as the
  // mouldings, where shade alone leaves them two thirds.
  f.use('travertine', tones.tuff, 0.62)
  run(f, path, under)
  f.use('marble', tones.trim)
  // Beside each impost one more strip with guttae, and a slot that runs down to the inscription.
  for (const s of both) {
    const x = s * (column.x - 0.82)
    f.use('marble', tones.trim, 0.13)
    f.box(x, 14.95, panel, 0.05, 1.11, 0.012)
    f.use('marble', tones.trim)
    f.box(x + s * 0.17, 14.95, panel + 0.02, 0.28, 1.04, 0.04, 0.004)
    guttae(f, x + s * 0.17, panel, 5)
  }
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
  f.use('tile', 0x7d7162)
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
  f.use('tile', 0x7d7162)
  f.slab(face, -0.03, 0.045)
  // Raised rim of paler clay round a small brown rosette, seen best in A45523S. On the scan of
  // A47919S the ends are weathered and stand no brighter than the stone below them.
  f.use('tile', 0x9c9284)
  f.slab([[-r, 0], [r, 0], ...arc(0, r * 0.9, r, 0, Math.PI, 8)], 0.015, 0.016, [
    arc(0, r * 0.95, r * 0.72, 0, 2 * Math.PI, 10).slice(0, -1),
  ])
  f.use('tile', 0x86755f)
  lobe(f, 0, r * 0.95, 0.014, r * 0.42, r * 0.42, 0.045, 7, 2)
  f.use('tile', 0x83776a)
  // Barrel tile running back from the ornament.
  const p = (k: number, z: number): XYZ => {
    const a = (k * Math.PI) / 4
    return [r * Math.cos(a), r * 0.9 * Math.sin(a) + (z < -0.1 ? 0.13 : 0), z]
  }
  for (let i = 0; i < 4; i++) f.quad(p(i, -0.03), p(i + 1, -0.03), p(i + 1, -0.42), p(i, -0.42))
}
// The inscribed stone between two statue niches. The statues are
// casts (src/kit/sculptureSites.ts); the flying figures wait for the carving method.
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
// Face of the wall over the statues, just behind the slab.
const wall = panel - 0.05
const cut = (f: Mason, text: string, x: number, y: number, z: number, w: number, h: number) =>
  raised(f as unknown as Form, romanLine(text, x, y - h / 2, w, h), z + 0.001, z + 0.001)
function tablet(f: Mason) {
  const base = 10.12,
    head = 14.8
  f.use('travertine', tones.wall)
  // Central bay wall, set back behind the statues. A47919S shows a narrow strip
  // of brick between the slab and the smooth stone behind each of them.
  const near = 0.84,
    seam = 1.37,
    far = 1.9
  const niche = (s: number) => (s < 0 ? rect(-far, base, -near, head) : rect(near, base, far, head))
  f.slab(rect(-bay, 7.1, bay, 14.9), -0.32, 0.32, [niche(-1), niche(1)])
  for (const s of both) {
    const [[l, b], , [r, t]] = niche(s)
    const [z, deep] = [-0.32, -0.55]
    // Ends of a strip in their order along the wall, whichever side it is on.
    const strip = (p: number, q: number, d: number) => {
      const [u, v] = [Math.min(s * p, s * q), Math.max(s * p, s * q)]
      f.quad([u, b, d], [v, b, d], [v, t, d], [u, t, d])
    }
    f.use('brick', tones.brick)
    strip(near - 0.03, seam, deep)
    f.use('travertine', tones.wall)
    strip(seam, far, z)
    f.slab(
      rect(Math.min(s * seam, s * (seam + 0.02)), b, Math.max(s * seam, s * (seam + 0.02)), t),
      deep,
      z - deep,
    )
    f.quad([l, b, 0], [l, b, z], [l, t, z], [l, t, 0])
    f.quad([r, b, z], [r, b, 0], [r, t, 0], [r, t, z])
    f.quad([l, t, 0], [l, t, deep], [r, t, deep], [r, t, 0])
    f.quad([l, b, deep], [l, b, 0], [r, b, 0], [r, b, deep])
    f.use('marble', tones.trim)
    // Low square block under the statue (src/kit/sculptureSites.ts sets the figure).
    f.box(s * nicheStatue.x, b, nicheStatue.z, 0.8, nicheStatue.foot, 0.56, 0.01)
    // Little cornice over the figure, with three drops under its outer half.
    const lip: Point[] = [
      [0, 13],
      [0.03, 13.06],
      [0.09, 13.1],
      [0.09, 13.16],
      [0, 13.19],
    ]
    const c = s * 1.05,
      w = 0.38
    const edge: Point[] = [
      [c - w, 0],
      [c - w, 0.4],
      [c + w, 0.4],
      [c + w, 0],
    ]
    run(f, edge, lip)
    f.box(c, 12.96, 0.2, 2 * w - 0.04, 0.05, 0.4)
    // The drops hang before a dark notch.
    f.use('travertine', 0x4a4238)
    f.box(s * 1.13, 12.985, 0.394, 0.3, 0.085, 0.02)
    f.use('marble', tones.trim)
    for (let i = 0; i < 3; i++) f.box(s * 1.13 + (i - 1) * 0.095, 13.0, 0.42, 0.055, 0.055, 0.05, 0.006)
    // The wall above stands forward, with a scroll cut beside the slab.
    f.use('marble', tones.tablet)
    // It ends just past the little cornice. From there to the column the smooth recess goes on up,
    // in shade (A47919S at 2000 pixels).
    f.slab(rect(Math.min(s * 0.6, s * 1.37), 13.17, Math.max(s * 0.6, s * 1.37), 15), -0.4, wall + 0.4)
    f.use('marble', tones.trim)
    f.at(s * 0.84, 13.36, wall, 0, () => scroll(f, 0.14, 0.085, -s))
    const band: XYZ[] = [
      [s * 0.86, 13.475, wall + 0.025],
      [s * 1.02, 13.47, wall + 0.02],
      [s * 1.16, 13.49, wall + 0.02],
      [s * 1.33, 13.49, wall + 0.016],
    ]
    f.tube(band, 0.016, 5)
  }
  // Inscription slab. It narrows in two steps, each throwing its shadow on the
  // wall beside it, and a low tab of the sill is cut out of its foot.
  f.use('marble', tones.tablet)
  const outline = [
    [-0.84, base + 0.12],
    [-0.52, base + 0.12],
    [-0.52, base + 0.19],
    [0.52, base + 0.19],
    [0.52, base + 0.12],
    [0.84, base + 0.12],
    [0.84, 13.17],
    [0.67, 13.17],
    [0.67, 13.66],
    [1.07, 13.66],
    [1.07, 15],
    [-1.07, 15],
    [-1.07, 13.66],
    [-0.67, 13.66],
    [-0.67, 13.17],
    [-0.84, 13.17],
  ]
  f.slab(outline, 0, panel + 0.02)
  f.slab(rect(-0.84, base, 0.84, base + 0.2), 0, panel + 0.004)
  // Cut in the stone, with dirt in the strokes: they read from the avenue on A47919S.
  f.use('marble', 0x6f675c)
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
  balcony(f)
}
// The parapet under the inscription, between two plain dies that carry the
// statues. Read from A45523S at 450 pixels a metre and A47919S: three slots with round
// heads, two gilded scaled corbels between them, tongues, and below them four
// fluted consoles that sink back into the wall.
function balcony(f: Mason) {
  f.use('marble', tones.trim)
  const lip: Point[] = [
    [0, 9.7],
    [0.03, 9.72],
    [0.03, 9.79],
    ...curve([0.04, 9.8], [0.12, 9.93], 0.2, 5),
    [0.15, 9.95],
    [0.15, 10.05],
    [0, 10.08],
    [0, 10.12],
    [-0.9, 10.12],
  ]
  for (const s of both) {
    const [l, r] = [Math.min(s * 0.9, s * 1.92), Math.max(s * 0.9, s * 1.92)]
    run(
      f,
      [
        [l, 0],
        [l, 0.4],
        [r, 0.4],
        [r, 0],
      ],
      [[0.07, 7.88], [0.07, 8.1], ...curve([0.07, 8.12], [0, 8.42], 0.12, 5), [0, 9.7], ...lip],
    )
    const c = (l + r) / 2
    f.slab(rect(c - 0.4, 8.5, c + 0.4, 9.6), 0.398, 0.036, [rect(c - 0.34, 8.56, c + 0.34, 9.54)])
  }
  const front = 0.5,
    half = 0.9,
    pitch = 0.48
  run(
    f,
    [
      [-half, 0],
      [-half, front],
      [half, front],
      [half, 0],
    ],
    lip,
  )
  const arches = [-pitch, 0, pitch]
  // Three slots under round heads cut the band into four blocks, down to its lower edge.
  const w = 0.105
  f.slab(
    [
      [-half, 9.13],
      ...arches.flatMap((c) => [[c - w, 9.13], ...arc(c, 9.56, w, Math.PI, 0, 12), [c + w, 9.13]]),
      [half, 9.13],
      [half, 9.72],
      [-half, 9.72],
    ],
    0.2,
    front - 0.2,
  )
  f.quad([-half, 9.13, 0.24], [half, 9.13, 0.24], [half, 9.7, 0.24], [-half, 9.7, 0.24])
  f.box(0, 9.12, 0.22, 2 * half - 0.02, 0.02, 0.44, 0.004)
  for (const c of arches) {
    // Deep in each slot runs a sill with tongues of its own.
    f.box(c, 9.3, 0.31, 2 * w, 0.11, 0.16, 0.008)
    f.box(c, 9.13, 0.29, 2 * w, 0.17, 0.12, 0.004)
    for (const k of [-1, 0, 1]) lobe(f, c + 0.066 * k, 9.235, 0.35, 0.024, 0.07, 0.04, 8, 3)
  }
  // Tongues along the foot of the outer blocks.
  for (const s of both)
    for (let i = 0; i < 4; i++) lobe(f, s * (0.63 + 0.076 * i), 9.225, front, 0.026, 0.08, 0.045, 8, 3)
  for (const s of both) {
    f.box(s * 0.745, 9.32, front - 0.01, 0.3, 0.022, 0.05, 0.005)
    f.at(s * pitch * 0.5, 0, front, 0, () => scales(f))
  }
  // Wall under the slots, and a console under each block.
  f.quad([-half, 8.02, 0.2], [half, 8.02, 0.2], [half, 9.14, 0.2], [-half, 9.14, 0.2])
  for (const x of [-0.735, -0.24, 0.24, 0.735]) f.at(x, 0, 0.2, 0, () => bracket(f))
  // Four blocks at the foot, with open joints between them (A47919S, A45525).
  for (const [l, r] of [
    [-0.8, -0.585],
    [-0.555, -0.105],
    [-0.075, 0.375],
    [0.405, half],
  ])
    f.box((l + r) / 2, 7.88, 0.13, r - l, 0.34, 0.26, 0.006)
}
// A fluted console, full at the top and dying into the wall at its foot.
function bracket(f: Mason) {
  const w = 0.115,
    flutes = 5,
    n = flutes * 6
  const out = (y: number) => {
    const t = Math.min(1, Math.max(0, (y - 8.3) / 0.84))
    return 0.03 + 0.23 * t ** 2.4
  }
  const rows = Array.from({ length: 13 }, (_, i) => 8.24 + (0.9 * i) / 12)
  const at = (i: number, y: number): XYZ => {
    const u = (i / n) * flutes,
      hollow = Math.sin(Math.PI * Math.min(1, Math.max(0, ((u % 1) - 0.15) / 0.7)))
    const fade = Math.min(1, Math.max(0, (y - 8.27) / 0.14))
    return [-w + (2 * w * i) / n, y, out(y) - 0.034 * hollow * fade]
  }
  for (let j = 0; j < rows.length - 1; j++) {
    const [y, Y] = [rows[j], rows[j + 1]]
    for (let i = 0; i < n; i++) f.quad(at(i, y), at(i + 1, y), at(i + 1, Y), at(i, Y))
    f.quad([-w, y, 0], at(0, y), at(0, Y), [-w, Y, 0])
    f.quad(at(n, y), [w, y, 0], [w, Y, 0], at(n, Y))
  }
}
// A rolled corbel laid with small gilded scales.
function scales(f: Mason) {
  const w = 0.105
  const roll = (t: number): [number, number] => {
    const a = t * 2.5
    return [9.38 + 0.24 * Math.cos(a), -0.02 + 0.13 * Math.sin(a)]
  }
  for (let i = 0; i < 10; i++) {
    const [y, z] = roll(i / 10),
      [Y, Z] = roll((i + 1) / 10)
    f.quad([-w, Y, Z], [w, Y, Z], [w, y, z], [-w, y, z])
    for (const s of both) f.tri([s * w, y, z], [s * w, Y, Z], [s * w, 9.38, -0.05])
    for (const s of both) f.tri([s * w, Y, Z], [s * w, y, z], [s * w, 9.38, -0.05])
  }
  f.use('gilt', 0xffffff)
  for (let i = 0; i < 9; i++) {
    const [y, z] = roll((i + 0.6) / 10)
    const count = i % 2 ? 4 : 5
    for (let k = 0; k < count; k++)
      lobe(f, (k - (count - 1) / 2) * 0.042, y, z - 0.004, 0.021, 0.025, 0.02, 6, 3)
  }
  f.use('marble', tones.trim)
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
  f.box(0, 6.42, 0.03, 2.2, 0.52, 0.1)
  for (const s of both) {
    // A small cyma caps each shoulder, above the ear of the marble band.
    const c = s * 1.38,
      w = 0.44
    run(
      f,
      [
        [c - w, 0],
        [c - w, 0.08],
        [c + w, 0.08],
        [c + w, 0],
      ],
      [
        [0, 6.72],
        [0.02, 6.74],
        [0.02, 6.77],
        ...curve([0.02, 6.78], [0.09, 6.88], -0.18, 5),
        [0.1, 6.92],
      ],
    )
    // Stepped outer margin with a small ear at mid height.
    f.box(s * 1.8, sill, 0.02, 0.14, 5.65, 0.08, 0.01)
    f.box(s * 1.89, 4.6, 0.02, 0.1, 1.3, 0.08, 0.01)
  }
  // Band of blue-grey veined marble, read from A45523S at 490 pixels a metre. It
  // stands up in an ear at each top corner and widens beside the bronze.
  const i = 1.21,
    o = 1.47
  const side = [
    [o, 1.66],
    [o, 5.12],
    [o + 0.03, 5.17],
    [o + 0.11, 5.17],
    [o + 0.11, 5.98],
    [o, 5.98],
    [o, 6.65],
    [i - 0.06, 6.65],
    [i - 0.06, 6.41],
  ]
  const band = [
    [-i, 1.66],
    [-i, 6.09],
    [i, 6.09],
    [i, 1.66],
    ...side,
    ...side.map(([x, y]) => [-x, y]).reverse(),
  ]
  // A flat margin of the wall stone steps round it.
  const m = 0.055
  const margin = side.slice(0, 8).map(([x, y], k) => [x + (k < 7 ? m : -m), y + (k > 5 ? m : 0)])
  const edge = (s: number) => [
    ...side.slice(0, 8).map(([x, y]) => [s * x, y]),
    ...margin.map(([x, y]) => [s * x, y]).reverse(),
  ]
  for (const s of both) f.slab(s > 0 ? edge(s) : edge(s).reverse(), 0, 0.075)
  f.use('cipollino', 0xa9aaa8)
  f.slab(band, 0.05, 0.02)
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
  // Square gilded points in pale discs, with a low spray of leaves winding
  // between each pair and the next.
  const c = (i + o) / 2,
    step = 0.69,
    top = 6.23
  const stud = (x: number, y: number) => {
    f.use('marble', tones.trim)
    f.slab(arc(x, y, 0.082, 0, 2 * Math.PI, 24).slice(0, -1), 0.07, 0.018)
    f.use('gilt', 0xffffff)
    const w = 0.042
    const tip: XYZ = [x, y, 0.135]
    const q: XYZ[] = [
      [x - w, y - w, 0.092],
      [x + w, y - w, 0.092],
      [x + w, y + w, 0.092],
      [x - w, y + w, 0.092],
    ]
    for (let k = 0; k < 4; k++) f.tri(q[k], q[(k + 1) % 4], tip)
  }
  const sprig = (x: number, y: number, dx: number, dy: number, hand: number) => {
    f.use('cipollino', 0xa3a5a4)
    const l = Math.hypot(dx, dy)
    const place = (t: number, u: number, z: number): XYZ => [
      x + dx * t - (dy / l) * u,
      y + dy * t + (dx / l) * u,
      z,
    ]
    const wave = (t: number) => 0.075 * hand * Math.cos(t * Math.PI)
    const stem = Array.from({ length: 13 }, (_, k) => {
      const t = 0.12 + (0.76 * k) / 12
      return place(t, wave(t), 0.073)
    })
    f.tube(stem, (t) => 0.013 - 0.006 * t, 5)
    for (let k = 0; k < 6; k++) {
      const t = 0.2 + k * 0.11,
        g = k % 2 ? 1 : -1
      const root = wave(t),
        reach = Math.max(-0.11, Math.min(0.11, root + g * 0.085))
      const [a, b] = [place(t, root, 0.074), place(t + 0.13, reach, 0.076)]
      const [p, q] = [
        place(t + 0.03, root + (reach - root) * 0.75, 0.071),
        place(t + 0.11, root + (reach - root) * 0.3, 0.071),
      ]
      const rib = place(t + 0.07, (root + reach) / 2, 0.092)
      for (const [u, v] of [
        [a, q],
        [q, b],
        [b, p],
        [p, a],
      ]) {
        f.tri(u, v, rib)
        f.tri(v, u, rib)
      }
    }
  }
  for (const s of both)
    for (let k = 0; k < 7; k++) {
      stud(s * c, top - k * step)
      sprig(s * c, top - k * step, 0, k < 6 ? -step : -0.45, k % 2 ? s : -s)
    }
  for (let k = 0; k < 4; k++) {
    const x = -c + (k * c) / 2
    if (k) stud(x, top)
    sprig(x, top, c / 2, 0, k % 2 ? 1 : -1)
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
    f.use('walnut', 0x675143)
    f.box(c, sill, z - 0.05, w, top - sill, 0.08, 0.008)
    f.use('olive', 0x6f4e30)
    f.box(c, sill + 0.02, z - 0.1, w - 0.03, top - sill - 0.04, 0.02, 0.006)
    f.use('bronze', 0x737e82)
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
      // Walnut, dark and reddish. In A45523S and A47919S it sends back half of what the stone does.
      // Raised frame, sloping bevel, gilt fillet, then the sunk square.
      ring(0.41, 0.4, 0, 0.06, 0x61503e)
      ring(0.4, 0.375, 0.06, 0.06, 0x6a5844)
      ring(0.375, 0.36, 0.06, 0.036, 0x403328)
      ring(0.36, 0.335, 0.036, 0.052, 0x73614b)
      ring(0.335, 0.32, 0.052, 0.046, 0x5a4b3a)
      ring(0.32, 0.24, 0.046, 0.004, 0x7c6a52)
      ring(0.24, 0.225, 0.004, 0.024, 0x43372a)
      f.use('bronze', 0x5c5a51)
      const e = 0.225
      f.quad(
        [c - e, m - e, z + 0.008],
        [c + e, m - e, z + 0.008],
        [c + e, m + e, z + 0.008],
        [c - e, m + e, z + 0.008],
      )
      // Dull coppery rings one inside another, tied by a knob on each axis.
      f.use('bronze', 0x978b80)
      const circle = (r: number, d: number, thick: number) =>
        f.tube(
          arc(c, m, r, 0, 2 * Math.PI, 28).map(([x, y]): XYZ => [x, y, z + d]),
          thick,
          5,
        )
      circle(0.152, 0.013, 0.013)
      circle(0.105, 0.014, 0.011)
      circle(0.06, 0.016, 0.011)
      lobe(f, c, m, z + 0.008, 0.032, 0.032, 0.028, 10, 3)
      for (let q = 0; q < 4; q++) {
        const a = (q * Math.PI) / 2,
          b = a + Math.PI / 4
        lobe(f, c + 0.16 * Math.cos(a), m + 0.16 * Math.sin(a), z + 0.008, 0.032, 0.032, 0.02, 8, 2)
        lobe(f, c + 0.082 * Math.cos(a), m + 0.082 * Math.sin(a), z + 0.008, 0.022, 0.022, 0.018, 8, 2)
        lobe(f, c + 0.25 * Math.cos(b), m + 0.25 * Math.sin(b), z + 0.008, 0.017, 0.017, 0.012, 6, 1)
      }
      // Four-sided bosses, two on every rail and two on the stiles between.
      f.use('bronze', 0xa39684)
      const stud = (x: number, y: number) => lobe(f, x, y, z - 0.01, 0.042, 0.042, 0.036, 4, 1)
      for (const a of both) {
        stud(c + a * 0.45, y - 0.005)
        for (const q of both) stud(c + a * 0.45, m + q * 0.155)
        stud(c + a * 0.15, y - 0.005)
        if (k === 3) for (const x of [0.45, 0.15]) stud(c + a * x, y + height - 0.055)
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
  f.use('bronze', 0x606a66)
  const eye = sill + 0.45,
    r0 = 0.165
  for (const s of both) {
    const c = s * 0.65
    const a = s > 0 ? 0.36 : -half,
      b = s > 0 ? half : -0.36
    f.slab(rect(a, sill, b, head), z - 0.03, 0.03, [
      arc(c, eye, r0, 0, 2 * Math.PI, 28).slice(0, -1),
      ...[0, 1, 2, 3].map((q) => {
        const t = Math.PI / 4 + (q * Math.PI) / 2
        return arc(c + 0.235 * Math.cos(t), eye + 0.235 * Math.sin(t), 0.026, 0, 2 * Math.PI, 8).slice(
          0,
          -1,
        )
      }),
    ])
    // A flat spiral hangs in the opening, tied to its edge by eight short bars.
    const spiral: XYZ[] = Array.from({ length: 48 }, (_, i) => {
      const t = i / 47,
        turn = -t * 5 * Math.PI,
        r = 0.11 * (1 - 0.88 * t)
      return [c + r * Math.cos(turn), eye + r * Math.sin(turn), z - 0.012]
    })
    f.tube(spiral, 0.011, 5)
    for (let q = 0; q < 8; q++) {
      const t = ((q + 0.5) * Math.PI) / 4
      const at = (r: number): XYZ => [c + r * Math.cos(t), eye + r * Math.sin(t), z - 0.012]
      f.tube([at(0.105), at(r0 + 0.005)], 0.011, 5)
    }
  }
  // Raised centre box with a sunk field. Its relief cannot be read, so it is plain.
  const [low, high] = [sill - 0.05, sill + 0.79]
  f.box(0, low, z, 0.9, high - low, 0.1, 0.012)
  f.box(0, high - 0.02, z - 0.02, 0.8, head - high + 0.02, 0.03)
  f.slab(rect(-0.45, low, 0.45, high), z + 0.05, 0.035, [rect(-0.33, low + 0.12, 0.33, high - 0.1)])
  for (const s of both) f.box(s * 0.39, low + 0.05, z + 0.09, 0.055, high - low - 0.1, 0.03, 0.012)
}
