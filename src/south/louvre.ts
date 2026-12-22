// Studium Louvre, the pavilion of the Grands Magasins du Louvre by Albert
// Laprade. Dimensions come from the joint fit in louvreSites.ts. Seven sides
// repeat the south-east front of A45551 and A45506, and the entrance is on the east.
import * as T from 'three'
import type { Place } from '../model.ts'
import { box, drum, finish, group, relief, both, sized } from '../kit.ts'
import {
  ball,
  blend,
  blooms,
  clamp,
  dice,
  ease,
  figure,
  frieze,
  fuse,
  hedge,
  limb,
  model,
  painted,
  planting,
  sheet,
  slab,
  turned,
  vase,
  type V3,
} from '../southKit.ts'
import { balls, bedLength, beds, form, site } from './louvreSites.ts'
import { mix, noise } from './plumet.ts'

const white = 0xf4eee0,
  cream = 0xebe3d1,
  gilt = 0xc9a04a,
  iron = 0x2b3338,
  teal = 0xa3b9b6
const { wall, eave, sill, post, capital, edge } = form
const slope = Math.tan(Math.PI / 8)
const middle = (post[0] + post[1]) / 2
const whole = (key: string, make: () => T.BufferGeometry, x = 0, y = 0, z = 0, bearing = 0) =>
  relief('studium-' + key, make, x, y, z, 1, 1, 1, 0xffffff, bearing)

// Block capitals as strokes in a unit cell.
type Line = [number, number][]
const arc = (x: number, y: number, rx: number, ry: number, from: number, to: number, n = 6): Line =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
    return [x + rx * Math.cos(a), y + ry * Math.sin(a)]
  })
const bowl: Line = [[0, 0], [0, 1], [0.5, 1], ...arc(0.55, 0.76, 0.4, 0.24, 90, -90, 5), [0, 0.52]]
const letters: Record<string, Line[]> = {
  A: [
    [
      [0, 0],
      [0.5, 1],
      [1, 0],
    ],
    [
      [0.2, 0.34],
      [0.8, 0.34],
    ],
  ],
  C: [arc(0.55, 0.5, 0.52, 0.5, 48, 312, 9)],
  D: [[[0, 0], [0, 1], [0.35, 1], ...arc(0.4, 0.5, 0.56, 0.5, 90, -90, 7), [0, 0]]],
  E: [
    [
      [0.85, 1],
      [0, 1],
      [0, 0],
      [0.85, 0],
    ],
    [
      [0, 0.52],
      [0.7, 0.52],
    ],
  ],
  G: [[...arc(0.55, 0.5, 0.52, 0.5, 48, 330, 9), [1, 0.45], [0.6, 0.45]]],
  I: [
    [
      [0.5, 0],
      [0.5, 1],
    ],
  ],
  L: [
    [
      [0, 1],
      [0, 0],
      [0.85, 0],
    ],
  ],
  M: [
    [
      [0, 0],
      [0.08, 1],
      [0.5, 0.25],
      [0.92, 1],
      [1, 0],
    ],
  ],
  N: [
    [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ],
  ],
  O: [arc(0.5, 0.5, 0.52, 0.5, 0, 360, 12)],
  R: [
    bowl,
    [
      [0.45, 0.52],
      [0.95, 0],
    ],
  ],
  S: [[...arc(0.5, 0.75, 0.42, 0.25, 30, 270, 7), ...arc(0.5, 0.25, 0.45, 0.25, 90, -150, 7)]],
  T: [
    [
      [0, 1],
      [1, 1],
    ],
    [
      [0.5, 1],
      [0.5, 0],
    ],
  ],
  U: [[[0, 1], [0, 0.35], ...arc(0.5, 0.35, 0.5, 0.35, 180, 360, 6), [1, 1]]],
  V: [
    [
      [0, 1],
      [0.5, 0],
      [1, 1],
    ],
  ],
  '-': [
    [
      [0.2, 0.5],
      [0.8, 0.5],
    ],
  ],
}
// One flat bar between two points in the plane z.
function bar(a: number[], b: number[], w: number, z: number, d: number, paint: number) {
  const x = b[0] - a[0],
    y = b[1] - a[1]
  return painted(
    new T.BoxGeometry(Math.hypot(x, y) + w * 0.8, w, d)
      .rotateZ(Math.atan2(y, x))
      .translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z),
    paint,
  )
}
function words(
  text: string,
  x: number,
  y: number,
  width: number,
  h: number,
  thick: number,
  z: number,
  d: number,
  paint: number,
) {
  const size = (c: string) => (c === ' ' ? 0.6 : c === 'I' || c === '-' ? 0.45 : c === 'M' ? 1.15 : 0.85)
  const air = 0.32
  const total = [...text].reduce((s, c) => s + size(c) + air, -air),
    k = width / total
  const out: T.BufferGeometry[] = []
  let at = x - width / 2
  for (const c of text) {
    for (const line of letters[c] ?? [])
      for (let i = 1; i < line.length; i++) {
        const p = [line[i - 1], line[i]].map(([u, v]) => [at + u * size(c) * k, y + v * h])
        out.push(bar(p[0], p[1], thick, z, d, paint))
      }
    at += (size(c) + air) * k
  }
  return out
}

