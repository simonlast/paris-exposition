import { smooth } from './geometry/normals.ts'
import * as T from 'three'
import { deck } from './model.ts'
import { closeCity, reflectedCity } from './kit.ts'

// Count from the centre cartouche in A73764X. On the west face the seven
// lamps occupy alternate supports, beginning one and a half bays out.
// Use the same rhythm on the east face pending a similarly clear plate.
export const ironPitch = 107 / 31
export const lampCentres = Array.from({ length: 7 }, (_, i) => (i * 2 + 1.5) * ironPitch)

// AFGC: 107 m, 1:17 rise and fifteen cast steel ribs. Retain the original
// spring line. Rib sections and internal bracing depths remain estimates.
export const archSoffit = (z: number) => -1.63 - (107 / 17) * (z / 53.5) ** 2
const road = (z: number) => deck(0, z)
const edge = 19.78
const iron = 0x58676a,
  lip = 0x75827e,
  shadow = 0x313d40,
  bronze = 0x967749
type Pair = [number, number]
type Point = [number, number, number]
type Ring = [number, number, number?]

// One indexed mesh per side. Sharp folds have independent faces. Turned
// work and cast reliefs share normals around each ring.
function casting(maxVertices: number, maxTriangles: number) {
  const pos = new Float32Array(maxVertices * 3),
    colour = new Float32Array(maxVertices * 3)
  const index =
    maxVertices > 65535 ? new Uint32Array(maxTriangles * 3) : new Uint16Array(maxTriangles * 3)
  const palette = new Map<number, T.Color>()
  let used = 0,
    written = 0
  function vertex([x, y, z]: Point, c: number, shade = 1) {
    let tint = palette.get(c)
    if (!tint) {
      tint = new T.Color(c)
      palette.set(c, tint)
    }
    pos[used] = x
    colour[used++] = tint.r * shade
    pos[used] = y
    colour[used++] = tint.g * shade
    pos[used] = z
    colour[used++] = tint.b * shade
  }
  function faces(a: number, b: number, c: number, d: number, e: number, f: number) {
    index[written++] = a
    index[written++] = b
    index[written++] = c
    index[written++] = d
    index[written++] = e
    index[written++] = f
  }
  function quad(a: number, b: number, c: number, d: number) {
    faces(a, b, d, b, c, d)
  }
  function strip(rows: Point[][], c: number, closed = true, caps = false) {
    const n = rows[0].length
    for (let j = 0; j < (closed ? n : n - 1); j++) {
      const k = (j + 1) % n
      const start = used / 3
      for (const row of rows) {
        vertex(row[j], c)
        vertex(row[k], c)
      }
      for (let i = start; i < used / 3 - 2; i += 2) quad(i, i + 1, i + 3, i + 2)
    }
    if (caps) {
      const a = used / 3
      for (const p of rows[0]) vertex(p, c)
      for (const p of rows[rows.length - 1]) vertex(p, c)
      for (let i = 2; i < n; i++) faces(a, a + i, a + i - 1, a + n, a + n + i - 1, a + n + i)
    }
  }
  function sweep(
    profile: Pair[],
    a: number,
    b: number,
    steps: number,
    y: (z: number) => number,
    c: number,
    closed = true,
    caps = false,
  ) {
    strip(
      Array.from({ length: steps + 1 }, (_, i) => {
        const z = a + ((b - a) * i) / steps
        return profile.map(([x, h]): Point => [x, y(z) + h, z])
      }),
      c,
      closed,
      caps,
    )
  }
  function block(x: number, y: number, z: number, w: number, h: number, d: number, c: number) {
    sweep(rect(x, y, w, h), z - d / 2, z + d / 2, 1, () => 0, c, true, true)
  }
  function lathe(x: number, y: number, z: number, profile: Ring[], c: number, n = 6, width = 1) {
    const start = used / 3
    for (const [h, r, shade] of profile)
      for (let i = 0; i < n; i++) {
        const a = (2 * Math.PI * i) / n
        vertex([x + width * r * Math.cos(a), y + h, z + r * Math.sin(a)], c, shade)
      }
    for (let j = start; j < used / 3 - n; j += n)
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n
        quad(j + i, j + i + n, j + k + n, j + k)
      }
  }
  function geometry() {
    if (used > pos.length || written > index.length)
      throw Error('Bridge casting exceeded geometry budget')
    const g = new T.BufferGeometry()
    const points = pos.subarray(0, used),
      triangles = index.subarray(0, written)
    g.setAttribute('position', new T.BufferAttribute(points, 3))
    g.setAttribute('color', new T.BufferAttribute(colour.subarray(0, used), 3))
    g.setIndex(new T.BufferAttribute(triangles, 1))
    g.setAttribute('normal', new T.BufferAttribute(smooth(points, triangles), 3))
    return g
  }
  // Scalloped shell seen at the foot of each post in 751. Exposed flutes
  // stand clear of the recesses, with the outer lip turned into the panel.
  function shell(x: number, y: number, z: number, w: number, h: number, c: number) {
    const start = used / 3
    for (let i = 0; i <= 16; i++) {
      const a = i / 8 - 1,
        f = i % 2
      for (const [t, d] of [
        [0, 0],
        [0.48, 0.24],
        [0.94, 0.29],
        [1, 0],
      ]) {
        const width = w * (0.08 + t * 0.45)
        vertex(
          [x + w * d * (f ? 0.7 : 1), y + h * t * (1 - 0.29 * a * a - 0.039 * f), z + a * width],
          c,
          (f ? 0.69 : 1) * (0.34 + 0.73 * t),
        )
      }
      if (i) {
        const k = start + 4 * i
        for (let j = k; j < k + 3; j++) quad(j - 4, j - 3, j + 1, j)
      }
    }
  }
  // Folded lanceolate leaves on the garlands. A curved spine and darkened
  // root keep the clusters legible in raking light.
  function leaf(x: number, y: number, z: number, dh: number, dz: number, w: number, c: number) {
    const start = used / 3
    const r = Math.hypot(dh, dz)
    for (const [t, b, d] of [
      [0, 0.08, -0.58],
      [0.32, 0.87, 0.21],
      [0.61, 1, 0.398],
      [0.85, 0.65, 0.253],
      [1, 0.18, -0.16],
    ]) {
      for (const k of [-1, 0, 1]) {
        const side = ((k * b + 0.33 * Math.sin(t * Math.PI)) * w) / r
        vertex(
          [x + (d + (k === 0 ? 0.37 : 0)) * w, y + t * dh - side * dz, z + t * dz + side * dh],
          c,
          (0.27 + 0.87 * t) * (k === 0 ? 1.33 : 0.87),
        )
      }
    }
    for (let i = start; i < start + 12; i += 3)
      for (let j = i; j <= i + 1; j++) quad(j, j + 3, j + 4, j + 1)
  }
  // The backlit profile under every second die in Rol 100132 reads as a
  // mask, with a brow, a protruding nose and a chin. Model those broad
  // planes only. The plate does not resolve an individual expression.
  function mask(y: number, z: number) {
    const start = used / 3
    for (const [h, r, brow, nose, shade] of [
      [-1.31, 0.052, 0.115, 0, 0.53],
      [-1.255, 0.114, 0.2, 0, 0.92],
      [-1.195, 0.138, 0.194, 0.011, 0.72],
      [-1.159, 0.161, 0.194, 0.031, 0.89],
      [-1.116, 0.184, 0.189, 0.018, 0.65],
      [-1.085, 0.203, 0.213, 0.081, 0.87],
      [-1.047, 0.22, 0.218, 0.075, 1],
      [-1.003, 0.224, 0.192, 0.058, 0.62],
      [-0.965, 0.217, 0.18, 0.046, 0.49],
      [-0.921, 0.216, 0.234, 0.019, 0.98],
      [-0.834, 0.223, 0.216, 0, 0.8],
      [-0.756, 0.174, 0.111, 0, 0.67],
    ]) {
      for (let j = -6; j <= 6; j++) {
        const a = (j * Math.PI) / 12
        vertex(
          [
            20.321 + brow * Math.cos(a) + nose * Math.max(0, 1 - Math.abs(j) * 0.93),
            y + h,
            z + r * Math.sin(a),
          ],
          lip,
          shade,
        )
      }
    }
    for (let i = start; i < used / 3 - 13; i += 13)
      for (let j = i; j < i + 12; j++) quad(j, j + 13, j + 14, j + 1)
  }
  function volute(y: number, z: number, side: number) {
    const rows: Point[][] = []
    for (let i = 0; i <= 22; i++) {
      const t = i / 22,
        angle = side * (t * 9.44 - 1.42)
      const r = 0.022 + 0.112 * t
      const point = (x: number, dr: number): Point => [
        x,
        y + (r + dr) * Math.sin(angle),
        z + (r + dr) * Math.cos(angle),
      ]
      const row = [
        point(20.04, -0.019),
        point(20.187, -0.018),
        point(20.217, 0),
        point(20.187, 0.019),
        point(20.04, 0.019),
      ]
      rows.push(side === -1 ? row : row.reverse())
    }
    strip(rows, lip, false)
  }
  return { sweep, strip, block, lathe, shell, leaf, mask, volute, geometry }
}
function rect(x: number, y: number, w: number, h: number): Pair[] {
  return [
    [x - w / 2, y],
    [x + w / 2, y],
    [x + w / 2, y + h],
    [x - w / 2, y + h],
  ]
}
type Casting = ReturnType<typeof casting>

