import { Form, type XYZ } from '../cours/form.ts'
import { arc, curve, lobe, run, type Point } from '../italy/mould.ts'
import { bend } from './bend.ts'
import { finial, leaf } from './crowns.ts'
import { coursed, lion } from './basement.ts'
import { archedBay, balcony, belt, gable, keystone, lowArch, plinth, weather } from './front.ts'
import { baluster, column, courses, crown, curl, grille, rect, tone, urn, type Mason } from './parts.ts'
import { level } from './plan.ts'

// The sides and the back of the Petit Palais. Bays and drums from Girault's
// plan, heights and carving from his album of about 1900, images 42 to 46 of
// the scan at the Petit Palais. x runs along a front, z out from its frieze.
// See research/petit-palais.md for what is measured and what is inferred.
export const bay = { wide: 6.9, half: 1.58, spring: 12.2, pier: 0.95, over: 0.95 }
export const drum = { x: 122.4, z: 34.4, r: 6.75, turn: 34, between: 53, reach: 90 }
export const back = { x: 126.5, half: 29, bays: [10.05, 17, 23.95], centre: 5.7, proud: 1.35 }
export const dome: [number, number][] = [
  // [height, radius] of the slates
  [20.4, 5.95],
  [21.5, 5.95],
  [22.6, 5.86],
  [24, 5.62],
  [25.2, 5.2],
  [26.2, 4.55],
  [26.9, 3.75],
  [27.4, 2.8],
  [27.7, 1.9],
]
const sides = [-1, 1] as const
const field = -0.14
const foot = 0.25
const pitch = (level.string - level.plinth) / 6
const straight = (a: number, b: number, z: number): Point[] => [
  [a, z],
  [b, z],
]