// Square post with three flutes a side, one gilt band and a plain abacus.
function column() {
  const r = (post[1] - post[0]) / 2,
    outline: [number, number][] = []
  for (let s = 0; s < 4; s++) {
    const a = (s * Math.PI) / 2,
      c = Math.cos(a),
      n = Math.sin(a)
    const put = (u: number, v: number) => outline.push([u * c - v * n, u * n + v * c])
    put(-r, r)
    for (const q of [-1, 0, 1]) {
      const m = q * 0.098
      for (const [o, d] of [
        [-0.038, 0],
        [-0.022, 0.022],
        [0.022, 0.022],
        [0.038, 0],
      ])
        put(m + o, r - d)
    }
  }
  // Walk clockwise in plan so the faces look outward.
  const n = outline.length
  const shaft = sheet(
    n * 2 - 1,
    1,
    (u, v) => {
      const k = Math.round(u * (n * 2 - 1)),
        [x, z] = outline[(n * 2 - ((k + 1) >> 1)) % n]
      return [-x, v * 7.2, z]
    },
    (x, _, z) => (Math.max(Math.abs(x), Math.abs(z)) < r - 0.01 ? 0xe6dfcf : white),
  ).toNonIndexed()
  shaft.computeVertexNormals()
  const roll = dice(39),
    parts = [
      shaft,
      slab(0, 7.18, 0, 0.35, 0.3, 0.35, 0xd9c48c),
      slab(0, 7.46, 0, 0.45, 0.11, 0.45, white),
    ]
  // Hanging gilt leaves under the abacus.
  for (let s = 0; s < 4; s++)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++)
        parts.push(
          painted(
            new T.SphereGeometry(0.05, 5, 4)
              .scale(1, 1.25 - 0.35 * j, 0.55)
              .translate((i - 1.5) * 0.1, 7.4 - j * 0.1 - 0.05 * (i % 2), 0.185)
              .rotateY((s * Math.PI) / 2),
            mix(0xa87c2e, 0xe5c878, roll()),
          ),
        )
  return fuse(...parts)
}

// Lace over gilt glazing bars, three panes across.
const curtainWidth = form.window[1] - form.window[0]
function lace() {
  const w = curtainWidth,
    low = 0.86,
    h = form.head - low
  const cloth = sheet(
    56,
    64,
    (u, v) => [(u - 0.5) * w, low + v * h, 0.012 * Math.sin(u * 82)],
    (x, y) => {
      const spot = noise(x * 34, y * 34)
      return mix(
        0xb9bdbc,
        0xf1efe8,
        clamp(0.45 + 0.35 * Math.sin((x / w + 0.5) * 82 + 1.2) + spot * 0.55 - 0.2),
      )
    },
  )
  const parts = [cloth]
  for (const x of [-0.5, -1 / 6, 1 / 6, 0.5])
    parts.push(slab(x * w * 0.96, low, 0.035, 0.035, h, 0.04, 0xc7ab6c))
  for (let i = 0; i < 6; i++)
    parts.push(slab(0, form.head - 0.03 - i * 0.478, 0.037, w, 0.034, 0.04, 0xc7ab6c))
  parts.push(
    slab(0, form.head - 0.02, 0.06, w + 0.02, 0.07, 0.1, 0xe2d6b8),
    slab(0, form.head + 0.05, 0.075, w + 0.04, 0.025, 0.13, 0x6d6352),
  )
  const g = fuse(...parts)
  g.name = 'glazed-lace'
  return g
}
// Shallow figures in the panel above each window.
function overdoor() {
  const w = curtainWidth,
    h = 0.44,
    depth = frieze(w, h, 4, 551)
  return sheet(
    72,
    30,
    (u, v) => {
      const x = (u - 0.5) * w,
        y = v * h
      return [x, y, 0.028 * depth(x, y) + 0.004 * noise(x * 20, y * 20)]
    },
    cream,
  )
}

// Openwork over a corner case: crossed scrolls, a garland and hanging tassels.
const spiral = (x: number, y: number, r: number, from: number, turns: number, s: number): Line =>
  Array.from({ length: 13 }, (_, i) => {
    const t = i / 12,
      a = from + s * turns * 6.283 * t
    return [x + r * (1 - 0.75 * t) * Math.cos(a), y + r * (1 - 0.75 * t) * Math.sin(a)]
  })
function swag() {
  const w = form.glass * 2 - 0.05,
    h = form.grille[1] - form.grille[0] - 0.05
  const curves: [Line, number][] = []
  for (const s of both) {
    const at = (l: Line): Line => l.map(([x, y]) => [x * s, y])
    curves.push([at(spiral(0.38, 0.33, 0.1, 1.2, 1.1, -1)), 0.017])
    curves.push([
      at([
        [0.42, 0.42],
        [0.28, 0.4],
        [0.14, 0.31],
        [0, 0.2],
        [-0.16, 0.05],
        [-0.33, -0.08],
        [-0.53, -0.16],
      ]),
      0.02,
    ])
    curves.push([
      at([
        [0.53, -0.16],
        [0.36, -0.22],
        [0.24, -0.32],
        [0.17, -0.44],
      ]),
      0.022,
    ])
    curves.push([at(spiral(0.08, -0.37, 0.07, 3.1, 1, -1)), 0.017])
    curves.push([
      at([
        [0.4, 0.2],
        [0.41, 0.06],
        [0.4, -0.03],
      ]),
      0.036,
    ])
  }
  const reach = (line: Line, x: number, y: number) => {
    let d = 9
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1],
        ux = line[i][0] - ax,
        uy = line[i][1] - ay
      const t = clamp(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1))
      d = Math.min(d, Math.hypot(x - ax - t * ux, y - ay - t * uy))
    }
    return d
  }
  const height = (x: number, y: number) => {
    let r = 0
    for (const [line, half] of curves) r = Math.max(r, 1 - reach(line, x, y) / half)
    // The garland is fullest in the middle.
    const sag = 0.17 - 0.2 * (1 - (x / 0.42) ** 2)
    if (Math.abs(x) < 0.42) {
      const half = 0.035 + 0.045 * (1 - (x / 0.42) ** 2)
      r = Math.max(r, 1 - Math.abs(y - sag) / half - 0.25 * noise(x * 30, y * 30))
    }
    r = Math.max(r, 1 - Math.hypot(x, (y + 0.2) * 0.8) / 0.13 - 0.3 * noise(x * 26, y * 26))
    return Math.max(0, r)
  }
  return rimmed(w, h, 62, 54, height, 0x5e6a72)
}
function rimmed(
  w: number,
  h: number,
  nu: number,
  nv: number,
  height: (x: number, y: number) => number,
  ground: number,
) {
  const rise = (x: number, y: number) => Math.sqrt(clamp(height(x, y)))
  const field = sheet(
    nu,
    nv,
    (u, v) => {
      const x = (u - 0.5) * w,
        y = (v - 0.5) * h
      return [x, y, 0.035 * rise(x, y)]
    },
    (x, y) => {
      const r = rise(x, y)
      return r > 0.12 ? mix(0x94713a, 0xe9d28f, clamp(r * 0.9 + 0.2 * noise(x * 40, y * 40))) : ground
    },
  )
  const parts = [field]
  for (const s of both)
    parts.push(
      slab((s * w) / 2, -h / 2, 0.01, 0.022, h, 0.05, 0xd8bd74),
      slab(0, (s * h) / 2 - 0.011, 0.01, w, 0.022, 0.05, 0xd8bd74),
    )
  return fuse(...parts)
}
// Narrow side of the same grille, a stem with paired leaves.
const flank = Math.hypot(8.94 - 8.7085, 0.848 - form.glass)
function stem() {
  const w = flank - 0.03,
    h = form.grille[1] - form.grille[0] - 0.05
  return rimmed(
    w,
    h,
    24,
    60,
    (x, y) => {
      const t = (((y + 0.5) * 4) % 1) - 0.5,
        a = Math.abs(x)
      const leaf = 1 - Math.hypot((a - 0.075) / 0.055, (t - 0.1 + a * 1.4) / 0.3)
      const bud = 1 - Math.hypot(a / 0.04, (t + 0.3) / 0.16)
      return Math.max(
        leaf,
        bud,
        1 - a / 0.013,
        1 - Math.abs(a - 0.125 - 0.02 * Math.sin(t * 6.28)) / 0.014,
      )
    },
    0x4a4a3c,
  )
}