// Rol 100132 (751), crop x=5070–6720 y=2625–4425: nine pear-shaped
// balusters each side of a square die, alternating with lamp pedestals.
function railing({ sweep, block, lathe, shell }: Casting, detail: boolean) {
  // A73764X shows the railing meeting the stone pedestal. A cloth
  // obscures this return in 751. Continue the observed spacing up to it.
  const lampFoot = 55.9 - 1.07
  const limit = lampFoot + 0.015
  function rail(section: Pair[], c: number) {
    sweep(
      section.map(([x, y]) => [x + edge, y]),
      -limit,
      limit,
      31,
      road,
      c,
      true,
      true,
    )
  }
  rail(
    detail
      ? [
          [-0.34, -0.15],
          [0.48, -0.15],
          [0.54, -0.08],
          [0.55, 0.015],
          [0.49, 0.085],
          [0.26, 0.085],
          [0.26, 0.29],
          [0.29, 0.32],
          [0.29, 0.365],
          [-0.28, 0.365],
          [-0.28, 0.33],
          [-0.24, 0.28],
          [-0.24, 0.04],
          [-0.34, 0.04],
        ]
      : rect(0.08, -0.14, 0.75, 0.5),
    iron,
  )
  rail(
    detail
      ? [
          [-0.19, 1.095],
          [0.19, 1.095],
          [0.19, 1.15],
          [0.238, 1.19],
          [0.238, 1.235],
          [0.185, 1.27],
          [-0.185, 1.27],
          [-0.238, 1.235],
          [-0.238, 1.19],
          [-0.19, 1.15],
        ]
      : rect(0, 1.1, 0.44, 0.17),
    lip,
  )
  function principal(i: number) {
    return Math.abs(i - 15.5) % 2 === 1.5 && i !== 0 && i !== 31
  }
  const half = (i: number) => (principal(i) ? 0.49 : 0.255)
  for (let i = 0; i <= 31; i++) {
    const z = (i - 15.5) * ironPitch,
      h = road(z),
      big = principal(i),
      d = half(i) * 2,
      w = big ? 0.82 : 0.59
    block(edge, h + 0.06, z, w, big ? 1.3 : 1.2, d, iron)
    if (detail) {
      if (big) block(edge, h + 1.33, z, 1.03, 0.09, 1.07, lip)
      for (const side of [-1, 1]) {
        const x = edge + (side * w) / 2
        block(x, h + 0.37, z, 0.047, 0.706, d - 0.098, shadow)
        block(x + side * 0.022, h + 0.406, z, 0.022, 0.626, d - 0.176, iron)
        for (const s of [-1, 1]) {
          block(x + side * 0.035, h + 0.373, z + s * (d / 2 - 0.066), 0.042, 0.7, 0.041, lip)
          block(x + side * 0.035, h + 0.705 + s * 0.331, z, 0.042, 0.043, d - 0.098, lip)
        }
      }
      shell(
        edge + w / 2 + 0.028,
        h + (big ? 0.91 : 0.52),
        z,
        big ? 0.323 : 0.266,
        big ? 0.28 : 0.34,
        big ? bronze : iron,
      )
    }
    if (i < 31) balusters(z + half(i), z + ironPitch - half(i + 1), 9)
  }
  balusters(-lampFoot, -53.5 - half(0), 4)
  balusters(53.5 + half(31), lampFoot, 4)

  function balusters(start: number, end: number, count: number) {
    const step = (end - start) / count
    for (let j = 0; j < count; j++) {
      const p = start + (j + 0.5) * step
      if (detail)
        lathe(
          edge,
          road(p),
          p,
          [
            [0.356, 0.111, 0.7],
            [0.397, 0.11],
            [0.447, 0.064, 0.35],
            [0.504, 0.121, 0.55],
            [0.568, 0.128],
            [0.782, 0.061, 0.92],
            [0.944, 0.048, 0.68],
            [0.977, 0.081, 0.46],
            [1.034, 0.075, 0.68],
            [1.1, 0.114, 0.29],
          ],
          iron,
          7,
        )
      else sweep(rect(edge, road(p) + 0.35, 0.137, 0.75), p - 0.073, p + 0.073, 1, () => 0, iron)
    }
  }
}

