import * as T from 'three'
import { railTop } from '../quays/concorde.ts'
import { spread } from '../../kit/signs/block.ts'
import { solid } from '../../kit/signs/solid.ts'
import {
  columns,
  facing,
  fountains,
  lamps,
  level,
  obelisk,
  poles,
  towns,
  type Point,
} from './concordePlan.ts'
import { Finish, type Mass } from './mass.ts'

// The Place de la Concorde as a visitor at the gate of the fair sees it. Every
// lamp and column stands where the photograph from the air of May 1925 has it
// (IGN A-144_0005, fitted on the eight pavilions, the obelisk and the fountains
// to about half a metre). The shapes come from Hippolyte Blancard's photographs
// of 1890, Musée Carnavalet PH73521 to PH73564. Nothing here has moved since.
const stone = 0xd9cfba,
  pale = 0xe6dcc6,
  shade = 0xa79d8a,
  bronze = 0x4a534b,
  dark = 0x24272a
const both = [-1, 1]
const turn = Math.PI * 2
// A visitor comes no nearer than the gate. Past a hundred metres a leaf or a
// baluster is a pixel or two, and gets by with fewer sides.
const gate: Point = [397, -162]
const close = ([x, z]: Point) => Math.hypot(x - gate[0], z - gate[1]) < 100

// A square block whose half width changes with height. The front can leave an
// opening of `gap` metres to either side of the middle.
function squared(m: Mass, rings: Point[], color: number, gap = 0) {
  for (let q = 0; q < 4; q++)
    m.at(0, 0, 0, q * 90, () => {
      for (let i = 1; i < rings.length; i++) {
        const [a, y] = rings[i - 1],
          [b, h] = rings[i]
        if (gap && !q) {
          m.quad([-a, y, a], [-gap, y, a], [-gap, h, b], [-b, h, b], color, Finish.stone, -a, y)
          m.quad([gap, y, a], [a, y, a], [b, h, b], [gap, h, b], color, Finish.stone, gap, y)
        } else m.quad([-a, y, a], [a, y, a], [b, h, b], [-b, h, b], color, Finish.stone, -a, y)
      }
    })
}
// Leaves, flowers and fruit, one soft lump each.
let sides = 5
function lump(m: Mass, x: number, y: number, z: number, r: number, color: number) {
  m.turned(
    x,
    z,
    [
      [0.01, y - r],
      [r * 0.95, y - r * 0.3],
      ...(sides > 4 ? [[r * 0.85, y + r * 0.5] as Point] : []),
      [0.01, y + r],
    ],
    sides,
    color,
  )
}
const noise = (i: number, k: number) => {
  const v = Math.sin(i * 12.99 + k * 78.23) * 43758.5
  return v - Math.floor(v)
}
// Face of a sunk or raised pyramid, as on the panels of the doors.
function boss(
  m: Mass,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  rise: number,
  color: number,
) {
  const c: [number, number][] = [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2, h / 2],
    [-w / 2, h / 2],
  ]
  c.forEach(([a, b], i) => {
    const [d, e] = c[(i + 1) % 4]
    m.quad([x + a, y + b, z], [x + d, y + e, z], [x, y, z + rise], [x, y, z + rise], color, Finish.iron)
  })
}

const half = 2.6,
  bay = 1.45,
  out = 2.64