// Gathered cloth at the back of a case.
const drape = () =>
  sheet(
    72,
    1,
    (u, v) => [
      (u - 0.5) * 2,
      form.plinth + v * 2.82,
      0.035 * Math.sin(u * 95) + 0.02 * Math.sin(u * 37),
    ],
    (x) => mix(0x3b4450, 0x8791a0, clamp(0.5 + 0.5 * Math.sin((x / 2 + 0.5) * 95 + 0.9))),
  )
// Three shop dummies: a striped coat, a blue dress and a seated girl in rose.
const skin = 0xe3c3a6
const dummies = [
  () =>
    model(
      blend(
        0.05,
        figure(1.68, 0, [0.25, 0.35]),
        limb([0, 0.46, 0.01], [0, 1.2, 0], 0.17, 0.12),
        ball([0, 1.62, -0.01], 0.115, [1, 0.95, 1.05]),
      ),
      [-0.5, 0, -0.35],
      [0.5, 1.8, 0.35],
      62,
      (_, y, z) =>
        y > 1.6
          ? 0xe9dfc8
          : y > 1.4
            ? z > 0
              ? skin
              : 0xe9dfc8
            : y > 0.5
              ? Math.floor((y - 0.5) / 0.13) % 2
                ? 0x8a4b43
                : 0xe4d8c4
              : y > 0.4
                ? 0xeee6d6
                : skin,
    ),
  () =>
    model(
      blend(0.05, figure(1.64, 0.03, [1.1, 0.4]), limb([0, 0.44, 0], [0, 1.0, 0], 0.18, 0.13)),
      [-0.6, 0, -0.35],
      [0.6, 1.8, 0.4],
      40,
      (x, y, z) =>
        y > 1.6 || (y > 1.45 && z < 0)
          ? 0x3b2b22
          : y > 1.34 || Math.abs(x) > 0.23 || y < 0.4
            ? skin
            : mix(0x3767a3, 0x8fb0d4, clamp(noise(x * 9, y * 5))),
    ),
  () =>
    model(
      blend(
        0.05,
        limb([-0.08, 0.5, 0], [-0.09, 0.52, 0.42], 0.1, 0.075),
        limb([0.08, 0.5, 0], [0.07, 0.53, 0.42], 0.1, 0.075),
        limb([-0.09, 0.52, 0.42], [-0.14, 0.04, 0.5], 0.06, 0.04),
        limb([0.07, 0.53, 0.42], [-0.02, 0.04, 0.46], 0.06, 0.04),
        limb([0, 0.52, -0.02], [0, 1.0, 0], 0.15, 0.14),
        limb([0, 1.05, 0], [0, 1.14, 0], 0.055),
        ball([0, 1.24, 0.02], 0.1, [0.88, 1.1, 1]),
        limb([-0.17, 0.98, 0], [-0.22, 0.72, 0.1], 0.045, 0.04),
        limb([-0.22, 0.72, 0.1], [-0.02, 0.62, 0.32], 0.04, 0.03),
        limb([0.17, 0.98, 0], [0.2, 0.72, 0.1], 0.045, 0.04),
        limb([0.2, 0.72, 0.1], [0.02, 0.62, 0.33], 0.04, 0.03),
      ),
      [-0.35, 0, -0.25],
      [0.35, 1.4, 0.6],
      40,
      (x, y, z) =>
        y > 1.28 || (y > 1.14 && z < 0)
          ? 0xb0813f
          : y > 1.0 || y < 0.42 || Math.abs(x) > 0.18 || (z > 0.27 && y > 0.6)
            ? skin
            : mix(0xb05f74, 0xd99aa6, clamp(noise(x * 9, y * 7))),
    ),
]