function ribs({ sweep, block, lathe, leaf }: Casting, detail: boolean) {
  const span = (p: Pair[], c: number) => sweep(p, -53.5, 53.5, detail ? 62 : 31, archSoffit, c)
  // Rounded lips stand proud of the rib's recessed front plate.
  span(
    detail
      ? [
          [19.34, 0],
          [20.15, 0],
          [20.18, 0.07],
          [20.18, 0.139],
          [20.09, 0.18],
          [20.09, 1],
          [20.18, 1.05],
          [20.18, 1.14],
          [19.34, 1.14],
        ]
      : rect(edge, 0, 0.76, 1.14),
    iron,
  )
  for (let i = 0; i < 7; i++) {
    const w = i === 0 ? 0.31 : 0.62
    const x = i === 0 ? w / 2 : (edge * i) / 7
    sweep(rect(x, 0, w, 1.09), -53.5, 53.5, 31, archSoffit, 0x222c2e)
    if (detail) {
      // Short vertical webs and continuous lips are visible in the shadow
      // of the arch in 751, x=1995–3965 y=2900–3575. Pitch is estimated.
      const flange = i ? 0.76 : 0.38
      span(rect(i ? x : flange / 2, -0.012, flange, 0.103), 0x354043)
      for (let j = 1; j < 62; j++) {
        const z = ((j - 31) * ironPitch) / 2
        block(i ? x : flange / 2, archSoffit(z) + 0.056, z, flange - 0.013, 0.98, 0.098, 0x374343)
      }
    }
  }
  // The steel deck and inner posts are almost black in the open spandrels.
  sweep(
    [
      [0, -0.95],
      [19.6, -0.95],
    ],
    -53.5,
    53.5,
    45,
    road,
    0x171e1e,
    false,
  )
  for (let i = 0; i <= 31; i++) {
    const z = (i - 15.5) * ironPitch,
      y = archSoffit(z) + 0.94,
      top = road(z) - 0.75
    block(edge / 2, y, z, edge, 0.26, 0.26, 0x293437)
    if (detail)
      for (let j = 0; j < 7; j++)
        block(j ? (edge * j) / 7 : 0.113, y, z, j ? 0.45 : 0.226, top - y, 0.23, 0x263335)
  }
  if (!detail) return
  // Four bosses per bay. A raised sinusoidal ribbon links the castings.
  for (let i = 0; i < 124; i++) {
    const a = (i / 124 - 0.5) * 107,
      b = ((i + 1) / 124 - 0.5) * 107,
      z = (a + b) / 2
    sweep(
      [
        [20.08, 0.0],
        [20.143, 0.012],
        [20.143, 0.061],
        [20.08, 0.088],
      ],
      a,
      b,
      10,
      (t) => archSoffit(t) + 0.465 + 0.088 * Math.cos(((t - a) * 2 * Math.PI) / (b - a)),
      lip,
      false,
    )
    const h = archSoffit(z) + 0.597
    lathe(
      20.096,
      h,
      z,
      [
        [-0.077, 0.004, 0.33],
        [-0.036, 0.068, 0.55],
        [0.011, 0.078],
        [0.06, 0.049],
        [0.078, 0.003],
      ],
      bronze,
      7,
      1.09,
    )
    for (const side of [-1, 1]) {
      const p = z + side * 0.31
      leaf(20.107, h, z, archSoffit(p) - archSoffit(z) + 0.136, side * 0.31, 0.071, lip)
      leaf(20.113, h + 0.09, z, archSoffit(p) - archSoffit(z) + 0.186, side * 0.14, 0.044, iron)
    }
  }
}