// Flowers strung between two pins, and a bunch hanging straight down.
function swag(f: Mason, x0: number, x1: number, y: number, sag: number, z: number) {
  const n = Math.round(Math.abs(x1 - x0) / 0.1)
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * 2 - 1
    const fat = 0.07 + 0.075 * (1 - t * t)
    const [x, h] = [x0 + ((x1 - x0) * i) / n, y - sag * (1 - t * t)]
    for (const q of sides)
      lobe(
        f,
        x,
        h + q * fat * 0.55,
        z,
        0.075 * f.vary(0.2),
        fat * 0.7 * f.vary(0.2),
        0.06 + fat * 0.5,
        6,
        2,
      )
  }
}
function drop(f: Mason, x: number, y: number, long: number, z: number) {
  const n = Math.round(long / 0.11)
  for (let i = 0; i < n; i++) {
    const t = i / n
    const w = 0.13 * (1 - 0.7 * t)
    lobe(
      f,
      x + (i % 2 ? 1 : -1) * w * 0.35,
      y - long * t,
      z,
      w * f.vary(0.2),
      0.085,
      0.05 + w * 0.5,
      6,
      2,
    )
  }
}
// The scrolled console that ties an arch to the architrave.
function corbel(f: Mason, y: number, z: number) {
  f.use('stone', tone.pale)
  const top = level.architrave
  const rows = 8
  const out = (t: number) => 0.14 + 0.26 * Math.sin(t * Math.PI * 0.55) ** 2
  for (let i = 0; i < rows; i++) {
    const [a, b] = [i / rows, (i + 1) / rows]
    const [p, q] = [y + (top - y) * a, y + (top - y) * b]
    const [m, n] = [0.2 + 0.09 * a, 0.2 + 0.09 * b]
    f.quad([-m, p, z + out(a)], [m, p, z + out(a)], [n, q, z + out(b)], [-n, q, z + out(b)])
    for (const s of sides) {
      const c: XYZ[] = [
        [s * m, p, z - 0.1],
        [s * m, p, z + out(a)],
        [s * n, q, z + out(b)],
        [s * n, q, z - 0.1],
      ]
      if (s > 0) f.quad(c[1], c[0], c[3], c[2])
      else f.quad(c[0], c[1], c[2], c[3])
    }
  }
  f.quad([-0.2, y, z - 0.1], [0.2, y, z - 0.1], [0.2, y, z + out(0)], [-0.2, y, z + out(0)])
  for (const s of sides)
    f.at(s * 0.29, top - 0.2, z + 0.18, s * 90, () => curl(f, 0, 0, 0.17, 1.4, 0, s, 0.025, 14))
}
// A mask on the keystone of each basement light.
function mask(f: Mason, z: number) {
  keystone(f, 3.42, z, 0.5)
  f.use('stone', tone.pale)
  lobe(f, 0, 4.32, z + 0.34, 0.15, 0.2, 0.17, 10, 4)
  lobe(f, 0, 4.29, z + 0.46, 0.035, 0.07, 0.08, 6, 2)
  for (const s of sides) {
    lobe(f, s * 0.06, 4.36, z + 0.47, 0.03, 0.018, 0.03, 6, 2)
    for (let k = 0; k < 4; k++)
      lobe(f, s * (0.12 + 0.03 * k), 4.5 - k * 0.12, z + 0.32, 0.07, 0.08, 0.1, 6, 2)
  }
  lobe(f, 0, 4.18, z + 0.44, 0.06, 0.025, 0.04, 6, 2)
}
// Column under an impost block, half a shaft in front of the jamb.
function shaft(f: Mason, x: number) {
  const [z, r] = [0.06, 0.33]
  const square = (inner: number, outer: number, face: number): Point[] => {
    const [a, b] = x > 0 ? [inner, outer] : [-outer, -inner]
    return [
      [a, -0.6],
      [a, face],
      [b, face],
      [b, -0.6],
    ]
  }
  f.use('stone', tone.pale)
  run(f, square(1.36, 2.46, 0.44), [
    [0.03, level.sill],
    [0.03, level.sill + 0.1],
    [0, level.sill + 0.13],
    [0, 6.02],
    [0.035, 6.05],
    [0.035, 6.13],
    [-0.6, 6.14],
  ])
  f.box(x, 6.13, z, 0.92, 0.11, 0.92, 0.012)
  const ring = (y: number, q: number, h: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5
      return [y + h / 2 + (h / 2) * Math.sin(a), q + (h / 2) * Math.cos(a)]
    })
  f.lathe(
    x,
    z,
    [
      ...ring(6.24, 0.39, 0.11),
      [6.36, 0.385],
      [6.38, 0.37],
      ...ring(6.38, 0.36, 0.07),
      [6.47, r + 0.02],
      [6.5, r],
    ],
    24,
  )
  f.use('stone', tone.wall)
  f.lathe(
    x,
    z,
    Array.from({ length: 9 }, (_, i) => {
      const t = i / 8
      return [6.5 + 4.42 * t, r - 0.045 * Math.max(0, (t - 0.25) / 0.75) ** 1.6]
    }),
    24,
  )
  f.use('stone', tone.pale)
  // Low capital: necking, a ring of leaves and a square top with small horns.
  f.lathe(
    x,
    z,
    [
      ...ring(10.9, 0.29, 0.05),
      [10.96, 0.29],
      [11.08, 0.29],
      [11.17, 0.34],
      [11.24, 0.4],
      [11.27, 0.36],
    ],
    24,
  )
  f.at(x, 0, z, 0, () => {
    for (let i = 0; i < 12; i++)
      f.at(0, 0, 0, i * 30, () => {
        lobe(f, 0, 11.1, 0.28, 0.055, 0.12, 0.05, 6, 2)
        lobe(f, 0, 11.2, 0.35, 0.05, 0.045, 0.05, 6, 2)
      })
    for (let q = 0; q < 4; q++)
      f.at(0, 11.19, 0, 45 + q * 90, () =>
        f.at(0, 0, 0.43, 90, () => curl(f, 0, 0, 0.085, 1.4, 1.5, 1, 0.025, 12)),
      )
  })
  f.box(x, 11.27, z, 0.84, 0.09, 0.84, 0.02)
  f.use('stone', tone.wall)
  const block = square(1.5, 2.36, 0.38)
  run(f, block, [
    [-0.5, 11.36],
    [0, 11.361],
    [0, 11.72],
  ])
  f.use('stone', tone.pale)
  run(f, block, [
    [0, 11.72],
    [0.03, 11.74],
    [0.03, 11.93],
    [0.09, 11.94],
    ...curve([0.1, 11.97], [0.25, 12.05], -0.15, 3),
    [0.26, 12.08],
    [0.28, 12.14],
    [0.3, 12.2],
    [-0.7, 12.22],
  ])
  // Fine dentils under the cornice of the block.
  const [a, b] = x > 0 ? [1.5, 2.36] : [-2.36, -1.5]
  for (let i = 0; i < 11; i++) f.box(a + ((b - a) * (i + 0.5)) / 11, 11.79, 0.42, 0.045, 0.13, 0.07)
  for (const s of sides)
    for (let i = 0; i < 7; i++)
      f.box(s > 0 ? b + 0.04 : a - 0.04, 11.79, 0.36 - i * 0.078, 0.07, 0.13, 0.045)
}
// One bay: a light in the basement, a tall arched window and its carving.
function window(f: Mason, half: number, columns: boolean) {
  f.use('stone', tone.low)
  lowArch(f, 1.67, half, foot)
  mask(f, foot)
  const wide = half - bay.pier
  archedBay(f, bay.half, bay.spring, wide + 0.01, level.architrave + 0.01, field)
  const top = bay.spring + bay.half
  f.use('stone', tone.pale)
  corbel(f, top - 0.02, field)
  for (const s of sides) {
    swag(f, s * 0.36, s * (wide - 0.12), 14.5, 0.42, field)
    drop(f, s * (wide - 0.14), 14.4, 1.75, field)
    if (columns) shaft(f, s * 1.93)
  }
  f.at(0, level.sill + 0.02, columns ? 0.34 : field - 0.1, 0, () => grille(f, columns ? 2.7 : 3.12, 1.2))
  // Lion heads spout from the gutter over each window.
  f.use('stone', tone.pale)
  f.at(0, 16.93, 0.9, 0, () => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 2 * Math.PI
      lobe(f, 0.13 * Math.cos(a), 0.13 * Math.sin(a), 0, 0.075, 0.075, 0.09, 6, 2)
    }
    lobe(f, 0, 0, 0, 0.14, 0.15, 0.2, 9, 3)
    lobe(f, 0, -0.05, 0.13, 0.07, 0.06, 0.12, 7, 2)
  })
}
// The strip between two windows, with its cap under the architrave.
function strip(f: Mason, a: number, b: number, face = true) {
  f.use('stone', tone.wall)
  if (face)
    f.quad([a, level.sill, 0], [b, level.sill, 0], [b, level.architrave, 0], [a, level.architrave, 0])
  for (const x of [a, b]) {
    const c: XYZ[] = [
      [x, level.sill, field - 0.02],
      [x, level.sill, 0],
      [x, level.architrave, 0],
      [x, level.architrave, field - 0.02],
    ]
    if (x === a) f.quad(c[0], c[1], c[2], c[3])
    else f.quad(c[1], c[0], c[3], c[2])
  }
  f.use('stone', tone.pale)
  const round: Point[] = [
    [a, field],
    [a, 0],
    [b, 0],
    [b, field],
  ]
  run(f, round, [
    [0.06, level.sill],
    [0.06, 6.06],
    [0.09, 6.09],
    [0.09, 6.17],
    [0.02, 6.24],
    [0, 6.26],
  ])
  run(f, round, [
    [0, 14.05],
    [0.05, 14.07],
    [0.05, 14.13],
    [0.03, 14.15],
    [0.03, 14.38],
    ...curve([0.04, 14.4], [0.11, 14.5], -0.2, 3),
    [0.13, 14.52],
    [0.13, level.architrave],
  ])
  const n = Math.max(1, Math.round((b - a) / 0.11))
  for (let i = 0; i < n; i++)
    lobe(f, a + ((b - a) * (i + 0.5)) / n, 14.43, 0.07, 0.04, 0.045, 0.04, 5, 1)
}
// A shallow niche under a shell, over a shelf on a carved cup.
function niche(f: Mason, x: number) {
  const [half, low, spring, deep] = [0.42, 7.78, 10.14, 0.26]
  const p = bay.pier
  const hole = [[-half, low], [half, low], ...arc(0, spring, half, 0, Math.PI, 14)]
  f.at(x, 0, 0, 0, () => {
    f.use('stone', tone.wall)
    f.slab(rect(-p, level.sill, p, level.architrave), -deep, deep, [hole])
    f.slab(
      [
        [-half, low],
        [half, low],
        [half, spring],
        [-half, spring],
      ],
      -deep,
      0.001,
    )
    // Ribs of the shell spread from its foot to the edge of the arch.
    f.use('stone', tone.pale)
    const ribs = 11
    for (let i = 0; i < ribs; i++) {
      const [a, b] = [(i / ribs) * Math.PI, ((i + 1) / ribs) * Math.PI]
      const m = (a + b) / 2
      const rim = (t: number, z: number): XYZ => [half * Math.cos(t), spring + half * Math.sin(t), z]
      const root: XYZ = [0, spring, -deep]
      const mid = (t: number, k: number): XYZ => [
        k * half * Math.cos(t),
        spring + k * half * Math.sin(t),
        -deep * (1 - k * k * 0.75),
      ]
      f.tri(root, mid(a, 0.6), mid(m, 0.55))
      f.tri(root, mid(m, 0.55), mid(b, 0.6))
      f.quad(mid(a, 0.6), rim(a, 0), rim(m, -0.09), mid(m, 0.55))
      f.quad(mid(m, 0.55), rim(m, -0.09), rim(b, 0), mid(b, 0.6))
      lobe(f, 0.47 * Math.cos(m), spring + 0.47 * Math.sin(m), 0, 0.055, 0.055, 0.035, 6, 1)
    }
    for (const s of sides)
      for (let y = low + 0.1; y < spring; y += 0.09)
        lobe(f, s * (half + 0.045), y, 0, 0.03, 0.036, 0.025, 5, 1)
    // Small console over the shell.
    f.box(0, 11.44, 0.09, 0.44, 0.07, 0.24, 0.012)
    f.box(0, 10.72, 0.05, 0.22, 0.72, 0.14, 0.03)
    for (const s of sides) {
      f.at(s * 0.12, 11.3, 0.1, s * 90, () => curl(f, 0, 0, 0.11, 1.3, 0, s, 0.02, 12))
      f.at(s * 0.12, 10.82, 0.08, s * 90, () => curl(f, 0, 0, 0.07, 1.3, 3, -s, 0.018, 10))
    }
    for (let i = 0; i < 4; i++) lobe(f, 0, 11.2 - i * 0.13, 0.11, 0.07, 0.08, 0.05, 6, 2)
    // Shelf.
    run(
      f,
      [
        [-0.52, -0.05],
        [-0.52, 0.3],
        [0.52, 0.3],
        [0.52, -0.05],
      ],
      [
        [-0.3, 7.46],
        [0, 7.462],
        [0.03, 7.54],
        ...curve([0.04, 7.56], [0.14, 7.65], -0.2, 3),
        [0.16, 7.67],
        [0.16, 7.77],
        [-0.6, 7.79],
      ],
    )
    // Gadrooned cup and its garland.
    f.lathe(
      0,
      0.04,
      [
        [6.86, 0.02],
        [6.94, 0.12],
        [7.02, 0.13],
        [7.06, 0.1],
        [7.16, 0.24],
        [7.3, 0.33],
        [7.38, 0.33],
        [7.46, 0.28],
      ],
      36,
      0.05,
      12,
    )
    for (const s of sides) {
      swag(f, s * 0.04, s * 0.44, 7.24, 0.14, 0.14)
      drop(f, s * 0.44, 7.3, 0.5, 0.02)
    }
    drop(f, 0, 6.92, 0.4, 0.02)
  })
  strip(f, x - p, x + p, false)
}
// The panel carved over each pier in the frieze. Its letters cannot be read in
// the album, so the field is left plain.
function tablet(f: Mason, x: number) {
  f.at(x, 0, 0, 0, () => {
    f.use('stone', tone.pale)
    f.slab(rect(-1.04, 15.37, 1.04, 15.93), 0, 0.045, [rect(-0.95, 15.44, 0.95, 15.86)])
    for (const s of sides) {
      curl(f, s * 0.98, 15.82, 0.12, 1.2, s > 0 ? 0 : Math.PI, s, 0.03, 12)
      for (let i = 0; i < 6; i++)
        f.lathe(
          s * 0.72 + (i - 2.5) * 0.065,
          0.1,
          [
            [15.1, 0.03],
            [15.2, 0.018],
          ],
          7,
        )
    }
  })
}
// Round shield on the balustrade, with the city's ship or the letters RF.
function shield(f: Mason, x: number, ship: boolean) {
  const z = -0.42
  f.at(x, 0, z, 0, () => {
    f.use('stone', tone.pale)
    f.box(0, level.cornice, -0.2, 1.5, 1.95, 0.52, 0.02)
    f.box(0, 19.03, -0.17, 1.0, 0.16, 0.62, 0.03)
    const y = 18.55
    f.slab(arc(0, y, 0.42, 0, 2 * Math.PI, 24).slice(0, -1), 0.05, 0.06)
    const ring = arc(0, y, 0.42, 0, 2 * Math.PI, 28).map(([a, b]): XYZ => [a, b, 0.12])
    f.tube(ring, 0.055, 6)
    if (ship) {
      // Hull, mast and a full sail.
      lobe(f, 0, y - 0.13, 0.11, 0.25, 0.08, 0.06, 10, 2)
      f.bar([0, y - 0.1, 0.13], [0, y + 0.3, 0.13], 0.025)
      lobe(f, 0.02, y + 0.09, 0.11, 0.15, 0.13, 0.08, 8, 2)
      for (const s of sides) f.bar([0, y + 0.27, 0.13], [s * 0.24, y - 0.09, 0.12], 0.014)
    } else {
      const line = (list: [number, number][]) =>
        f.tube(
          list.map(([a, b]): XYZ => [a, y + b, 0.13]),
          0.026,
          5,
        )
      line([
        [-0.17, -0.22],
        [-0.17, 0.22],
        [-0.02, 0.22],
        [0.05, 0.12],
        [-0.02, 0.01],
        [-0.17, 0],
      ])
      line([
        [-0.06, 0],
        [0.06, -0.22],
      ])
      line([
        [0.09, -0.22],
        [0.09, 0.2],
        [0.27, 0.2],
      ])
      line([
        [0.09, 0.02],
        [0.22, 0.02],
      ])
    }
    // Scrolls above, a wreath of leaves below, and the tongue that ties it down.
    for (const s of sides) {
      curl(f, s * 0.42, 18.98, 0.17, 1.3, s > 0 ? Math.PI : 0, -s, 0.05, 14)
      for (let k = 0; k < 9; k++) {
        const a = -Math.PI / 2 + s * (0.25 + k * 0.19)
        leaf(f, 0.5 * Math.cos(a), y + 0.5 * Math.sin(a), 0.07, a + s * 0.9, 0.24, 0.07, 0.08)
        leaf(f, 0.52 * Math.cos(a), y + 0.52 * Math.sin(a), 0.06, a - s * 0.3, 0.2, 0.06, 0.07)
      }
    }
    f.box(0, 17.5, 0.09, 0.22, 0.62, 0.2, 0.03)
    f.box(0, 18.06, 0.12, 0.3, 0.12, 0.26, 0.03)
    f.lathe(
      0,
      -0.17,
      [
        [19.18, 0.2],
        [19.23, 0.2],
        [19.27, 0.11],
        [19.31, 0.12],
        [19.36, 0.24],
        [19.47, 0.3],
        [19.57, 0.29],
        [19.62, 0.31],
        [19.66, 0.3],
        [19.7, 0.24],
        [19.8, 0.12],
        [19.83, 0.06],
        [19.88, 0.075],
        [19.94, 0.03],
        [19.96, 0.002],
      ],
      20,
    )
  })
}
// Solid foot and coping of the balustrade.
function rail(f: Mason, a: number, b: number) {
  const path = straight(a, b, -0.42)
  f.use('stone', tone.wall)
  run(f, path, [
    [0.1, level.cornice + 0.02],
    [0.1, level.parapet - 0.14],
    [0.06, level.parapet - 0.1],
    [0, level.parapet],
    [-0.3, level.parapet + 0.001],
  ])
  f.quad(
    [b, level.cornice, -0.72],
    [a, level.cornice, -0.72],
    [a, level.parapet, -0.72],
    [b, level.parapet, -0.72],
  )
  f.use('stone', tone.pale)
  run(f, path, [
    [-0.32, level.coping - 0.17],
    [0.03, level.coping - 0.17],
    [0.05, level.coping - 0.12],
    [0.05, level.coping - 0.04],
    [0, level.coping],
    [-0.36, level.coping + 0.001],
    [-0.36, level.coping - 0.17],
  ])
}
function posts(f: Mason, x: number) {
  f.use('stone', tone.pale)
  for (const s of sides) {
    f.box(x + s * 1.75, level.parapet, -0.57, 0.62, 0.78, 0.3)
    f.slab(rect(x + s * 1.75 - 0.2, 18.2, x + s * 1.75 + 0.2, 18.64), -0.421, 0.04, [
      rect(x + s * 1.75 - 0.15, 18.25, x + s * 1.75 + 0.15, 18.59),
    ])
    baluster(f, x + s * 2.28, -0.57)
    f.box(x + s * 2.55, level.parapet, -0.57, 0.22, 0.78, 0.3)
  }
  for (let i = 0; i < 11; i++) baluster(f, x + (i - 5) * 0.255, -0.57)
}
// Iron pipe with a collar at each joint.
function pipe(f: Mason, x: number) {
  f.use('metal', 0x6a675d)
  f.at(x, 0, 0, 0, () => {
    f.tube(
      [
        [0, 0.05, 0.52],
        [0, 3.85, 0.4],
        [0, 4.1, 0.6],
        [0, 4.9, 0.6],
        [0, 5.3, 0.17],
        [0, 14.4, 0.17],
        [0, 14.7, 0.3],
        [0, 15.95, 0.3],
        [0, 16.1, 0.95],
      ],
      0.075,
      8,
    )
    for (let y = 6; y < 14.5; y += 1)
      f.lathe(
        0,
        0.17,
        [
          [y - 0.05, 0.095],
          [y + 0.05, 0.095],
        ],
        10,
      )
  })
}
// Plain channelled wall of the basement with the strip above it.
function solid(f: Mason, a: number, b: number) {
  if (b - a < 0.02) return
  f.use('stone', tone.wall)
  run(f, straight(a, b, foot), coursed)
}
function footing(f: Mason, a: number, b: number) {
  f.use('stone', tone.low)
  run(f, straight(a, b, foot), plinth)
}