// White vase with a dome of gilt fruit and flowers, its foot at the origin.
function urn() {
  const roll = dice(1925),
    parts: T.BufferGeometry[] = [
      vase(
        [
          [0.2, 0],
          [0.19, 0.06],
          [0.1, 0.13],
          [0.085, 0.2],
          [0.15, 0.26],
        ],
        20,
        white,
      ),
      turned(
        [
          [0.13, 0.25],
          [0.27, 0.36],
          [0.35, 0.54],
          [0.385, 0.76],
          [0.4, 0.98],
          [0.3, 1.02],
        ],
        12,
        0xf1ece0,
      ),
      vase(
        [
          [0.41, 0.9],
          [0.44, 1.15],
          [0.42, 1.4],
          [0.29, 1.62],
          [0, 1.7],
        ],
        14,
        0xa5823f,
      ),
    ]
  const tone = () => mix(0xb8954c, 0xf3e2b0, roll())
  const out = new T.Vector3(),
    q = new T.Quaternion(),
    up = new T.Vector3(0, 0, 1)
  for (let i = 0; i < 92; i++) {
    // Golden-angle spacing over the dome, with looser fruit along the rim.
    const v = (i + 0.5) / 92,
      a = i * 2.39996,
      y = v * 0.8,
      r = 0.45 * Math.sqrt(1 - (y / 0.84) ** 2.6)
    out.set(Math.sin(a), 0.2 + 1.2 * v * v, Math.cos(a)).normalize()
    q.setFromUnitVectors(up, out)
    const at: V3 = [Math.sin(a) * r, 0.95 + y - 0.05 * roll() * (v < 0.12 ? 2 : 0), Math.cos(a) * r]
    const s = 0.038 + 0.055 * roll() ** 1.5
    const place = (g: T.BufferGeometry, c: number) =>
      parts.push(painted(g.applyQuaternion(q).translate(...at), c))
    if (i % 3) place(new T.SphereGeometry(s, 7, 5).scale(1, 1, 0.9), tone())
    else {
      // A rosette: two nested rings and a button.
      const c = tone()
      place(new T.TorusGeometry(s * 1.25, s * 0.34, 4, 9).scale(1, 1, 1.4), c)
      place(
        new T.TorusGeometry(s * 0.72, s * 0.3, 4, 8).translate(0, 0, s * 0.35),
        mix(c, 0xf5e4b0, 0.3),
      )
      place(new T.SphereGeometry(s * 0.35, 5, 4).translate(0, 0, s * 0.55), c)
    }
  }
  return fuse(...parts)
}

// Hanging sign with its curved lower edge, centred, top at the origin.
function sign() {
  const half = 1.285
  const foot = (x: number) => -0.32 - 0.17 * ease(0.95, 0.1, Math.abs(x))
  const face = (back: boolean) =>
    sheet(
      64,
      14,
      (u, v) => {
        const x = (u - 0.5) * 2 * half,
          y = foot(x) * (1 - v)
        return [x, y, back ? -0.03 : 0]
      },
      (x, y) => {
        const rim = Math.min(half - Math.abs(x), -y, y - foot(x))
        if (rim < 0.02) return 0xd9bf7c
        // Gilt foliage on brown fills the space around LOUVRE.
        const leaf = noise(x * 17, y * 21)
        return y < -0.2 && leaf > 0.5 ? mix(0x8a6a35, 0xb8944f, leaf) : 0x463a2c
      },
      back,
    )
  const ink = 0xf0e8d2
  return fuse(
    face(false),
    face(true),
    ...words('GRANDS MAGASINS', -0.17, -0.17, 2.02, 0.115, 0.022, 0.008, 0.012, ink),
    ...words('DU', 1.08, -0.155, 0.17, 0.09, 0.02, 0.008, 0.012, ink),
    ...words('LOUVRE', 0, -0.42, 1.0, 0.2, 0.036, 0.012, 0.016, ink),
  )
}
const nameplate = () =>
  fuse(
    ...words('STUDIUM-LOUVRE', 0, 0.06, 3.22, 0.62, 0.042, 0, 0.05, 0xe6cd8d),
    slab(0, 0, 0, 3.4, 0.035, 0.06, 0xe6cd8d),
    slab(0, 0.7, 0, 3.4, 0.035, 0.06, 0xe6cd8d),
  )

// One side of the canopy. Tiles lie on battens, open enough to pass light.
const height = (d: number) => edge + (eave - d) * 0.253
function canopy() {
  const inner = form.drum - 0.05
  const at = (u: number, v: number, lift: number): V3 => {
    const d = inner + (eave - inner) * v
    return [(u - 0.5) * 2 * d * slope, height(d) + lift, d]
  }
  const parts = [
    sheet(
      50,
      36,
      (u, v) => at(u, v, -0.05),
      (x, _, z) => {
        const a = (((x * 4.2) % 1) + 1) % 1,
          b = (z * 5) % 1
        return a < 0.4 || b < 0.42 ? 0x6b5946 : 0x3a3f40
      },
    ),
    sheet(
      40,
      30,
      (u, v) => at(u, v, 0.0),
      (x, _, z) => mix(0xc9c3b4, 0xf0ebde, clamp(((z * 4.4) % 1) * 0.8 + 0.35 * noise(x * 5, z * 5))),
      true,
    ),
  ]
  const half = eave * slope,
    tilt = Math.atan(0.253)
  // Exposed batten ends along the eave.
  const n = 46
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * 2 * half
    parts.push(
      painted(
        new T.BoxGeometry(0.045, 0.035, 0.42).rotateX(tilt).translate(x, edge + 0.045, eave - 0.14),
        i % 2 ? 0x8d7a55 : 0xa8956c,
      ),
    )
  }
  for (const d of [eave - 0.01, eave - 0.2])
    parts.push(slab(0, height(d) + 0.055, d, 2 * d * slope, 0.03, 0.04, 0xf2ecdc))
  parts.push(slab(0, edge - 0.19, eave - 0.03, 2 * half, 0.17, 0.05, 0xc6d4cc))
  // Rafters square to the side, then the hip on its left edge.
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.6,
      from = Math.max(5.7, Math.abs(x) / slope + 0.05),
      to = eave - 0.06
    if (to - from < 0.2) continue
    const m = (from + to) / 2
    parts.push(
      painted(
        new T.BoxGeometry(0.06, 0.15, (to - from) * 1.031)
          .rotateX(tilt)
          .translate(x, height(m) - 0.13, m),
        teal,
      ),
    )
  }
  const long = Math.hypot(1, slope),
    m = (inner + eave) / 2
  parts.push(
    painted(
      new T.BoxGeometry(0.1, 0.2, (eave - inner) * long)
        .rotateX(Math.atan(0.253 / long))
        .rotateY(-Math.PI / 8)
        .translate(-m * slope, height(m) - 0.13, m),
      teal,
    ),
  )
  // Plate over the capitals and the inner ring beam.
  parts.push(slab(0, capital, wall - 0.2, 2 * wall * slope, 0.16, 0.2, teal))
  parts.push(slab(0, 8.15, 5.7, 2 * 5.7 * slope, 0.2, 0.14, teal))
  for (const s of both)
    parts.push(
      bar3([s * middle, capital - 0.05, wall - 0.25], [s * 0.9, 8.2, 5.7], 0.07, teal),
      bar3([s * middle, capital - 0.05, wall - 0.25], [s * 2.36, 8.2, 5.7], 0.09, teal),
    )
  return fuse(...parts)
}
function bar3(a: V3, b: V3, w: number, paint: number) {
  const from = new T.Vector3(...a),
    to = new T.Vector3(...b)
  const g = new T.BoxGeometry(w, from.distanceTo(to), w)
  g.applyQuaternion(
    new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(from).normalize()),
  )
  return painted(g.translate(...from.add(to).multiplyScalar(0.5).toArray()), paint)
}