function spandrels({ sweep, strip, block, lathe, shell, leaf, mask, volute }: Casting, detail: boolean) {
  sweep(
    detail
      ? [
          [19.56, -0.77],
          [20.15, -0.77],
          [20.15, -0.63],
          [20.112, -0.6],
          [20.112, -0.295],
          [20.21, -0.26],
          [20.21, -0.11],
          [19.56, -0.11],
        ]
      : rect(19.86, -0.81, 0.62, 0.73),
    -53.85,
    53.85,
    31,
    road,
    shadow,
  )
  for (let i = 0; i <= 31; i++) {
    const a = (i - 15.5) * ironPitch,
      b = a + ironPitch,
      base = archSoffit(a) + 1.1,
      h = road(a),
      rise = h - base
    block(edge, base, a, 0.61, rise - 0.45, 0.43, iron)
    if (detail && rise > 1.78 && Math.abs(a) > 15) {
      block(edge, base, a, 0.785, 0.274, 0.578, lip)
      block(edge, base + 0.255, a, 0.702, 0.083, 0.501, shadow)
      block(20.094, base + 0.361, a, 0.026, rise - 1.767, 0.33, shadow)
      block(20.108, base + 0.396, a, 0.015, rise - 1.841, 0.274, iron)
      for (const s of [-1, 1]) {
        block(edge + s * 0.215, base + 0.378, a, 0.037, rise - 1.827, 0.478, lip)
        block(20.092, base + 0.342, a + s * 0.171, 0.087, rise - 1.732, 0.046, lip)
      }
      block(edge, h - 1.44, a, 0.74, 0.17, 0.61, lip)
      shell(20.168, base + 0.02, a, 0.46, 0.246, bronze)
      // Capital and knot project forward of the upper lintel.
      block(edge, h - 1.525, a, 0.82, 0.074, 0.68, iron)
      lathe(
        20.115,
        h,
        a,
        [
          [-1.438, 0.114, 0.36],
          [-1.278, 0.242, 0.63],
          [-0.865, 0.286],
          [-0.644, 0.273],
          [-0.501, 0.08, 0.69],
        ],
        shadow,
        8,
      )
      if (lampCentres.some((z) => Math.abs(z - Math.abs(a)) < 0.001)) {
        mask(h, a)
        shell(20.395, h - 0.861, a, 0.466, 0.36, lip)
      } else shell(20.307, h - 1.27, a, 0.517, 0.676, lip)
      for (const s of [-1, 1]) {
        // The last casting dies into the quay rather than protruding through it.
        if ((s < 0 && i === 0) || (s > 0 && i === 31)) continue
        for (let k = 0; k < 5; k++) {
          leaf(
            20.233,
            h - 1.2,
            a,
            0.186 * k - 0.144,
            s * (0.296 + 0.107 * Math.sin(k * 0.82)),
            0.113,
            k === 3 ? bronze : iron,
          )
          leaf(
            20.316,
            h - 0.818,
            a + s * 0.136,
            0.087 * k - 0.219,
            s * (0.293 + 0.062 * Math.sin(k * 0.86)),
            0.081,
            lip,
          )
        }
        volute(h - 1.406, a + s * 0.288, s)
        lathe(
          20.033,
          h,
          a + s * 0.28,
          [
            [-1.526, 0.059],
            [-1.42, 0.107],
            [-1.303, 0.071],
          ],
          iron,
          7,
          1.64,
        )
      }
    }
    if (i === 31) break
    // A shallow scallop above each swag silhouettes against the dark recess.
    const y = (z: number) => road(z) - 0.864 - 0.197 * (((z - a) / (b - a)) * 2 - 1) ** 2
    if (detail) {
      const rows: Point[][] = []
      for (let j = 0; j <= 6; j++) {
        const z = a + ((b - a) * j) / 6
        rows.push([
          [19.48, y(z), z],
          [20.101, y(z), z],
          [20.101, road(z) - 0.68, z],
        ])
      }
      strip(rows, iron, false)
    }
    const z = (a + b) / 2
    if (Math.abs(z) < 20) {
      strip(
        [a, b].map((p) => [
          [19.98, archSoffit(p) + 1, p],
          [20.07, archSoffit(p) + 1, p],
          [20.07, road(p) - 0.81, p],
        ]),
        shadow,
        false,
      )
      continue
    }
    const sag = Math.min(0.99, (road(z) - archSoffit(z) - 2.19) * 0.76)
    const path = (t: number) => road(t) - 0.763 - sag * (1 - (((t - z) * 2) / ironPitch) ** 2)
    if (detail) {
      const rows: Point[][] = []
      for (let k = 0; k <= 22; k++) {
        const t = k / 22,
          p = a + t * ironPitch
        const row: Point[] = []
        for (let j = 0; j < 8; j++) {
          const ang = (j * Math.PI) / 4
          const r =
            (0.161 + 0.137 * Math.sin(t * Math.PI)) *
            (1 + 0.169 * Math.cos(2.58 * k + j * 3.72) + 0.083 * Math.sin(k * 1.83 - j))
          row.push([20.191 + r * Math.cos(ang), path(p) + r * Math.sin(ang), p])
        }
        rows.push(row)
      }
      strip(rows, 0x4a5551)
      for (let k = 1; k < 21; k++) {
        const t = k / 21,
          p = a + t * ironPitch
        const r = 0.154 + 0.137 * Math.sin(t * Math.PI),
          y = path(p)
        const dir = t > 0.5 ? 1 : -1
        for (let l = 0; l < 4; l++) {
          const ang = (l - 1.5) * 0.783 + 0.247 * Math.sin(3.29 * k + l)
          const dz = dir * (0.259 + 0.106 * Math.sin(k * 3.81 + l)),
            dh = path(p + dz) - y
          leaf(
            20.187 + r * Math.cos(ang),
            y + r * Math.sin(ang),
            p,
            dh + 0.126 * Math.sin(ang + 0.36),
            dz,
            0.116 + 0.023 * Math.sin(l * 8 + k),
            l % 2 ? 0x69736c : 0x787d72,
          )
        }
      }
      // Inner diagonal and horizontal ties visible between the outer pilasters.
      const lo = archSoffit(z) + 1,
        hi = road(z) - 0.83
      if (hi - lo > 1.55) {
        block(18.9, lo, z, 0.133, hi - lo, 0.127, shadow)
        block(19.146, lo - 0.048, z, 0.612, 0.139, 0.186, shadow)
        for (const side of [-1, 1]) {
          const t = z + (side * ironPitch) / 2
          const start = archSoffit(t) + 1
          sweep(
            rect(18.88, 0, 0.122, 0.201),
            Math.min(z, t),
            Math.max(z, t),
            1,
            (q) => start + ((hi - start) * (q - t)) / (z - t),
            0x354541,
          )
        }
        block(18.912, (hi + lo) / 2, z, 0.169, 0.091, ironPitch, shadow)
      }
    } else sweep(rect(20.182, -0.204, 0.33, 0.408), a, b, 5, path, iron)
  }
}