function door(m: Mass) {
  // Jambs, lintel and a moulded frame round two leaves of five panels.
  for (const s of both) m.box(s * 1.09, 0, out - 0.21, 0.72, 3.54, 0.42, stone)
  m.box(0, 3.06, out - 0.21, 1.46, 0.48, 0.42, stone)
  for (const s of both) m.box(s * 0.86, 0, out + 0.02, 0.2, 3.22, 0.05, pale)
  m.box(0, 3.06, out + 0.02, 1.92, 0.2, 0.05, pale)
  m.box(0, 3.26, out + 0.05, 2.02, 0.07, 0.12, pale)
  const wood = 0x3a3b33
  m.box(0, 0, out - 0.4, 1.46, 3.06, 0.05, wood, Finish.iron)
  for (const s of both)
    for (const [y, h, kind] of [
      [0.42, 0.62, 1],
      [0.98, 0.3, 1],
      [1.48, 0.52, 2],
      [2, 0.28, 1],
      [2.56, 0.64, 1],
    ]) {
      const x = s * 0.36,
        z = out - 0.375
      for (const e of both) {
        m.box(x + e * 0.25, y - h / 2, z + 0.015, 0.03, h, 0.05, 0x46473d, Finish.iron)
        m.box(x, y + (e * h) / 2 - 0.015, z + 0.015, 0.53, 0.03, 0.05, 0x46473d, Finish.iron)
      }
      if (kind === 1) boss(m, x, y, z, 0.46, h - 0.04, 0.06, wood)
      else
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 4
          m.beam(
            [x - 0.24 * Math.cos(a), y - 0.24 * Math.sin(a), z + 0.02],
            [x + 0.24 * Math.cos(a), y + 0.24 * Math.sin(a), z + 0.02],
            0.025,
            0x4b4c42,
          )
        }
    }
}
// Oval window in a moulded ring, hung with a garland from a knot over it.
function oval(m: Mass) {
  m.box(0, 0, out - 0.2, 2 * bay, 3.54, 0.4, stone)
  const [y, a, b] = [2.14, 0.52, 0.8]
  const n = 32
  const rim = (k: number, d: number, z: number): T.Vector3Tuple => {
    const t = (k / n) * turn
    return [(a + d) * Math.sin(t), y + (b + d) * Math.cos(t), z]
  }
  for (let k = 0; k < n; k++) {
    m.quad(
      [0, y, out + 0.01],
      rim(k + 1, 0, out + 0.01),
      rim(k, 0, out + 0.01),
      [0, y, out + 0.01],
      dark,
      Finish.window,
    )
    const steps = [
      [0, 0.01],
      [0.02, 0.09],
      [0.09, 0.11],
      [0.13, 0.05],
      [0.17, 0.05],
      [0.19, 0],
    ]
    for (let i = 1; i < steps.length; i++) {
      const [d, u] = steps[i - 1],
        [e, w] = steps[i]
      m.quad(
        rim(k + 1, d, out + u),
        rim(k, d, out + u),
        rim(k, e, out + w),
        rim(k + 1, e, out + w),
        pale,
      )
    }
  }
  for (let i = 0; i < 9; i++)
    lump(
      m,
      0.34 * (noise(i, 1) - 0.5),
      y + b + 0.27 + 0.2 * noise(i, 2),
      out + 0.08,
      0.07 + 0.03 * noise(i, 3),
      pale,
    )
  for (const s of both)
    for (let i = 0; i < 26; i++) {
      const t = 0.12 + (i / 25) * 1.95
      lump(
        m,
        s * ((a + 0.27) * Math.sin(t) + 0.07 * (noise(i, 4) - 0.5)),
        y + (b + 0.25) * Math.cos(t),
        out + 0.06,
        0.05 + 0.035 * noise(i, 5) + (i > 21 ? 0.02 : 0),
        i % 3 ? pale : stone,
      )
    }
}
function glyph(m: Mass, x: number, z: number, turned: number) {
  m.at(x, 0, z, turned, () => {
    m.box(0, 3.42, 0.06, 0.4, 0.1, 0.16, pale)
    m.box(0, 2.72, 0.03, 0.36, 0.7, 0.06, shade)
    for (let k = 0; k < 4; k++) m.box((k - 1.5) * 0.102, 2.72, 0.07, 0.058, 0.7, 0.09, stone)
    m.box(0, 2.66, 0.06, 0.4, 0.06, 0.14, pale)
    for (let k = 0; k < 3; k++)
      m.turned(
        (k - 1) * 0.12,
        0.06,
        [
          [0.055, 2.54],
          [0.03, 2.66],
        ],
        6,
        stone,
      )
  })
}
// Raised capitals on the block under the town.
function inscription(m: Mass, name: string) {
  const g = solid(spread(name, 0, 5.52, name.length * 0.155, 0.17, 0.034), 1.5, 1.57)
  const { position: p, normal: n } = g.attributes
  const at = Array.from({ length: p.count }, (_, i) =>
    m.vertex(
      p.getX(i),
      p.getY(i),
      p.getZ(i),
      n.getX(i),
      n.getY(i),
      n.getZ(i),
      0.3,
      0.26,
      stone,
      Finish.stone,
    ),
  )
  const index = g.index!
  for (let i = 0; i < index.count; i += 3)
    m.triangle(at[index.getX(i)], at[index.getX(i + 1)], at[index.getX(i + 2)])
}
function pavilion(m: Mass, name: string) {
  // The corners flare to a round moulding over the square foot.
  const flare = Array.from({ length: 9 }, (_, i): Point => {
    const t = i / 8
    return [2.56 - 0.3 * Math.sin((t * Math.PI) / 2) ** 0.8, 1.7 + 0.95 * t]
  })
  squared(
    m,
    [
      [half, 0],
      [half, 1.46],
      [2.63, 1.48],
      [2.67, 1.54],
      [2.67, 1.6],
      [2.62, 1.66],
      ...flare,
      [2.26, 3.54],
    ],
    stone,
    0.8,
  )
  for (let q = 0; q < 4; q++)
    m.at(0, 0, 0, q * 90, () => {
      if (q) oval(m)
      else door(m)
      for (const s of both) {
        glyph(m, s * 1.25, out, 0)
        glyph(m, s * bay, out - 0.2, s * -90)
        glyph(m, s * 2.04, 2.26, 0)
      }
      // The cornice steps out over the bay. A curved pediment closes a vault.
      const wide = bay + 0.36
      const step = (y: number, w: number, h: number, back: number, front: number, color: number) =>
        m.box(0, y, (back + front) / 2, w, h, front - back, color)
      step(3.54, 2 * bay + 0.16, 0.08, 2.41, out + 0.1, stone)
      step(3.62, 2 * wide - 0.16, 0.1, 2.55, out + 0.28, pale)
      step(3.72, 2 * wide, 0.12, 2.68, out + 0.36, pale)
      const arch = (r: number, rise: number) => {
        const R = (r * r + rise * rise) / (2 * rise),
          a = Math.asin(r / R)
        return Array.from({ length: 19 }, (_, i): Point => {
          const t = (i / 18) * 2 * a - a
          return [R * Math.sin(t), 3.84 + rise - R + R * Math.cos(t)]
        })
      }
      const outer = arch(wide, 0.86),
        middle = arch(wide - 0.16, 0.76),
        inner = arch(wide - 0.34, 0.6)
      const front = out + 0.36
      const strip = (a: Point[], za: number, b: Point[], zb: number, color: number) => {
        for (let i = 0; i < 18; i++)
          m.quad([...b[i], zb], [...b[i + 1], zb], [...a[i + 1], za], [...a[i], za], color)
      }
      strip(outer, 1.9, outer, front, stone)
      strip(outer, front, middle, front + 0.02, pale)
      strip(middle, front + 0.02, middle, front - 0.06, shade)
      strip(middle, front - 0.06, inner, front - 0.06, pale)
      strip(inner, front - 0.06, inner, out - 0.06, stone)
      for (let i = 0; i < 18; i++)
        m.quad(
          [inner[i][0], 3.84, out - 0.06],
          [inner[i + 1][0], 3.84, out - 0.06],
          [...inner[i + 1], out - 0.06],
          [...inner[i], out - 0.06],
          stone,
        )
      // Swag of flowers under the name, gathered at the corners.
      const lean = (y: number) => 1.52 + 0.42 * Math.max(0, (5.62 - y) / 0.64) ** 1.8
      for (let i = 0; i < 64; i++) {
        const t = (i / 63) * 2 - 1
        const y = 5.16 + 0.3 * t * t + 0.12 * (noise(i, 6) - 0.5)
        lump(m, t * 1.15, y, lean(y) + 0.03, 0.055 + 0.045 * noise(i, 7), i % 3 ? pale : stone)
      }
      for (const s of both)
        for (let i = 0; i < 22; i++) {
          const y = 5.08 + 0.52 * noise(i, 8)
          lump(
            m,
            s * (1.2 + 0.32 * noise(i, 9)),
            y,
            lean(y) + 0.05,
            0.06 + 0.05 * noise(i, 10),
            i % 3 ? pale : stone,
          )
        }
    })
  // Cornice over the corners, with the same mouldings, in one mitred piece: no
  // two tops may lie on each other, or they flicker from the air.
  squared(m, [[2.24, 3.54], [2.41, 3.54], [2.41, 3.62]], stone) // prettier-ignore
  squared(m, [[2.41, 3.62], [2.55, 3.62], [2.55, 3.72], [2.68, 3.72], [2.68, 3.84], [2.13, 3.84]], pale) // prettier-ignore
  squared(
    m,
    [
      [2.13, 3.84],
      [2.13, 4.94],
      [2.02, 4.94],
      [2, 4.98],
      ...Array.from({ length: 7 }, (_, i): Point => [
        1.52 + 0.42 * (1 - i / 6) ** 1.8,
        4.98 + (0.64 * i) / 6,
      ]),
      [1.52, 5.7],
    ],
    stone,
  )
  m.box(0, 5.7, 0, 3.24, 0.25, 3.24, pale)
  inscription(m, name)
}