// One side of the lantern with three grilles and wreaths under its eave.
function lantern() {
  const { half, pitch, low, top } = form.light,
    d = form.drum,
    out = form.hat
  const parts = [
    slab(0, 9.1, d - 0.1, 2 * d * slope, low - 9.1, 0.2, white),
    slab(0, top, d - 0.1, 2 * d * slope, 0.1, 0.2, white),
  ]
  for (const x of [-1.5, -0.5, 0.5, 1.5]) {
    const edge = Math.abs(x) > 1,
      from = edge ? pitch + half : pitch / 2 - (pitch / 2 - half),
      to = edge ? d * slope : pitch - half
    parts.push(slab(Math.sign(x) * ((from + to) / 2), low, d - 0.1, to - from, top - low, 0.2, white))
  }
  for (const i of [-1, 0, 1])
    parts.push(
      sheet(
        22,
        28,
        (u, v) => [i * pitch + (u - 0.5) * 2 * half, low + v * (top - low), d - 0.07],
        (x, y) => {
          const u = (x - i * pitch) / 0.125,
            v = (y - low) / 0.139 - 2.5
          const rim = Math.max(Math.abs(u) / 2, Math.abs(v) / 2.5) > 0.9
          // Interlaced rings around coloured discs.
          const cell = Math.hypot(u - Math.round(u), v - Math.round(v))
          const star = Math.abs(Math.hypot(u, v) - 1.25) < 0.17
          return rim || star || (cell > 0.36 && cell < 0.56)
            ? 0xb99a5c
            : cell < 0.3
              ? (Math.round(u) + Math.round(v)) % 2
                ? 0x53688c
                : 0x3a4a68
              : 0x2f2b2a
        },
      ),
    )
  // Soffit wreaths, eight to a side.
  const soffit = form.cap - 0.08
  parts.push(
    sheet(
      96,
      12,
      (u, v) => {
        const r = d + (out - d) * v
        return [(u - 0.5) * 2 * r * slope, soffit, r]
      },
      (x, _, z) => {
        const u = (((x / 0.37 + 0.5) % 1) + 1) % 1
        const r = Math.hypot((u - 0.5) * 0.37, (z - d - 0.33) * 0.62)
        return Math.abs(r - 0.125) < 0.034 ? 0x6f6b52 : 0xe9e2d0
      },
    ),
    slab(0, soffit, out - 0.02, 2 * out * slope, 0.1, 0.04, white),
    sheet(
      2,
      9,
      (u, v) => {
        const r = out + (0.72 - out) * v
        return [(u - 0.5) * 2 * r * slope, form.cap + 1.12 * Math.sin(v * 1.5), r]
      },
      0xe6e0d2,
    ),
    sheet(
      2,
      1,
      (u, v) => [(u - 0.5) * 1.44 * slope * (1 - v), form.cap + 1.118, 0.72 * (1 - v)],
      0xe6e0d2,
    ),
  )
  return fuse(...parts)
}

// Slatted folding chair facing +z.
function chair() {
  const wood = 0xc4955a,
    parts: T.BufferGeometry[] = []
  for (let i = 0; i < 5; i++) parts.push(slab(0, 0.43, -0.17 + i * 0.085, 0.4, 0.018, 0.06, wood))
  for (const y of [0.68, 0.79]) parts.push(slab(0, y, -0.25, 0.42, 0.06, 0.016, wood))
  for (const s of both)
    parts.push(
      bar3([s * 0.19, 0, 0.24], [s * 0.19, 0.87, -0.26], 0.018, 0x5d6258),
      bar3([s * 0.17, 0, -0.24], [s * 0.17, 0.43, 0.18], 0.018, 0x5d6258),
    )
  return fuse(...parts)
}
const table = () =>
  fuse(
    turned(
      [
        [0.42, -0.28],
        [0.4, -0.02],
        [0.38, 0],
        [0, 0.004],
      ],
      14,
      0xf3efe6,
    ).translate(0, 0.74, 0),
    painted(new T.CylinderGeometry(0.03, 0.2, 0.5, 8).translate(0, 0.25, 0), iron),
    painted(new T.CylinderGeometry(0.015, 0.04, 0.27, 7).translate(0.12, 0.88, 0.05), 0x5c6b52),
  )

const red = [0x9c3340, 0xb5414b, 0x7e2c37, 0xc9525c],
  geranium = [0xd9455a, 0xd98a9c, 0xe6b9c0, 0xb8374a],
  pink = [0xd78fa0, 0xe8c4c8, 0xc96a80],
  pale = [0xf1ece2, 0xe9dfe2, 0xe2c9d3]