// Eight bays between the bowed corner of the avenue and the drum at the back.
export function petitSide() {
  const form = new Form(1900)
  const f = form as unknown as Mason
  const bays = 8
  const half = (bays * bay.wide) / 2
  // The wall runs on into the drum, and into the corner of the avenue.
  const end = half + bay.over
  footing(f, -end, end)
  belt(f, straight(-end, end, foot))
  crown(f, straight(-end, end, 0))
  rail(f, -end, end)
  for (let i = 0; i < bays; i++) {
    const x = (i - (bays - 1) / 2) * bay.wide
    f.at(x, 0, 0, 0, () => window(f, bay.wide / 2, true))
    posts(f, x)
  }
  for (let i = 0; i <= bays; i++) {
    const x = i * bay.wide - half
    if (i && i < bays) {
      niche(f, x)
      tablet(f, x)
      shield(f, x, i % 2 === 0)
    } else {
      const s = i ? -1 : 1
      strip(f, ...ordered(-s * end, x + s * bay.pier))
      solid(f, ...ordered(-s * end, x))
      shield(f, x, true)
      pipe(f, x - s * 0.5)
    }
  }
  weather(form)
  return form
}

// One of the two round corners, with its dome.
export function petitCorner() {
  const form = new Form(1901)
  const f = form as unknown as Mason
  const rad = Math.PI / 180
  const along = (degrees: number) => degrees * rad * drum.r
  const end = along(drum.reach)
  const step = along(drum.between)
  footing(f, -end, end)
  belt(f, straight(-end, end, foot))
  crown(f, straight(-end, end, 0))
  rail(f, -end, end)
  for (const k of [-1, 0, 1]) {
    const x = k * step
    f.at(x, 0, 0, 0, () => window(f, step / 2, false))
    f.use('stone', tone.pale)
    for (let i = 0; i < 13; i++) baluster(f, x + (i - 6) * 0.255, -0.57)
    for (const s of sides) f.box(x + s * 1.86, level.parapet, -0.57, 0.34, 0.78, 0.3)
  }
  for (const k of [-1.5, -0.5, 0.5, 1.5]) {
    const x = k * step
    // Two strips with a sunk field between them, and flowers over all.
    for (const s of sides) {
      const outer = Math.abs(k) > 1 && s === Math.sign(k)
      const [a, b] = [x + s * 0.24, outer ? s * end : x + s * bay.pier]
      strip(f, Math.min(a, b), Math.max(a, b))
      f.use('stone', tone.pale)
      f.at(x + s * 0.6, 14.42, 0.08, 0, () => {
        lobe(f, 0, 0, 0, 0.19, 0.24, 0.2, 10, 3)
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * 2 * Math.PI
          lobe(f, 0.22 * Math.cos(a), 0.24 * Math.sin(a), 0, 0.09, 0.09, 0.12, 6, 2)
        }
      })
      urn(f, x + s * 0.62, -0.6)
      if (outer) solid(f, ...ordered(s * end, k * step))
    }
    f.use('stone', tone.wall)
    f.quad(
      [x - 0.25, level.sill, field],
      [x + 0.25, level.sill, field],
      [x + 0.25, level.architrave, field],
      [x - 0.25, level.architrave, field],
    )
    f.use('stone', tone.pale)
    swag(f, x - 0.5, x + 0.5, 14.4, 0.25, 0.05)
    drop(f, x, 14.2, 1.9, field)
    f.box(x, level.parapet - 0.02, -0.57, 0.5, 0.8, 0.3)
    f.box(x, 11.85, field + 0.04, 0.48, 0.32, 0.12, 0.02)
  }
  bend(form, drum.r, 0.35)
  lead(f)
  weather(form)
  return form
}
// Leadwork of the round dome: gutter, paired ribs hung with leaves, oval
// lights, cresting and spike.
function lead(f: Mason) {
  f.use('metal', tone.lead)
  f.lathe(
    0,
    0,
    [
      [level.cornice, 6.05],
      [20.1, 6.05],
      [20.12, 6.2],
      [20.3, 6.22],
      [20.36, 6.12],
      [20.55, 6.1],
      [20.62, 5.97],
    ],
    64,
  )
  // How far out and how steep the slates are at a height.
  const at = (t: number) => {
    const k = Math.min(dome.length - 1.001, t * (dome.length - 1))
    const i = Math.floor(k)
    const [p, q] = [dome[i], dome[i + 1]]
    return {
      y: p[0] + (q[0] - p[0]) * (k - i),
      r: p[1] + (q[1] - p[1]) * (k - i),
      lean: Math.atan2(p[1] - q[1], q[0] - p[0]),
    }
  }
  // The windows are 53 degrees apart. The rest of the ring is shared evenly.
  const rest = (360 - 3 * drum.between) / 4
  const ribs = [-1.5, -0.5, 0.5, 1.5].map((k) => k * drum.between)
  ribs.push(1.5 * drum.between + rest, 180, -1.5 * drum.between - rest)
  for (const a of ribs)
    for (const s of sides) {
      f.at(0, 0, 0, a, () => {
        const path = Array.from({ length: 17 }, (_, i): XYZ => {
          const { y, r } = at(i / 16)
          const x = s * Math.min(0.42, r * 0.16)
          return [x, y, Math.sqrt(r * r - x * x) + 0.02]
        })
        f.tube(path, 0.1, 6)
        // Leaves and berries lie along the upper two thirds.
        for (let i = 9; i < 40; i++) {
          const { y, r, lean } = at(i / 40)
          const x = s * Math.min(0.42, r * 0.16)
          f.at(
            x,
            y,
            Math.sqrt(r * r - x * x) + 0.09,
            0,
            () => {
              for (const q of sides) lobe(f, q * 0.08, 0, 0, 0.1, 0.09, 0.09 * f.vary(0.3), 6, 1)
              lobe(f, 0, 0.05, 0.03, 0.06, 0.06, 0.09, 6, 1)
            },
            -lean,
          )
        }
      })
    }
  const lights = [
    -drum.between,
    0,
    drum.between,
    1.5 * drum.between + rest / 2,
    -1.5 * drum.between - rest / 2,
  ]
  for (const a of lights)
    f.at(0, 0, 0, a, () => {
      const { y, r } = { y: 25.7, r: 4.88 }
      f.at(
        0,
        y,
        r,
        0,
        () => {
          const oval = (w: number, h: number, z: number) =>
            arc(0, 0, 1, 0, 2 * Math.PI, 24).map(([p, q]): XYZ => [p * w, q * h, z])
          f.use('metal', tone.lead)
          f.slab(
            oval(0.52, 0.66, 0)
              .slice(0, -1)
              .map(([p, q]) => [p, q]),
            -0.6,
            0.95,
          )
          f.use('glass', tone.dark)
          f.slab(
            oval(0.36, 0.49, 0)
              .slice(0, -1)
              .map(([p, q]) => [p, q]),
            0.34,
            0.02,
          )
          f.use('metal', tone.lead)
          f.tube(oval(0.42, 0.56, 0.38), 0.1, 7)
          // Hood with scrolled ends, a spray on top and a drop of leaves below.
          f.tube(
            arc(0, 0.12, 0.66, 0.15, Math.PI - 0.15, 14).map(([p, q]): XYZ => [p, q, 0.36]),
            0.1,
            6,
          )
          for (const s of sides) {
            curl(f, s * 0.72, 0.18, 0.17, 1.3, s > 0 ? Math.PI : 0, s, 0.055, 14)
            for (let k = 0; k < 3; k++)
              leaf(
                f,
                s * 0.05,
                0.8,
                0.36,
                Math.PI / 2 - s * (0.2 + k * 0.45),
                0.42 - k * 0.07,
                0.1,
                0.12,
              )
            for (let k = 0; k < 3; k++)
              leaf(
                f,
                s * 0.05,
                -0.66,
                0.36,
                -Math.PI / 2 + s * (0.15 + k * 0.4),
                0.5 - k * 0.1,
                0.1,
                0.1,
              )
          }
          lobe(f, 0, 0.82, 0.36, 0.12, 0.14, 0.14, 8, 2)
        },
        -0.5,
      )
    })
  // Rolled cresting.
  f.lathe(
    0,
    0,
    [
      [27.55, 2.2],
      [27.72, 2.3],
      [27.78, 2.2],
      [28.02, 2.15],
      [28.06, 2.25],
      [28.2, 2.32],
      [28.34, 2.25],
      [28.4, 2.05],
      [28.42, 1.1],
      [28.5, 0.02],
    ],
    48,
  )
  for (let i = 0; i < 48; i++)
    f.at(0, 0, 0, i * 7.5, () => lobe(f, 0, 27.9, 2.16, 0.11, 0.09, 0.09, 6, 1))
  for (let i = 0; i < 7; i++)
    f.at(0, 0, 0, ribs[i], () => {
      f.at(0, 28.2, 2.0, 90, () => {
        for (const w of [-0.12, 0.12])
          f.at(0, 0, w, 0, () => curl(f, -0.1, 0.12, 0.42, 1.35, Math.PI * 0.9, 1, 0.09, 20))
      })
      for (const s of sides)
        for (let k = 0; k < 4; k++)
          f.at(0, 28.3, 0, s * (6 + k * 5), () =>
            leaf(f, 0, 0, 2.1, Math.PI / 2 + s * 0.3, 0.5 - k * 0.07, 0.13, 0.15),
          )
    })
  f.at(0, 28.45, 0, 0, () => finial(f, 0, 0, 0), 0, 0.76)
}