// Bulging balusters between piers under one long coping. From PH73523: a panel
// of seven, then a plain length with a narrow pier standing forward.
function balustrade(m: Mass, from: number, to: number, side: number) {
  const length = to - from,
    count = Math.round(length / 3.95),
    pitch = length / count
  const at = (d: number) => side * (from + d)
  m.box(at(length / 2), 0, 0, length, 0.12, 0.62, stone)
  m.box(at(length / 2), 0.12, 0, length, 0.16, 0.5, stone)
  m.box(at(length / 2), 1.06, 0, length, 0.08, 0.44, pale)
  m.box(at(length / 2), 1.14, 0, length, 0.14, 0.56, pale)
  for (let i = 0; i < count; i++) {
    const c = (i + 0.5) * pitch,
      solid = pitch - 2.3
    m.box(at(i * pitch + solid / 2), 0.28, 0, solid, 0.78, 0.36, stone)
    m.box(at(i * pitch + solid - 0.22), 0.12, 0, 0.36, 1.03, 0.52, stone)
    for (let k = 0; k < 7; k++)
      m.turned(
        at(c + solid / 2 + ((k - 3) * 2.3) / 7),
        0,
        [
          [0.1, 0.28],
          [0.1, 0.34],
          [0.055, 0.37],
          [0.075, 0.42],
          [0.115, 0.52],
          [0.095, 0.63],
          [0.05, 0.84],
          [0.05, 0.92],
          [0.08, 0.95],
          [0.1, 1.0],
          [0.1, 1.06],
        ],
        sides > 4 ? 8 : 6,
        pale,
      )
  }
}
// Fluted column of cast iron with a ship's prow on either side and a ball on top.
function column(m: Mass, x: number, z: number, bearing: number) {
  m.at(x, 0, z, bearing, () => {
    m.box(0, 0, 0, 1.5, 0.2, 1.5, stone)
    m.box(0, 0.2, 0, 1.26, 1.36, 1.26, stone)
    m.box(0, 1.56, 0, 1.4, 0.08, 1.4, pale)
    m.box(0, 1.64, 0, 1.52, 0.14, 1.52, pale)
    for (let q = 0; q < 4; q++)
      m.at(0, 0, 0, q * 90, () => {
        m.box(0, 0.38, 0.632, 0.94, 1, 0.02, shade)
        m.box(0, 0.46, 0.64, 0.78, 0.84, 0.03, stone)
      })
    m.turned(
      0,
      0,
      [
        [0.52, 1.78],
        [0.52, 1.9],
        [0.46, 1.98],
        [0.48, 2.06],
        [0.38, 2.14],
        [0.36, 2.2],
      ],
      20,
      bronze,
      Finish.iron,
    )
    fluted(m, 0.35, 2.2, 0.3, 7.1, 16)
    m.turned(
      0,
      0,
      [
        [0.2, 7.09],
        [0.31, 7.1],
        [0.35, 7.14],
        [0.35, 7.2],
        [0.31, 7.24],
        [0.4, 7.46],
        [0.54, 7.6],
        [0.56, 7.72],
        [0.42, 7.78],
        [0.2, 7.98],
        [0.09, 8.12],
        [0.1, 8.18],
        [0.23, 8.27],
        [0.29, 8.42],
        [0.23, 8.58],
        [0.08, 8.68],
        [0.02, 8.95],
      ],
      18,
      bronze,
      Finish.iron,
    )
    for (const s of both) prow(m, s)
  })
}
function fluted(m: Mass, r0: number, y0: number, r1: number, y1: number, flutes: number) {
  const n = flutes * 4
  const ring = (r: number, y: number) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * turn,
        deep = [0, 0.09, 0.12, 0.09][i % 4],
        tilt = [0, 0.5, 0, -0.5][i % 4]
      const q = r * (1 - deep)
      return m.vertex(
        q * Math.sin(a),
        y,
        q * Math.cos(a),
        Math.sin(a + tilt),
        0,
        Math.cos(a + tilt),
        a * r,
        y,
        bronze,
        Finish.iron,
      )
    })
  const [a, b] = [ring(r0, y0), ring(r1, y1)]
  for (let i = 0; i < n; i++) m.face(a[i], a[i + 1], b[i + 1], b[i])
}
// Half a hull, keel down, that thrusts out of the shaft and curls up at the stem.
function prow(m: Mass, s: number) {
  const n = 7,
    k = 6
  const at = (i: number, j: number): T.Vector3Tuple => {
    const t = i / n,
      a = (j / k) * Math.PI - Math.PI / 2
    const w = 0.24 * (1 - t ** 2.2) + 0.02,
      keel = 0.44 * (1 - t ** 1.6) + 0.05
    return [
      s * (0.26 + 0.72 * t),
      5.36 + 0.42 * t ** 2.4 - keel * Math.cos(a) ** 0.8,
      w * Math.sin(a) * (0.75 + 0.25 * Math.cos(a)),
    ]
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < k; j++) {
      const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)] as const
      if (s > 0) m.quad(q[3], q[2], q[1], q[0], bronze, Finish.iron)
      else m.quad(q[0], q[1], q[2], q[3], bronze, Finish.iron)
    }
  m.box(s * 0.5, 5.33, 0, 0.62, 0.07, 0.42, bronze, Finish.iron)
  m.beam([s * 0.9, 5.7, 0], [s * 1.02, 6.02, 0], 0.09, bronze)
}
// Gas lamp of cast iron, 5.2 m, one glazed lantern under a crowned hood (PH73531).
// On a parapet only the upper part stands, on a small foot.
function lamp(m: Mass, x: number, z: number, y = 0, short = false) {
  const foot: Point[] = [
    [0.21, 1.98],
    [0.21, 2.06],
    [0.15, 2.12],
    [0.1, 2.24],
  ]
  m.at(x, short ? y - 1.98 : y, z, 0, () => {
    const whole: Point[] = [
      [0.4, 0],
      [0.4, 0.09],
      [0.35, 0.16],
      [0.34, 0.24],
      [0.26, 0.34],
      [0.19, 0.5],
      [0.17, 0.56],
      [0.17, 0.62],
      [0.125, 0.68],
      [0.12, 1.4],
      [0.13, 1.44],
      [0.12, 1.5],
      [0.115, 2.05],
      [0.13, 2.1],
      [0.1, 2.18],
      [0.08, 3.66],
      [0.1, 3.7],
      [0.09, 3.78],
      [0.16, 3.94],
      [0.21, 3.98],
      [0.21, 4.05],
      [0.07, 4.08],
      [0.09, 4.16],
      [0.05, 4.24],
      [0.05, 4.3],
      [0.15, 4.33],
      [0.15, 4.36],
      [0.02, 4.37],
    ]
    m.turned(
      0,
      0,
      short ? [...foot, ...whole.filter(([, h]) => h > 2.3)] : whole,
      close([x, z]) ? 12 : 6,
      bronze,
      Finish.iron,
    )
    const lantern = (rings: Point[], color: number, finish: Finish) =>
      m.turned(0, 0, rings, 8, color, finish)
    lantern(
      [
        [0.145, 4.36],
        [0.21, 4.68],
      ],
      0xc3c8c0,
      Finish.iron,
    )
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * turn
      m.beam(
        [0.15 * Math.sin(a), 4.36, 0.15 * Math.cos(a)],
        [0.215 * Math.sin(a), 4.68, 0.215 * Math.cos(a)],
        0.014,
        bronze,
      )
      if (k % 2 === 0)
        m.box(0.235 * Math.sin(a), 4.72, 0.235 * Math.cos(a), 0.05, 0.13, 0.05, bronze, Finish.iron)
    }
    lantern(
      [
        [0.22, 4.67],
        [0.25, 4.7],
        [0.24, 4.78],
        [0.17, 4.86],
        [0.09, 4.92],
        [0.07, 4.98],
        [0.1, 5.02],
        [0.03, 5.08],
        [0.02, 5.24],
      ],
      bronze,
      Finish.iron,
    )
  })
}
// Eight long sides of pale stone with round plaques and posts at the corners
// (PH73541, PH73540). The bronze itself is cast from the same photographs and
// stands in src/kit/sculptureSites.ts.
function basin(m: Mass) {
  const sides = 8,
    r = 8.2,
    wide = 2 * r * Math.tan(Math.PI / sides)
  for (let i = 0; i < sides; i++)
    m.at(0, 0, 0, (i * 360) / sides, () => {
      m.box(0, 0, r - 0.05, wide, 0.12, 0.74, stone)
      m.box(0, 0.12, r - 0.08, wide, 0.16, 0.56, stone)
      m.box(0, 0.28, r - 0.14, wide, 0.64, 0.36, shade)
      m.box(0, 0.92, r - 0.1, wide, 0.12, 0.56, stone)
      const n = 7,
        pitch = (wide - 0.7) / n
      for (let k = 0; k < n; k++) {
        const x = (k - (n - 1) / 2) * pitch
        m.box(x + pitch / 2, 0.28, r + 0.05, 0.1, 0.64, 0.05, stone)
        m.box(x, 0.28, r + 0.045, pitch, 0.06, 0.04, stone)
        m.box(x, 0.86, r + 0.045, pitch, 0.06, 0.04, stone)
        const disc = new T.Shape().absarc(x, 0.6, 0.21, 0, turn, false)
        m.slab(disc, r + 0.05, 0.05, pale, Finish.stone, 10)
      }
      m.at(0, 0, 0, 180 / sides, () => {
        const c = r / Math.cos(Math.PI / sides) - 0.02
        m.box(0, 0, c, 0.86, 0.16, 0.86, pale)
        m.box(0, 0.16, c, 0.74, 0.88, 0.74, pale)
        m.box(0, 1.04, c, 0.88, 0.13, 0.88, pale)
        m.turned(
          0,
          c,
          [
            [0.44, 1.17],
            [0.42, 1.25],
            [0.22, 1.33],
            [0.14, 1.37],
            [0.17, 1.45],
            [0.15, 1.57],
            [0.02, 1.71],
          ],
          10,
          bronze,
          Finish.iron,
        )
      })
    })
  // Dark water a hand below the rim.
  const water = new T.Shape()
  for (let i = 0; i < sides; i++) {
    const a = ((i + 0.5) / sides) * turn,
      q = (r - 0.3) / Math.cos(Math.PI / sides)
    if (i) water.lineTo(q * Math.sin(a), q * Math.cos(a))
    else water.moveTo(q * Math.sin(a), q * Math.cos(a))
  }
  const p = water.getPoints()
  for (let i = 0; i < p.length; i++) {
    const [a, b] = [p[(i + 1) % p.length], p[i]]
    m.quad([0, 0.8, 0], [b.x, 0.8, b.y], [a.x, 0.8, a.y], [0, 0.8, 0], 0x2c3330, Finish.window)
  }
}
// One block of pink granite, 22.8 m, on its stepped pedestal inside a railing.
function needle(m: Mass) {
  const granite = 0xc6a38c,
    grey = 0xb9aa9a
  squared(
    m,
    [
      [3.4, 0],
      [3.4, 0.3],
      [3.1, 0.3],
      [3.1, 0.6],
      [2.15, 0.6],
      [2.15, 1.5],
      [2, 1.62],
      [1.78, 1.7],
      [1.72, 6.5],
      [1.8, 6.6],
      [2.02, 6.85],
      [2.02, 7.25],
      [1.62, 7.3],
      [1.62, 8.2],
      [1.2, 8.2],
    ],
    grey,
  )
  squared(
    m,
    [
      [1.21, 8.2],
      [0.77, 29.1],
      [0.02, 31],
    ],
    granite,
  )
  // Three columns of signs down every face. Only their rhythm can be read in
  // the photographs, so they are plain cuts and no writing.
  for (let q = 0; q < 4; q++)
    m.at(0, 0, 0, q * 90, () => {
      for (let c = -1; c <= 1; c++)
        for (let i = 0; i < 46; i++) {
          const y = 9 + i * 0.425,
            w = 1.21 - ((y - 8.2) / 20.9) * 0.44
          const wide = w * (0.2 + 0.26 * noise(i + 50 * c + 200 * q, 1)),
            tall = 0.1 + 0.2 * noise(i + 50 * c + 200 * q, 2)
          const x = c * w * 0.6 + 0.12 * w * (noise(i + 50 * c, 3) - 0.5)
          m.quad(
            [x - wide / 2, y, w + 0.008],
            [x + wide / 2, y, w + 0.008],
            [x + wide / 2, y + tall, w + 0.008 - tall * 0.021],
            [x - wide / 2, y + tall, w + 0.008 - tall * 0.021],
            0xb29179,
          )
        }
      // The railing of the platform.
      const [r, n] = [8.6, 58]
      m.box(0, 0, r, 2 * r + (q % 2 ? -0.5 : 0.5), 0.22, 0.5, stone)
      m.box(0, 1.1, r, 2 * r, 0.05, 0.05, dark, Finish.iron)
      m.box(0, 0.36, r, 2 * r, 0.05, 0.05, dark, Finish.iron)
      for (let i = 0; i <= n; i++)
        m.box(((i / n) * 2 - 1) * r, 0.22, r, 0.03, 1.08, 0.03, dark, Finish.iron)
    })
}