function frame(half: number, mid: number, top: number) {
  // Five receding steps around an opening, outermost flush with the wall.
  const step = 0.074,
    n = 5,
    low = 0.1
  for (let i = 0; i < n; i++) {
    const inner = half + (n - 1 - i) * step,
      head = top + (n - 1 - i) * step * 1.27,
      z = wall - 0.05 - (i * (form.recess - 0.05)) / n
    for (const s of both)
      box(
        mid + s * (inner + step / 2),
        low,
        z - 0.2,
        step,
        head + step * 1.27 - low,
        0.4,
        i % 2 ? cream : white,
      )
    box(mid, head, z - 0.2, 2 * inner, step * 1.27, 0.4, i % 2 ? cream : white)
  }
}
function ledge() {
  // Between the posts, with a small moulding below.
  box(0, sill[0], wall - 0.45, 2 * post[0], sill[1] - sill[0], 0.9, white)
  box(0, sill[0] - 0.06, wall - 0.5, 2 * post[0], 0.07, 0.94, cream)
  for (const s of both) whole('post', column, s * middle, 0, wall - (post[1] - post[0]) / 2 + 0.02)
}
// A filled trough: clipped length along x with flowers through the leaves.
function border(x: number, y: number, z: number, w: number, h: number, d: number, bloom: number[]) {
  const n = Math.max(1, Math.round(w / 0.85))
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) / n - 0.5) * w
    planting(
      'box',
      x + t,
      y,
      z,
      w / n + 0.06,
      h * (0.86 + 0.28 * ((i * 0.618) % 1)),
      d,
      bloom,
      (i % 2) * 180,
    )
  }
  blooms(x, y + h * 0.55, z, w, h * 0.85, d, bloom)
}
function terrace(k: number) {
  whole('sign', sign, 0, 7.15, wall - 0.12)
  const y = sill[1]
  border(0, y - 0.02, wall - 0.16, 4.2, 0.3, 0.4, red)
  border(0, y, wall - 0.36, 4.2, 0.5, 0.34, geranium)
  for (let i = 0; i < 5; i++)
    planting('cone', -1.88 + i * 0.94, y, wall - 0.34, 0.48, 0.8 + 0.12 * ((i * k) % 3), 0.42)
  // Iron rail with crossed bars.
  finish('paint', () => {
    box(0, 5.68, wall - 0.62, 4.3, 0.035, 0.035, 0x5c6f86)
    for (let i = 0; i < 4; i++)
      for (const s of both)
        box(-1.61 + i * 1.07, 5.4, wall - 0.62, 1.16, 0.022, 0.022, 0x5c6f86, 0, 0, s * 0.42)
  })
  for (const x of [-1.25, 0.15, 1.4]) {
    whole('table', table, x, y, 7.0)
    whole('chair', chair, x + 0.6, y, 6.95, 90)
    whole('chair', chair, x - 0.62, y, 7.05, -90)
  }
  // Glazed dining room behind the tables.
  const d = 5.6,
    w = 2 * d * slope
  box(0, y, d - 0.2, w, 3.2, 0.1, 0x25282a)
  finish('paint', () => {
    for (const x of [-0.5, -0.27, 0, 0.27, 0.5]) box(x * w * 0.98, y, d - 0.1, 0.1, 3.1, 0.1, 0x4d5a5e)
    box(0, 7.45, d - 0.1, w, 0.09, 0.1, 0x4d5a5e)
  })
}
function front(k: number) {
  const { trough } = form
  for (const s of both) {
    const mid = (s * (form.window[0] + form.window[1])) / 2,
      half = curtainWidth / 2
    frame(half, mid, 4.0)
    whole('lace', lace, mid, 0, wall - form.recess)
    whole('overdoor', overdoor, mid, form.head + 0.03, wall - form.recess)
    // Solid wall under the trough.
    box(mid, 0, wall - 0.3, curtainWidth + 0.7, trough.low + 0.05, 0.44, white)
    const x = (s * (trough.from + trough.to)) / 2,
      w = trough.to - trough.from
    box(x, trough.low, wall - 0.04, w, trough.top - trough.low, 0.37, white)
    border(x, trough.top - 0.04, wall, w - 0.08, 0.27, 0.34, pink)
    box(s * 0.95, 4.62, wall - 0.04, 0.17, 0.09, 0.02, 0x3a3a36)
  }
  for (const x of [-0.045, 0.045]) box(x, 0.1, wall - 0.19, 0.05, 4.75, 0.4, white)
  box(0, 0.1, wall - 0.24, 0.3, 4.75, 0.4, cream)
  box(0, 4.45, wall - 0.26, 2 * post[0], 0.42, 0.4, white)
  // Backing block behind the curtains and between the corner cases.
  box(0, 0, 7.55, 2 * post[1] - 0.05, sill[0], 0.92, 0xd8d0bf)
  // A45551 has only a strip of grass behind the chairs on the east side.
  if (k !== 2) hedge(0, 0, wall + 0.62, 4.0, 0.5, 0.46)
  for (const s of both) planting('cone', s * 2.42, 0, wall + 0.72, 0.54, 1.22, 0.54)
}
function entrance() {
  const half = 1.7,
    back = 7.47
  frame(half, 0, 4.06)
  box(0, 4.45, wall - 0.26, 2 * post[0], 0.42, 0.4, white)
  whole('name', nameplate, 0, 3.32, wall - 0.1)
  const deep = wall - 0.3 - back
  box(0, 4.05, back + deep / 2, 2 * half, 0.1, deep, cream)
  box(0, 0, back + deep / 2, 2 * half, 0.06, deep, 0xb9ae99)
  for (const s of both) {
    // Side walls with a tall niche, its head cut to three facets.
    whole('niche', niche, s * half, 0, back + deep / 2, s * 90)
    box(s * (half + 0.42), 0, back + deep / 2, 0.8, sill[0], deep, 0xd8d0bf)
    // Iron and glass doors either side of a gilt panel.
    const mid = s * 0.93
    box(mid, 0.06, back - 0.03, 1.5, 3.3, 0.06, 0x23292e)
    finish('paint', () => {
      for (const q of [-0.72, 0, 0.72]) box(mid + q, 0.06, back + 0.03, 0.07, 3.3, 0.05, 0x2c3e55)
      for (const y of [0.06, 0.75, 1.35, 1.95, 2.55, 3.28])
        box(mid, y, back + 0.03, 1.5, 0.05, 0.05, 0x2c3e55)
    })
    whole('entree', entree, mid, 2.86, back + 0.07)
    box(mid + 0.35, 0.95, back + 0.09, 0.03, 1.0, 0.03, 0xe8e2d0, 0, 0, 0.5)
  }
  whole('jamb', jamb, 0, 0.06, back + 0.05)
}
const entree = () =>
  fuse(
    slab(0, -0.03, -0.01, 0.56, 0.17, 0.02, 0x2c2a26),
    ...words('ENTREE', 0, 0, 0.48, 0.11, 0.018, 0.004, 0.012, 0xd9b970),
  )