// A camera well inside the footway cannot see the outside web. All its
// vertices are below the deck by >= 0.10 m and |x| <= 20.65 m. Even for
// the outermost tip a ray from 3.5 m above the road crosses x=20 at most
// 0.252 m above it, inside the 0.365 m high solid sill. Camber along z
// is concave, so intermediate deck heights can only increase the cover.
// Only the eye omits this layer. Light and reflected cameras remain stable.
export const underBridge = 10
export function visibleIron(camera: T.Camera) {
  const { x, y, z } = camera.position
  const h = y - road(z)
  if (Math.abs(x) <= 14 && Math.abs(z) <= 50 && h > 0 && h <= 3.5) camera.layers.disable(underBridge)
  else camera.layers.enable(underBridge)
}

export function bridgeIron(scene: T.Scene) {
  const metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.39 })
  metal.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 castingPosition;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ncastingPosition=position;',
      )
    shader.fragmentShader =
      `varying vec3 castingPosition;
     float castHash(vec2 p) {
       vec3 q=fract(vec3(p.xyx)*.1031);
       q+=dot(q,q.yzx+33.33);
       return fract((q.x+q.y)*q.z);
     }
     float castNoise(vec2 p) {
       vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
       return mix(mix(castHash(i),castHash(i+vec2(1,0)),u.x),mix(castHash(i+vec2(0,1)),castHash(i+1.),u.x),u.y);
     }
   ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
    #include <color_fragment>
    vec2 uv=castingPosition.zy+vec2(.51,1.)*castingPosition.x;
    vec2 foot=fwidth(uv);
    float fade=1.-smoothstep(.004,.035,max(foot.x,foot.y));
    float grit=(castNoise(uv*146.)-.5)*fade;
    float stain=castNoise(uv*vec2(5.4,2.35))-.5;
    float pit=castNoise(uv*28.)-.5;
    diffuseColor.rgb*=1.+grit*.4+stain*.19+pit*.14;
    diffuseColor.r*=1.+stain*.11;
    `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
    #include <roughnessmap_fragment>
    roughnessFactor+=.13*stain+.16*grit+.09*pit;
    `,
        )
  }
  for (const layer of [closeCity, underBridge, reflectedCity]) {
    const detail = layer !== reflectedCity
    const castingSide =
      layer === underBridge
        ? casting(116000, 110000)
        : detail
          ? casting(36000, 48000)
          : casting(12000, 8000)
    if (layer !== underBridge) railing(castingSide, detail)
    if (layer !== closeCity) {
      ribs(castingSide, detail)
      spandrels(castingSide, detail)
    }
    const geometry = castingSide.geometry()
    for (const side of [-1, 1]) {
      const mesh = new T.Mesh(geometry, metal)
      mesh.rotation.y = side < 0 ? Math.PI : 0
      mesh.receiveShadow = true
      mesh.castShadow = detail
      mesh.layers.set(layer)
      scene.add(mesh)
    }
  }
}