export function concordeSquare(m: Mass) {
  for (const town of towns) {
    const { run, bearing, side } = facing(town)
    sides = close(town.at) ? 5 : 4
    m.at(town.at[0], level, town.at[1], bearing, () => {
      pavilion(m, town.name)
      balustrade(m, half, run - 0.72, side)
    })
    column(m, ...town.to, bearing)
  }
  for (const [x, z] of columns) column(m, x, z, 21)
  for (let i = 0; i < lamps.length; i += 2) lamp(m, lamps[i], lamps[i + 1])
  // Sixteen on the parapets of the bridge, before and behind each pier. A-144_0005 shows
  // where they stood and, by the shadows on the road, that they were about 3 m tall.
  m.at(444.8, 0, 0, -68.296, () => {
    for (const pier of [-48, -17, 17, 48])
      for (const along of [-5.8, 5.8])
        for (const side of [-7.05, 7.05]) lamp(m, pier + along, side, railTop(pier + along), true)
  })
  m.at(...lift(obelisk), 21, () => needle(m))
  for (const c of fountains) m.at(...lift(c), 21, () => basin(m))
  for (const [x, z] of poles)
    m.turned(
      x,
      z,
      [
        [0.2, 0],
        [0.18, 1],
        [0.11, 1.1],
        [0.07, 8.2],
        [0.01, 8.5],
      ],
      8,
      bronze,
      Finish.iron,
    )
}
const lift = ([x, z]: Point): T.Vector3Tuple => [x, level, z]