const jamb = () =>
  sheet(
    12,
    90,
    (u, v) => [(u - 0.5) * 0.34, v * 3.3, 0.03 * noise(u * 5, v * 42) + 0.02],
    (x, y) => mix(0x8d6d36, 0xe0c88e, clamp(noise(x * 24, y * 13) * 1.2)),
  )
function niche() {
  // Seen from inside the porch, facing +z after the bearing is applied.
  const w = 0.62,
    h = 2.6,
    wide = 1.02
  const parts = [
    slab(0, h, 0, wide, 4.1 - h, 0.02, cream),
    slab(0, 0, -0.32, w, h, 0.02, 0x9a8f7a),
    slab(0, 0, -0.16, w, 0.35, 0.3, 0xc7bfae),
  ]
  for (const s of both) {
    parts.push(slab(s * (w / 2 + (wide - w) / 4), 0, 0, (wide - w) / 2, h, 0.02, cream))
    parts.push(slab(s * (w / 2), 0, -0.16, 0.02, h - 0.3, 0.32, 0xcfc6b3))
    const cut = new T.Shape([
      new T.Vector2(s * w * 0.5, h - 0.32),
      new T.Vector2(s * w * 0.5, h),
      new T.Vector2(s * w * 0.22, h),
    ])
    const g = new T.ShapeGeometry(cut).translate(0, 0, 0.01)
    parts.push(painted(g, cream))
  }
  return fuse(...parts)
}

// A corner case on the bisector of two sides, facing +z.
const caseSide = 8.7085,
  caseHalf = 0.848
function prism(y: number, h: number, out: number, paint: number, back = 7.9) {
  const s = new T.Shape([
    new T.Vector2(-caseHalf - out, -back),
    new T.Vector2(caseHalf + out, -back),
    new T.Vector2(caseHalf + out, -caseSide - out * 0.4),
    new T.Vector2(form.glass + out * 0.4, -form.bay - out),
    new T.Vector2(-form.glass - out * 0.4, -form.bay - out),
    new T.Vector2(-caseHalf - out, -caseSide - out * 0.4),
  ])
  return painted(
    new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0),
    paint,
  )
}
function vitrine() {
  const [low, top] = form.grille
  const parts = [
    prism(0, form.plinth, 0.04, white),
    prism(top, sill[0] - top, 0.02, white),
    prism(sill[0] - 0.02, sill[1] - sill[0] + 0.02, 0.13, white),
    prism(low - 0.03, 0.05, -0.02, 0xd9d3c4),
  ]
  // Dark frame lined with gilt.
  const corners: [number, number][] = [
    [-caseHalf, caseSide],
    [-form.glass, form.bay],
    [form.glass, form.bay],
    [caseHalf, caseSide],
  ]
  for (const [x, z] of corners) {
    parts.push(slab(x, form.plinth, z, 0.05, top - form.plinth, 0.05, iron))
    parts.push(slab(x * 0.965, form.plinth, z + 0.008, 0.016, top - form.plinth, 0.05, 0xb79a5e))
  }
  for (let i = 1; i < 4; i++)
    for (const y of [form.plinth, low - 0.02, top - 0.03]) {
      const [a, b] = [corners[i - 1], corners[i]]
      parts.push(bar3([a[0], y + 0.02, a[1]], [b[0], y + 0.02, b[1]], 0.05, iron))
    }
  return fuse(...parts)
}
function corner(k: number) {
  whole('case', vitrine)
  const mid = (form.grille[0] + form.grille[1]) / 2
  whole('swag', swag, 0, mid, form.bay - 0.01)
  const tilt = (Math.atan2(caseSide - form.bay, caseHalf - form.glass) * 180) / Math.PI
  for (const s of both)
    whole(
      'stem',
      stem,
      (s * (caseHalf + form.glass)) / 2,
      mid,
      (caseSide + form.bay) / 2 - 0.01,
      s * tilt,
    )
  whole('drape', drape, 0, 0, 7.98)
  whole(
    'dummy' + (k % 3),
    dummies[k % 3],
    k % 3 ? 0.12 : -0.1,
    form.plinth,
    k % 3 === 2 ? 8.32 : 8.45,
    25 - (k % 4) * 15,
  )
  if (k % 3 === 2) box(0.12, form.plinth, 8.24, 0.34, 0.42, 0.3, 0x6f6a78)
  const y = sill[1]
  whole('urn', urn, 0, y + 0.06, 8.72, k * 77)
  blooms(0, y - 0.04, 8.95, 1.7, 0.2, 0.3, [...pale, ...pink])
  for (const s of both) {
    blooms(s * 0.72, y - 0.05, 8.72, 0.5, 0.2, 0.36, [...pale, ...pink])
    planting('cone', s * 0.72, y, 8.5, 0.46, 0.86, 0.46)
  }
}