// Three bays, the garden door under its balcony, and three bays more.
export function petitBack() {
  const form = new Form(1902)
  const f = form as unknown as Mason
  const { half, bays, centre, proud } = back
  for (const s of sides) {
    const [a, b] = s < 0 ? [-half, -centre] : [centre, half]
    footing(f, a, b)
    belt(f, straight(a, b, foot))
    rail(f, a, b)
    for (const [i, u] of bays.entries()) {
      const x = s * u
      f.at(x, 0, 0, 0, () => window(f, 3.45, true))
      posts(f, x)
      const next = i < 2 ? s * (u + 3.475) : 0
      if (i < 2) {
        solid(f, Math.min(x + s * 3.45, x + s * 3.5), Math.max(x + s * 3.45, x + s * 3.5))
        niche(f, next)
        tablet(f, next)
        shield(f, next, i === 0)
      }
    }
    // The ends against the drum and against the middle.
    const inner = bays[0] - 3.45,
      outer = bays[2] + 3.45
    solid(f, ...ordered(s * centre, s * inner))
    solid(f, ...ordered(s * outer, s * half))
    strip(f, ...ordered(s * centre, s * (inner + bay.pier)))
    strip(f, ...ordered(s * (outer - bay.pier), s * half))
    shield(f, s * outer, true)
    pipe(f, s * (outer + 0.6))
  }
  middle(f)
  // One entablature steps out over the middle and stays open for the arch.
  for (const s of sides) {
    const path: Point[] = [
      [half, 0],
      [centre, 0],
      [centre, proud],
      [2.6, proud],
      [2.6, field],
    ]
    crown(f, s < 0 ? path.map(([x, z]): Point => [-x, z]) : path.reverse())
  }
  weather(form)
  return form
}
const ordered = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)]