// Closed lawn outline in metres east and south of the centre.
const lawns: [number, number][][] = [
  [
    [14.9, 4],
    [12.6, 2.9],
    [11.5, 0.6],
    [11.3, -2.9],
    [14.5, -6.1],
    [17.7, -9],
    [19.4, -8.3],
    [19.9, -5],
    [19.2, -1],
    [17.6, 2.2],
  ],
  [
    [9.8, 8.4],
    [12.2, 7.2],
    [14.4, 7.9],
    [15.1, 9.6],
    [14.6, 12],
    [12.6, 13.2],
    [10.4, 11.9],
  ],
]
function within(line: [number, number][], x: number, z: number) {
  let odd = false
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [ax, az] = line[i],
      [bx, bz] = line[j]
    if (az > z !== bz > z && x < ax + ((bx - ax) * (z - az)) / (bz - az)) odd = !odd
  }
  return odd
}
const greens = [0x7a874c, 0x8b9558, 0x66753e, 0x9da366]
function turf(line: [number, number][]) {
  const curve = new T.CatmullRomCurve3(
    line.map(([x, z]) => new T.Vector3(x, 0, z)),
    true,
    'catmullrom',
    0.6,
  )
  const cx = line.reduce((s, p) => s + p[0], 0) / line.length,
    cz = line.reduce((s, p) => s + p[1], 0) / line.length
  return sheet(
    56,
    14,
    (u, v) => {
      const p = curve.getPoint(u % 1)
      const r = v ** 0.8
      return [cx + (p.x - cx) * r, 0.075 * Math.min(1, (1 - v) * 9), cz + (p.z - cz) * r]
    },
    (x, _, z) =>
      mix(0x76804a, 0xa7a96a, clamp(0.55 * noise(x * 1.1, z * 1.1) + 0.55 * noise(x * 7, z * 7))),
  )
}
function blades() {
  const roll = dice(77),
    p: number[] = [],
    c: number[] = [],
    index: number[] = [],
    tone = new T.Color()
  for (let i = 0; i < 90; i++) {
    const x = (roll() - 0.5) * 0.66,
      z = (roll() - 0.5) * 0.66,
      a = roll() * 6.28,
      h = 0.03 + 0.045 * roll(),
      w = 0.009
    tone.setHex(greens[Math.floor(roll() * 4)])
    const k = p.length / 3
    p.push(x - w * Math.cos(a), 0, z - w * Math.sin(a), x + w * Math.cos(a), 0, z + w * Math.sin(a))
    p.push(x + (roll() - 0.5) * 0.05, h, z + (roll() - 0.5) * 0.05)
    for (const l of [0.75, 0.75, 1.15])
      c.push(...[tone.r, tone.g, tone.b].map((q) => Math.min(255, q * l * 255)), 255)
    index.push(k, k + 1, k + 2, k, k + 2, k + 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute(
    'normal',
    new T.Float32BufferAttribute(
      p.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  )
  g.setAttribute('color', new T.BufferAttribute(Uint8Array.from(c), 4, true))
  g.setIndex(index)
  return painted(g)
}
function garden() {
  lawns.forEach((line, i) => {
    whole('lawn' + i, () => turf(line))
    let k = 0
    for (let x = 9; x < 21; x += 0.6)
      for (let z = -12; z < 14; z += 0.6)
        if (within(line, x, z)) whole('blades', blades, x, 0.06, z, (k++ % 4) * 90)
  })
  for (const [x, z] of balls) planting('ball', x, 0, z, 0.6, 0.66, 0.6)
  // Two beds flank the entrance walk, white and then dark red.
  for (const [x, z] of beds)
    group(x, 0, z, -45, () => {
      blooms(-0.28 * bedLength, 0, 0, 0.44 * bedLength, 0.5, 1.1, pale)
      blooms(0.22 * bedLength, 0, 0, 0.56 * bedLength, 0.46, 1.1, red)
    })
  // Chairs along the front wall, on both sides of the south bed, on the walk
  // side of the north one, and loose on the path.
  const roll = dice(506)
  const seat = (x: number, z: number, bearing: number) =>
    whole(
      'chair',
      chair,
      x + (roll() - 0.5) * 0.12,
      0,
      z + (roll() - 0.5) * 0.08,
      bearing + (roll() - 0.5) * 14,
    )
  for (let i = 0; i < 9; i++) seat(9.35, 2.2 - i * 0.53, -90)
  const row = ([x, z]: number[], side: number, bearing: number) => {
    for (let i = 0; i < 14; i++) {
      const u = (i - 6.5) * 0.58
      seat(x + (u + side) * Math.SQRT1_2, z + (side - u) * Math.SQRT1_2, bearing)
    }
  }
  row(beds[0], 1.1, -45)
  row(beds[0], -1.1, -45)
  row(beds[1], 1.1, 135)
  for (const [x, z, b] of [
    [18.4, 3.0, -60],
    [18.85, 2.1, 100],
    [18.1, 2.6, -120],
    [12.2, 6.3, 200],
    [11.6, 6.0, 170],
    [18.5, -3.0, 95],
  ])
    seat(x, z, b)
  fountain()
}
// The cast-iron drinking fountain at the foot of A46181X.
function fountain() {
  group(9.84, 0, 10.5, -8, () => {
    box(0, 0, 0, 0.62, 0.12, 0.85, 0xd9d2c2)
    box(0, 0.12, -0.12, 0.6, 0.86, 0.3, 0xece5d5)
    whole('pump', () =>
      fuse(
        painted(
          new T.CylinderGeometry(0.16, 0.2, 0.62, 14, 1, false, -Math.PI / 2, Math.PI).translate(
            0,
            0.43,
            0.03,
          ),
          0x4c4a44,
        ),
        painted(new T.SphereGeometry(0.17, 14, 7).scale(1, 0.8, 1).translate(0, 0.74, 0.03), 0x57544d),
        painted(new T.SphereGeometry(0.075, 9, 6).translate(0, 0.6, 0.2), 0x6d685c),
        painted(new T.SphereGeometry(0.03, 7, 5).translate(0, 0.92, 0.05), gilt),
      ),
    )
  })
}

export function louvre(p: Place): boolean {
  if (p.ref !== '39') return false
  group(0, 0, 0, site.turn, () =>
    sized(site.scale, () => {
      // Core up to the terrace, then its paved floor.
      drum(0, 0, 0, 7.36 / Math.cos(Math.PI / 8), 4.7, 0xd8d0bf, 8)
      drum(0, sill[0] - 0.13, 0, (wall - 0.4) / Math.cos(Math.PI / 8), 0.38, 0xcdc4b1, 8)
      for (let k = 0; k < 8; k++) {
        const face = k * 45
        // Bearing 180 turns +z to the north, so each side faces its compass point.
        group(0, 0, 0, face + 180, () => {
          ledge()
          terrace(k + 1)
          whole('canopy', canopy)
          whole('lantern', lantern)
          if (face === 45) entrance()
          else front(k)
        })
        group(0, 0, 0, face + 180 - 22.5, () => corner(k + 1))
      }
      garden()
    }),
  )
  return true
}