function middle(f: Mason) {
  const { centre, proud } = back
  const face = proud + foot
  const door = { half: 1.43, low: 0.65, top: 3.4 }
  const jamb = 1.95
  for (const s of sides) {
    const outline = (list: Point[]) => (s > 0 ? list : list.map(([x, z]): Point => [-x, z]).reverse())
    const path = outline([
      [jamb, face],
      [centre, face],
      [centre, 0],
    ])
    f.use('stone', tone.low)
    run(f, path, plinth)
    f.use('stone', tone.wall)
    run(f, path, coursed)
    // Granite tablet in a moulded frame, tied with ribbons.
    f.at(s * 4.15, 2.75, face, 0, () => {
      f.use('stone', tone.pale)
      f.slab(rect(-0.52, -0.8, 0.52, 0.8), 0, 0.09, [rect(-0.38, -0.66, 0.38, 0.66)])
      f.box(0, 0.8, 0.07, 1.16, 0.09, 0.16, 0.02)
      f.use('stone', tone.deep)
      f.quad([-0.38, -0.66, 0.02], [0.38, -0.66, 0.02], [0.38, 0.66, 0.02], [-0.38, 0.66, 0.02])
      f.use('stone', tone.pale)
      for (let i = 0; i < 5; i++)
        lobe(
          f,
          0.09 * Math.cos(i * 1.257),
          1.08 + 0.09 * Math.sin(i * 1.257),
          0.04,
          0.08,
          0.08,
          0.09,
          6,
          2,
        )
      for (const q of sides) {
        curl(f, q * 0.26, 1.08, 0.16, 1.1, q > 0 ? Math.PI : 0, -q, 0.04, 12)
        for (let k = 0; k < 5; k++)
          lobe(f, q * (0.56 + 0.05 * Math.sin(k * 2)), 0.3 - k * 0.12, 0.02, 0.09, 0.08, 0.08, 6, 2)
        swag(f, q * 0.05, q * 0.4, -0.95, 0.12, 0.02)
      }
    })
    // Pedestal and pair of columns.
    f.use('stone', tone.pale)
    run(
      f,
      outline([
        [2.72, 0],
        [2.72, proud + 0.2],
        [centre - 0.12, proud + 0.2],
        [centre - 0.12, 0],
      ]),
      [
        [0.03, level.sill],
        [0.03, level.sill + 0.1],
        [0, level.sill + 0.13],
        [0, level.block],
        [-1.6, level.block + 0.001],
      ],
    )
    for (const x of [3.45, 4.8]) column(f, s * x, proud - 0.56)
    // The wall between the columns and the wings.
    f.use('stone', tone.wall)
    f.quad(
      [Math.min(s * 2.5, s * centre), level.sill, 0],
      [Math.max(s * 2.5, s * centre), level.sill, 0],
      [Math.max(s * 2.5, s * centre), level.architrave, 0],
      [Math.min(s * 2.5, s * centre), level.architrave, 0],
    )
    f.use('stone', tone.pale)
    const x = ordered(s * 2.6, s * centre)
    f.box((x[0] + x[1]) / 2, level.cornice, proud / 2 - 0.6, x[1] - x[0], 0.12, proud + 1)
    shaft(f, s * 1.93)
  }
  belt(f, [
    [-centre, foot],
    [-centre, face],
    [centre, face],
    [centre, foot],
  ])
  f.use('stone', tone.pale)
  f.quad(
    [-centre, level.sill, face],
    [centre, level.sill, face],
    [centre, level.sill, -0.6],
    [-centre, level.sill, -0.6],
  )
  balcony(f, proud - 0.05)
  archedBay(f, bay.half, bay.spring, 2.72, level.cornice + 2.4, field)
  corbel(f, bay.spring + bay.half - 0.02, field)
  // Door: carved frame, wrought leaves before the dark hall.
  f.use('stone', tone.pale)
  f.slab(rect(-jamb, 0, jamb, level.string), face - 1, 1, [rect(-door.half, 0.001, door.half, door.top)])
  f.slab(rect(-jamb + 0.05, door.low, jamb - 0.05, door.top + 0.5), face, 0.08, [
    rect(-door.half - 0.02, door.low + 0.001, door.half + 0.02, door.top + 0.02),
  ])
  for (const s of sides)
    for (let y = door.low + 0.45; y < door.top + 0.4; y += 0.2)
      leaf(
        f,
        s * (door.half + 0.22),
        y,
        face + 0.08,
        Math.PI / 2 + s * 0.5 * Math.sin(y * 16),
        0.2,
        0.08,
        0.05,
      )
  for (let x = -1.5; x < 1.55; x += 0.2)
    leaf(f, x, door.top + 0.26, face + 0.08, 0.5 * Math.sin(x * 16), 0.2, 0.08, 0.05)
  gate(f, door.half, door.low, door.top, face - 0.75)
  f.use('stone', tone.step)
  for (let i = 0; i < 4; i++)
    f.box(
      0,
      0,
      face + 0.1 + (3 - i) * 0.17 - 0.6,
      2 * (2.3 + (3 - i) * 0.34),
      (door.low * (i + 1)) / 4,
      2 * (0.6 + (3 - i) * 0.17),
      0.015,
    )
  gable(f, centre + 0.95, level.cornice, 2.75, proud)
  // Lead behind the gable, back to the flat roof.
  f.use('metal', tone.lead)
  const [w, h, y] = [centre + 0.7, 2.6, level.cornice + 0.05]
  f.quad([w, y, proud - 0.9], [w, y, -4.4], [0, y + h, -4.4], [0, y + h, proud - 0.9])
  f.quad([-w, y, -4.4], [-w, y, proud - 0.9], [0, y + h, proud - 0.9], [0, y + h, -4.4])
  f.tri([w, y, -4.4], [-w, y, -4.4], [0, y + h, -4.4])
}
// Wrought leaves of the garden door (image 47), over iron foot panels.
function gate(f: Mason, half: number, low: number, top: number, z: number) {
  f.at(0, 0, z, 0, () => {
    f.use('glass', tone.dark)
    f.quad([-half, low, -0.1], [half, low, -0.1], [half, top, -0.1], [-half, top, -0.1])
    f.use('metal', tone.iron)
    f.box(0, low, 0, 2 * half, 0.42, 0.06)
    for (let i = 0; i < 7; i++) lobe(f, (i - 3) * 0.4, low + 0.21, 0.03, 0.06, 0.06, 0.05, 8, 2)
    const bar = 2.62
    for (const y of [low + 0.42, bar, top - 0.05]) f.box(0, y, 0, 2 * half, 0.05, 0.05)
    for (const x of [-half + 0.03, -0.93, -0.02, 0.02, 0.93, half - 0.03])
      f.box(x, low, 0, 0.045, (Math.abs(x) > 1 ? top : bar) - low, 0.05)
    for (const s of sides) {
      for (let i = 0; i < 4; i++) f.box(s * (0.22 + i * 0.17), 1.5, 0, 0.02, 0.78, 0.02)
      for (const [y, q] of [
        [1.28, 1],
        [2.45, -1],
      ] as const) {
        curl(f, s * 0.28, y, 0.15, 1.4, 0, s * q, 0.014, 18)
        curl(f, s * 0.68, y, 0.15, 1.4, Math.PI, -s * q, 0.014, 18)
      }
      for (let i = 0; i < 6; i++)
        curl(f, s * 1.18, 1.25 + i * 0.36, 0.15, 1.5, i * 2, i % 2 ? s : -s, 0.014, 18)
      for (const [x, y, r] of [
        [0.24, 2.92, 0.2],
        [0.66, 2.95, 0.22],
        [0.45, 3.2, 0.12],
        [1.05, 3.12, 0.16],
      ])
        curl(f, s * x, y, r, 1.6, x * 5, s, 0.014, 20)
    }
  })
}

// Where each piece stands: the middle of its front, and the way that faces.
export const petitRound = [
  { name: 'Petit Palais side', x: 92.1, z: -217.6, turn: 21.3 },
  { name: 'Petit Palais side', x: 92.1, z: -318.4, turn: 158.7 },
  { name: 'Petit Palais drum', x: drum.x, z: -268 + drum.z, turn: 90 - drum.turn },
  { name: 'Petit Palais drum', x: drum.x, z: -268 - drum.z, turn: 90 + drum.turn },
  { name: 'Petit Palais back', x: back.x, z: -268, turn: 90 },
] as const
