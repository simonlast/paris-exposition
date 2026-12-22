// Hôtel du Collectionneur by Patout for Ruhlmann. Dimensions come from the joint
// fit in hotelSites.ts. The front and the avenue side are photographed in
// A45579S, A45494 and A46723S, part of the garden side in A47055S. The west side
// repeats the east.
import * as T from 'three'
import type { Place } from '../model.ts'
import { turfed } from '../gardens.ts'
import { beam, both, box, drum, finish, group, relief } from '../kit.ts'
import { clamp, dice, ease, figure, fuse, hedge, painted, sheet, slab, type V3 } from '../southKit.ts'
import { dancers } from './bernard.ts'
import { salon } from './hotelSites.ts'
import { lift, lifted } from './lifts.ts'
import { janniot } from './janniot.ts'
import { mix, noise } from './plumet.ts'

const white = 0xf6f1e4,
  pale = 0xfbf7ec,
  zinc = 0x8f9292,
  iron = 0x25272a
const { half, front, top, back, round, wing, porch, garden } = salon
const { r } = round
const rad = Math.PI / 180
const whole = (
  key: string,
  make: () => T.BufferGeometry,
  x: number,
  y: number,
  z: number,
  bearing = 0,
) => relief('salon-' + key, make, x, y, z, 1, 1, 1, 0xffffff, bearing)

// A box between two x and two z limits.
const span = (x: number, X: number, y: number, Y: number, z: number, Z: number, c = white) =>
  box((x + X) / 2, y, (z + Z) / 2, X - x, Y - y, Z - z, c)

// Part of the round front, angles in degrees with 0 at the middle.
const arc = (from: number, to: number, y: number, Y: number, out: number, paint: number, n = 0) =>
  sheet(
    n || Math.max(2, Math.ceil((to - from) / 2.5)),
    1,
    (u, v) => {
      const a = (from + (to - from) * u) * rad
      return [out * Math.sin(a), y + (Y - y) * v, out * Math.cos(a)]
    },
    paint,
  )
// Flat ring between two radii, facing up or down.
const shelf = (from: number, to: number, y: number, inner: number, outer: number, up: boolean) =>
  sheet(
    Math.max(2, Math.ceil((to - from) / 2.5)),
    1,
    (u, v) => {
      const a = (from + (to - from) * u) * rad,
        q = up ? outer + (inner - outer) * v : inner + (outer - inner) * v
      return [q * Math.sin(a), y, q * Math.cos(a)]
    },
    up ? pale : white,
  )
const side = (a: number, y: number, Y: number, inner: number, outer: number, toRight: boolean) =>
  sheet(
    1,
    1,
    (u, v) => {
      const q = toRight ? outer + (inner - outer) * u : inner + (outer - inner) * u
      return [q * Math.sin(a * rad), y + (Y - y) * v, q * Math.cos(a * rad)]
    },
    white,
  )
const reach = 74
function rotunda() {
  const { turn, open, jamb, sill, head } = round
  const parts: T.BufferGeometry[] = []
  // Plain walls between the windows, then the band under the frieze.
  const runs = [
    [-reach, -turn - jamb],
    [-turn + jamb, -jamb],
    [jamb, turn - jamb],
    [turn + jamb, reach],
  ]
  for (const [a, b] of runs) parts.push(arc(a, b, 0, 5.72, r, white))
  parts.push(
    arc(-reach, reach, 5.72, 5.94, r + 0.07, white),
    shelf(-reach, reach, 5.72, r, r + 0.07, false),
  )
  parts.push(shelf(-reach, reach, 5.94, r, r + 0.07, true))
  for (const c of [-turn, 0, turn]) {
    // Deep reveals, a lintel, and the hood that swells over each window.
    parts.push(
      side(c - open, sill, head, r - 0.24, r + 0.07, false),
      side(c + open, sill, head, r - 0.24, r + 0.07, true),
      arc(c - jamb, c + jamb, 0, sill, r + 0.07, white),
      shelf(c - open, c + open, sill, r - 0.24, r + 0.07, true),
      shelf(c - open, c + open, head, r - 0.24, r + 0.12, false),
      sheet(
        28,
        1,
        (t, v) => {
          // Points gather at the rounded ends.
          const u = 0.5 - 0.5 * Math.cos(t * Math.PI),
            e = Math.min(u, 1 - u),
            q = r + 0.07 + 0.2 * Math.sqrt(clamp(e / 0.07)),
            a = (c + (u * 2 - 1) * (jamb + 0.6)) * rad
          return [q * Math.sin(a), head + 0.23 * v, q * Math.cos(a)]
        },
        white,
      ),
      shelf(c - jamb - 0.4, c + jamb + 0.4, head, r, r + 0.27, false),
      shelf(c - jamb - 0.4, c + jamb + 0.4, head + 0.23, r, r + 0.27, true),
    )
    // Fluted jambs, seven channels each.
    for (const s of both)
      parts.push(
        sheet(
          42,
          1,
          (u, v) => {
            const w = c + s * open + (s > 0 ? u : u - 1) * (jamb - open)
            const q = r + 0.07 - 0.02 * Math.abs(Math.sin(u * 7 * Math.PI)) ** 0.6
            return [q * Math.sin(w * rad), sill + (head - sill) * v, q * Math.cos(w * rad)]
          },
          white,
        ),
        side(c + s * jamb, sill, head, r, r + 0.07, s < 0),
      )
  }
  // Fascia over the frieze, then the shallow stepped roof.
  parts.push(
    arc(-reach, reach, 7.76, 8.33, r + 0.07, white),
    shelf(-reach, reach, 7.76, r, r + 0.07, false),
  )
  parts.push(
    arc(-reach, reach, 8.3, 8.36, r + 0.12, pale),
    shelf(-reach, reach, 8.3, r, r + 0.12, false),
  )
  const steps = [
    [r + 0.12, 8.36],
    [3.78, 8.62],
    [3.2, 8.86],
    [2.62, 9.1],
    [2.02, 9.36],
    [1.4, 9.64],
    [0.74, 9.9],
  ]
  steps.forEach(([q, y], i) => {
    const [Q, Y] = steps[i + 1] ?? [0, y]
    parts.push(shelf(-90, 90, y, Q, q, true))
    if (Q) parts.push(arc(-90, 90, y, Y, Q, white, 40))
  })
  return fuse(...parts)
}

// Bernard's three panels share the wall, divided by narrow strips.
function panel(k: number) {
  const from = [-71, -23.2, 25.2][k],
    to = [-25.2, 23.2, 71][k]
  const w = (to - from) * rad * r,
    h = 1.82,
    depth = dancers(w, k)
  return sheet(
    168,
    94,
    (u, v) => {
      const a = (from + (to - from) * u) * rad,
        edge = Math.min(1, 16 * Math.min(u, 1 - u), 12 * Math.min(v, 1 - v)),
        q = r - 0.003 + 0.036 * edge * depth((u - 0.5) * w, v * h)
      return [q * Math.sin(a), 5.94 + v * h, q * Math.cos(a)]
    },
    (x, _y, z) => mix(0xeee7d8, 0xfbf6ea, ease(0, 0.025, Math.hypot(x, z) - r)),
  )
}
const strips = () => {
  const parts: T.BufferGeometry[] = []
  for (const c of [-24.2, 24.2])
    parts.push(
      arc(c - 1, c + 1, 5.94, 7.76, r + 0.07, white, 2),
      side(c - 1, 5.94, 7.76, r, r + 0.07, true),
      side(c + 1, 5.94, 7.76, r, r + 0.07, false),
    )
  return fuse(...parts)
}

// Tall drawn curtains behind dark frames.
const gather = (x: number) =>
  mix(
    0x46505c,
    0xb4bac2,
    clamp(0.42 + 0.42 * Math.sin(x * 58 + 1.9 * Math.sin(x * 11)) + 0.35 * (noise(x * 37, 1) - 0.4)),
  )
function glazing() {
  const { open, sill, head } = round
  const q = r - 0.2
  const cloth = sheet(
    88,
    4,
    (u, v) => {
      const a = (u * 2 - 1) * open * rad
      return [q * Math.sin(a), sill + (head - sill) * v, q * Math.cos(a)]
    },
    (x, y) => mix(gather(x), 0x262c34, y > head - 0.5 ? 0.35 : 0),
  )
  cloth.name = 'glazed-salon curtain'
  return cloth
}
function sashes() {
  const { open, sill, head } = round
  const q = r - 0.16,
    parts: T.BufferGeometry[] = []
  for (const s of both) parts.push(arc(s * open - 0.75, s * open + 0.75, sill, head, q, iron, 2))
  for (const [y, h] of [
    [sill, 0.06],
    [2.92, 0.055],
    [head - 0.09, 0.09],
  ])
    parts.push(arc(-open, open, y, y + h, q, iron))
  return fuse(...parts)
}

// Painted panel behind each porch: large resting figures in warm browns. The
// plates show the scale and colour. This composition is new.
function painting(seed: number) {
  const roll = dice(seed)
  const people = [
    { x: -0.95, y: -0.5, h: 2.15, tilt: 0.42 },
    { x: 0.35, y: -0.1, h: 1.8, tilt: -0.85 },
    { x: 1.15, y: -0.55, h: 2.2, tilt: -0.3 },
  ].map((q) => ({
    ...q,
    f: figure(q.h, 0, [0.4 + 1.8 * roll(), 0.6 + 1.5 * roll()]),
    skin: roll() < 0.5 ? 0xc79a72 : 0xb58660,
  }))
  return sheet(
    126,
    86,
    (u, v) => [(u - 0.5) * 2.55, 1.42 + v * 1.72, 0],
    (x, Y) => {
      const y = Y - 1.42
      const wind = noise(x * 2.2 + seed, y * 2.6) + 0.5 * noise(x * 6, y * 5 + seed)
      let c = mix(0x5a4334, 0xa88a6e, wind * 0.8)
      if (Math.abs(Math.sin(wind * 9 + x * 2)) < 0.2) c = mix(c, 0xb7a68e, 0.65)
      if (y > 1.25 + 0.2 * Math.sin(x * 3)) c = mix(c, 0x4d5145, 0.6)
      for (const p of people) {
        const s = Math.sin(p.tilt),
          k = Math.cos(p.tilt),
          u = (x - p.x) * k - (y - p.y) * s,
          v = (x - p.x) * s + (y - p.y) * k
        const d = p.f(u, v, 0),
          e = p.f(u + 0.02, v - 0.015, 0) - d
        if (d > 0.05) continue
        // Forms turn from lit flesh into brown shade without a hard outline.
        const body = mix(0x6f4c37, p.skin, clamp(0.35 + e * 22 + Math.min(0.4, -d * 5)))
        c = mix(c, 0x3d2b20, 0.7 * ease(0.05, 0.012, d))
        const cloth = ease(0.28, 0.36, v / p.h) * ease(0.74, 0.64, v / p.h)
        c = mix(
          c,
          mix(body, mix(0x8d8f8c, 0xd2c8b4, noise(u * 14, v * 5)), 0.8 * cloth),
          ease(0.02, -0.012, d),
        )
      }
      return c
    },
  )
}

// Entrance leaf in wrought iron, its scrolls catching the light.
const door = () =>
  sheet(
    40,
    96,
    (u, v) => [(u - 0.5) * 1.02, v * 2.95, 0],
    (x, y) => {
      if (Math.abs(x) > 0.47 || y < 0.07 || y > 2.88 || Math.abs(y - 2.2) < 0.03) return 0x15171a
      if (Math.abs(x) < 0.012) return 0x101114
      const u = Math.abs(x) - 0.24,
        cell = y > 2.2 ? 0.34 : 0.26,
        v = ((((y - 0.1) % cell) + cell) % cell) - cell / 2
      const a = Math.atan2(v, u),
        q = Math.hypot(u, v)
      const line = Math.abs(((((q * 13 - a / 6.283) % 1) + 1) % 1) - 0.5)
      return q < cell * 0.55 && line < 0.16 ? 0x77736a : 0x1e2125
    },
  )
const drape = () => {
  const g = sheet(
    40,
    2,
    (u, v) => [(u - 0.5) * 1.02, v * 2.82, 0],
    (x) => gather(x * 1.3 + 0.4),
  )
  g.name = 'glazed-side curtain'
  return g
}
const loop = (x: number, y: number, q: number, arcs = Math.PI * 2, turn = 0) =>
  painted(new T.TorusGeometry(q, 0.011, 3, 12, arcs).rotateZ(turn).translate(x, y, 0), iron)
const balconet = () =>
  fuse(
    slab(0, 0.02, 0, 1.3, 0.022, 0.025, iron),
    slab(0, 0.78, 0, 1.34, 0.03, 0.04, iron),
    ...both.flatMap((s) => [
      slab(s * 0.64, 0, 0, 0.03, 0.8, 0.03, iron),
      slab(s * 0.64, 0.77, -0.13, 0.03, 0.03, 0.26, iron),
      slab(s * 0.32, 0, 0, 0.018, 0.78, 0.018, iron),
      loop(s * 0.48, 0.58, 0.13, 4.6, s > 0 ? -1.4 : 0),
      loop(s * 0.48, 0.24, 0.13, 4.6, s > 0 ? 1.6 : 3),
      loop(s * 0.16, 0.24, 0.13, 4.6, s > 0 ? 0 : -1.4),
      loop(s * 0.16, 0.58, 0.13, 4.6, s > 0 ? 3 : 1.6),
    ]),
  )

// Roof sign: open letters of thin tube in a wire frame.
const strokes: Record<string, number[][]> = {
  R: [
    [0, 0, 0, 1],
    [0, 1, 0.7, 1],
    [0.7, 1, 0.8, 0.75],
    [0.8, 0.75, 0.7, 0.5],
    [0.7, 0.5, 0, 0.5],
    [0.4, 0.5, 0.85, 0],
  ],
  U: [
    [0, 1, 0, 0.2],
    [0, 0.2, 0.2, 0],
    [0.2, 0, 0.65, 0],
    [0.65, 0, 0.85, 0.2],
    [0.85, 0.2, 0.85, 1],
  ],
  H: [
    [0, 0, 0, 1],
    [0.85, 0, 0.85, 1],
    [0, 0.5, 0.85, 0.5],
  ],
  L: [
    [0, 1, 0, 0],
    [0, 0, 0.75, 0],
  ],
  M: [
    [0, 0, 0, 1],
    [0, 1, 0.45, 0.35],
    [0.45, 0.35, 0.9, 1],
    [0.9, 1, 0.9, 0],
  ],
  A: [
    [0, 0, 0.42, 1],
    [0.42, 1, 0.85, 0],
    [0.17, 0.35, 0.68, 0.35],
  ],
  N: [
    [0, 0, 0, 1],
    [0, 1, 0.85, 0],
    [0.85, 0, 0.85, 1],
  ],
}
function sign() {
  const parts: T.BufferGeometry[] = [],
    grey = 0x6c6c64
  const bar = (x: number, y: number, X: number, Y: number, t: number) => {
    const l = Math.hypot(X - x, Y - y)
    parts.push(
      painted(
        new T.BoxGeometry(l + t, t, 0.018)
          .rotateZ(Math.atan2(Y - y, X - x))
          .translate((x + X) / 2, (y + Y) / 2, 0),
        grey,
      ),
    )
  }
  const w = 4.72
  for (const y of [0, 0.43]) bar(-w / 2, y, w / 2, y, 0.018)
  for (let i = 0; i <= 4; i++) bar((i / 4 - 0.5) * w, -0.42, (i / 4 - 0.5) * w, 0.43, 0.014)
  for (const [i, ch] of [...'RUHLMANN'].entries())
    for (const [x, y, X, Y] of strokes[ch]) {
      const u = (i / 8 - 0.5) * w + 0.08
      bar(u + x * 0.5, 0.05 + y * 0.33, u + X * 0.5, 0.05 + Y * 0.33, 0.022)
    }
  return fuse(...parts)
}
const notice = () => {
  const roll = dice(77)
  const parts = [
    slab(0, 1.12, 0, 0.62, 0.74, 0.03, 0xf0ead9),
    slab(-0.3, 0, 0, 0.03, 1.86, 0.03, 0x6d6d62),
    slab(0.3, 0, 0, 0.03, 1.86, 0.03, 0x6d6d62),
    slab(0, 1.74, 0.017, 0.42, 0.045, 0.004, 0x55514a),
  ]
  for (const s of both)
    for (let i = 0; i < 11; i++)
      parts.push(
        slab(
          s * 0.13,
          1.17 + i * 0.045,
          0.017,
          0.1 + 0.11 * roll(),
          0.016,
          0.004,
          i % 4 ? 0x8a8376 : 0xa0604c,
        ),
      )
  return fuse(...parts)
}
const chair = () => {
  const wood = 0xc4955a,
    metal = 0x5d6258
  const parts = [0, 1, 2, 3].map((i) => slab(0, 0.43, -0.15 + i * 0.1, 0.4, 0.018, 0.075, wood))
  for (const y of [0.68, 0.79]) parts.push(slab(0, y, -0.25, 0.42, 0.06, 0.016, wood))
  for (const s of both)
    for (const [z, y, Z, Y] of [
      [0.24, 0, -0.26, 0.87],
      [-0.24, 0, 0.18, 0.43],
    ])
      parts.push(
        painted(
          new T.BoxGeometry(0.018, Math.hypot(Y - y, Z - z), 0.018)
            .rotateX(Math.atan2(Z - z, Y - y))
            .translate(s * 0.18, (y + Y) / 2, (z + Z) / 2),
          metal,
        ),
      )
  return fuse(...parts)
}

// Lawns between the hedge and the road, x from the centre line and absolute z.
type Line = [number, number][]
const lawns: Line[] = [
  [
    [9.25, 304.2],
    [8.9, 302.6],
    [6.8, 299.4],
    [3.7, 296.4],
    [1.5, 296.9],
    [1.35, 300.9],
    [-1.45, 300.9],
    [-1.45, 305.8],
    [5.3, 305.8],
    [5.3, 304.2],
  ],
  [
    [-1.95, 305.8],
    [-1.95, 302.4],
    [-7.4, 302.9],
    [-9.3, 303.4],
    [-9.3, 304.2],
    [-5.3, 304.2],
    [-5.3, 305.8],
  ],
]
function turf(line: Line) {
  const g = new T.ExtrudeGeometry(new T.Shape(line.map(([x, z]) => new T.Vector2(x, -z))), {
    depth: 0.045,
    bevelEnabled: false,
  }).rotateX(-Math.PI / 2)
  return fuse(painted(g, 0x6d7c46))
}

function masses() {
  const [t1, t2, t3, t4] = top,
    [w1, w2, w3, w4] = half,
    [f1, f2, f3, f4] = front
  // Body behind the porches, then each tier set in from the one below.
  span(-w4, w4, 0, t4, f2, back)
  span(-w3, w3, t4, t3, f2, back)
  span(-w2, w2, 0, t2, f2, back)
  span(-w1, w1, t2, t1, f1, 317.72)
  for (const s of both) {
    const q = (a: number, b: number) => (s > 0 ? [a, b] : [-b, -a]) as [number, number]
    span(...q(wing, w4), 0, t4, f3, f2)
    span(...q(wing, w3), t4 - 0.05, t3, f3, f2)
    span(...q(porch, w4), 3.96, t4, f4, f3)
    // Slab canopy, carried back along the side of the house.
    span(...q(porch - 0.3, w4 + 0.3), 3.76, 3.96, f4 - 0.3, f3, pale)
    span(...q(w4, w4 + 0.3), 3.76, 3.96, f3, back, pale)
    // Porch floor, breast wall and the block standing forward of it.
    span(...q(porch - 0.2, w4), 0, 0.5, f4, f3)
    span(...q(porch - 0.2, w4), 0.5, 1.38, f4, f4 + 0.47)
    span(...q(5.45, 7.24), 0, 1.38, 305.6, f4)
    span(...q(5.41, 7.28), 1.38, 1.42, 305.56, f4 + 0.5, pale)
    for (const x of [8.68, 7.3, 5.9]) drum(s * x, 1.38, f4 + 0.24, 0.236, 2.38, white, 28)
    // Thin copings, dark along their shadow line.
    const lip = (x: number, X: number, y: number, z: number, Z: number) => {
      span(...q(x, X), y, y + 0.035, z, Z, zinc)
      span(...q(x, X), y + 0.035, y + 0.06, z - 0.015, Z, pale)
    }
    lip(porch - 0.03, w4 + 0.04, t4, f4 - 0.04, f4 + 0.2)
    lip(w4 - 0.2, w4 + 0.04, t4, f4, back)
    lip(wing - 0.03, w3 + 0.04, t3, f3 - 0.04, f3 + 0.2)
    lip(w3 - 0.2, w3 + 0.04, t3, f3, back)
    lip(3.6, w2 + 0.04, t2, f2 - 0.04, f2 + 0.2)
    lip(w2 - 0.2, w2 + 0.04, t2, f2, back)
    lip(0, w1 + 0.04, t1, f1 - 0.04, f1 + 0.2)
    lip(w1 - 0.2, w1 + 0.04, t1, f1, 317.72)
  }
  // Ledge the round windows stand on.
  span(-porch, porch, 0, round.sill - 0.005, 306.72, f2, white)
}
// The garden front, from A47058S, A47057S and a front view in La Construction
// moderne of 3 January 1926. Tiers climb from a low wall with slit windows to a
// broad dark window half hidden by the entrance block.
const crest = (x: number, X: number, y: number, z: number) => {
  span(x, X, y, y + 0.03, z - 0.3, z + 0.03, zinc)
  span(x, X, y + 0.03, y + 0.055, z - 0.3, z + 0.045, pale)
}
// A curtained light let into the wall, with the wall's own depth round it.
function light(x: number, y: number, z: number, w: number, h: number) {
  box(x, y, z - 0.16, w, h, 0.02, iron)
  relief('salon-drape', drape, x, y + 0.02, z - 0.13, (w - 0.03) / 1.02, (h - 0.04) / 2.82, 1, 0xffffff)
}
// Wall from x to X and y to Y with upright openings [centre, foot, width, height].
function pierced(
  x: number,
  X: number,
  y: number,
  Y: number,
  z: number,
  holes: [number, number, number, number][],
) {
  const depth = 0.22
  let from = x
  for (const [c, foot, w, h] of [...holes].sort((a, b) => a[0] - b[0])) {
    span(from, c - w / 2, y, Y, z - depth, z)
    if (foot > y) span(c - w / 2, c + w / 2, y, foot, z - depth, z)
    span(c - w / 2, c + w / 2, foot + h, Y, z - depth, z)
    light(c, foot, z, w, h)
    from = c + w / 2
  }
  span(from, X, y, Y, z - depth, z)
}
const upper = { z: 320.62, top: 6.71, glass: [-2.96, 2.97, 3.0, 6.03] } as const
function gardenSide() {
  const [[w2, z2], [w1, z1], [w0, z0]] = garden
  const slits = [3.8, 4.3, 4.79, 5.29]
  const slab3 = (x: number, X: number, z: number, Z: number) => span(x, X, 3.77, 3.97, z, Z, pale)
  for (const s of both) {
    const q = (a: number, b: number) => (s > 0 ? [a, b] : [-b, -a]) as [number, number]
    // Outer bay. Only the west one has its tall window, as on the plan.
    pierced(...q(w1 - 0.2, w2), 0, 3.78, z2, s < 0 ? [[-6.76, 1.13, 0.7, 2.39]] : [])
    span(...q(w1 - 0.2, w2), 3.95, 5.07, back - 0.2, z2)
    span(...q(w2 - 0.22, w2), 0, 3.78, back - 0.1, z2)
    slab3(...q(w1 - 0.2, w2 + 0.3), back, z2 + 0.3)
    crest(...q(w1 - 0.2, w2 + 0.03), 5.07, z2)
    // Low wall with four slits, its parapet stepping down before the tower.
    pierced(
      ...q(w0 - 0.1, w1),
      0,
      3.04,
      z1,
      slits.map((x) => [s * x, 1.17, 0.253, 1.1]),
    )
    box(s * 4.54, 1.1, z1 + 0.02, 1.96, 0.045, 0.07, pale)
    span(...q(w0 - 0.1, 3.18), 3.0, 3.44, z1 - 0.22, z1)
    crest(...q(w0 - 0.1, 3.2), 3.44, z1)
    span(...q(3.0, 3.18), 3.0, 3.44, upper.z, z1 - 0.2)
    crest(...q(3.18, 4.56), 3.04, z1)
    span(...q(w0 - 0.1, 4.6), 2.86, 2.98, upper.z - 0.1, z1 - 0.2, 0xb9b5a8)
    span(...q(4.55, w1), 3.0, 5.07, upper.z - 0.1, z1)
    slab3(...q(4.25, w1 + 0.3), upper.z, z1 + 0.3)
    crest(...q(4.52, w1 + 0.03), 5.07, z1)
    span(...q(w1 - 0.2, w1), 0, 3.1, z2 - 0.1, z1)
    // Return of the tier behind.
    span(...q(6.0, 6.12), 4.9, upper.top, back - 0.2, upper.z)
  }
  // Upper wall round the broad window.
  const [gx, gX, gy, gY] = upper.glass
  span(-6.12, gx, 2.9, upper.top, back - 0.2, upper.z)
  span(gX, 6.12, 2.9, upper.top, back - 0.2, upper.z)
  span(gx, gX, gY, upper.top, back - 0.2, upper.z)
  crest(-6.15, 6.15, upper.top, upper.z)
  span(-6.1, 6.1, upper.top - 0.06, upper.top + 0.01, back - 0.3, upper.z - 0.2, 0xb9b5a8)
  span(gx, gX, gy, gY, upper.z - 0.42, upper.z - 0.4, 0x4d5557)
  whole('leading', leading, 0, 0, upper.z - 0.37)
  for (const x of [-1.86, 1.96]) box(x, gy, upper.z - 0.36, 0.05, gY - gy, 0.06, 0x8b8f8c)
  // Entrance block: the middle stands forward of its sides in three shallow steps.
  const lines: [number, number, number][] = [
    [0.72, z0, 5.0],
    [1.13, z0 - 0.045, 5.02],
    [1.57, z0 - 0.09, 5.03],
    [w0, z0 - 0.135, 5.05],
  ]
  const { x: dx, w: dw, top: head } = entrance
  let inner = 0
  for (const [x, z, y] of lines) {
    for (const s of both) {
      const q = (a: number, b: number) => (s > 0 ? [a, b] : [-b, -a]) as [number, number]
      if (inner) span(...q(inner, x), 0, y, z - 0.5, z)
      else {
        span(...q(s > 0 ? dx + dw / 2 : -(dx - dw / 2), x), 0, head, z - 0.5, z)
        span(...q(0, x), head, y, z - 0.5, z)
      }
      crest(...q(inner - 0.02, x + (x === w0 ? 0.03 : 0)), y, z)
    }
    inner = x
  }
  span(-w0, w0, 4.95, 5.0, upper.z, z0 - 0.4, 0xb9b5a8)
  for (const s of both)
    span(
      ...((s > 0 ? [w0 - 0.15, w0] : [-w0, 0.15 - w0]) as [number, number]),
      2.9,
      5.0,
      upper.z,
      z0 - 0.4,
    )
  whole('gate', gate, dx, 0.02, z0 - 0.3)
  box(dx, 0, z0 - 0.42, dw, head, 0.02, 0x15191c)
  whole('embrace', embrace, 0, 2.66, z0 + 0.004)
  whole('entree', entree, 0.01, 2.46, z0 + 0.006)
  for (const s of both) whole('bracket', bracket, s * 1.4, 1.78, z0 - 0.06)
  span(-2.4, 2.4, -0.3, 0.004, z0 - 0.5, z0 + 2.45, 0xc9c3b4)
}
const entrance = { x: -0.055, w: 1.37, top: 2.43 }
// Alabaster lamp with a gilt comb above and a gilt tassel below.
const bracket = () =>
  fuse(
    slab(0, 0.1, 0.1, 0.27, 0.5, 0.2, 0xf4efe2),
    slab(0, 0.6, 0.1, 0.21, 0.025, 0.15, 0xe6dcc4),
    ...[-2, -1, 0, 1, 2].map((i) =>
      slab(i * 0.032, 0.6, 0.12, 0.022, 0.085 - 0.01 * Math.abs(i), 0.08, 0xb99a5c),
    ),
    ...[0, 1, 2].map((i) =>
      painted(
        new T.CylinderGeometry(0.075 - 0.018 * i, 0.06 - 0.02 * i, 0.034, 10).translate(
          0,
          0.082 - 0.034 * i,
          0.1,
        ),
        0xa8854a,
      ),
    ),
  )
// Curved strip of wrought iron lying in the plane of the door.
function scroll(points: [number, number][], w: number, z: number, tone: number, d = 0.018) {
  const n = points.length,
    p: number[] = [],
    index: number[] = []
  points.forEach(([x, y], i) => {
    const [a, b] = points[Math.max(0, i - 1)],
      [c, e] = points[Math.min(n - 1, i + 1)]
    const l = Math.hypot(c - a, e - b) || 1,
      u = ((e - b) / l) * (w / 2),
      v = ((c - a) / l) * (w / 2)
    p.push(x - u, y + v, z, x, y, z + d, x + u, y - v, z)
    if (!i) return
    const k = i * 3
    index.push(k - 3, k - 2, k, k, k - 2, k + 1, k - 2, k - 1, k + 1, k + 1, k - 1, k + 2)
  })
  // Both windings, since mirrored scrolls turn over.
  for (let i = 0, m = index.length; i < m; i += 3) index.push(index[i], index[i + 2], index[i + 1])
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(index)
  g.setAttribute(
    'normal',
    new T.Float32BufferAttribute(
      p.map((_, i) => (i % 3 === 2 ? 1 : 0)),
      3,
    ),
  )
  return painted(g, tone)
}
const spiral = (x: number, y: number, r: number, turns: number, from: number, way: number) =>
  Array.from(
    { length: Math.round(turns * 22) + 1 },
    (_, i, a = i / Math.round(turns * 22)): [number, number] => {
      const q = r * (1 - 0.86 * a),
        t = from + way * a * turns * 2 * Math.PI
      return [x + q * Math.cos(t), y + q * Math.sin(t)]
    },
  )
// Two leaves. Each repeats three times a great scroll over two small ones, with
// gilt buds between, as far as the plates show it.
function gate() {
  const parts: T.BufferGeometry[] = [],
    W = entrance.w,
    H = entrance.top - 0.02,
    steel = 0x5b5c58
  for (const s of both) {
    const c = (s * W) / 4,
      w = W / 2 - 0.02
    for (const x of [c - w / 2 + 0.03, c + w / 2 - 0.03])
      parts.push(slab(x, 0, 0, 0.06, H, 0.05, 0x2b2c2b))
    parts.push(slab(c, 0, 0, w, 0.2, 0.05, 0x2b2c2b), slab(c, H - 0.07, 0, w, 0.07, 0.05, 0x2b2c2b))
    for (let k = 0; k < 3; k++) {
      const y = 0.22 + k * 0.715,
        out = c + s * 0.1,
        near = c - s * 0.14
      parts.push(
        scroll(
          spiral(near + s * 0.03, y + 0.49, 0.155, 1.6, s > 0 ? Math.PI : 0, -s),
          0.022,
          0.012,
          steel,
        ),
        scroll(spiral(out + s * 0.03, y + 0.36, 0.1, 1.5, s > 0 ? 0 : Math.PI, s), 0.018, 0.012, steel),
        scroll(spiral(near, y + 0.13, 0.125, 1.5, s > 0 ? Math.PI : 0, s), 0.02, 0.012, steel),
        scroll(
          spiral(out + s * 0.05, y + 0.11, 0.085, 1.4, s > 0 ? 0 : Math.PI, -s),
          0.018,
          0.012,
          steel,
        ),
        scroll(
          Array.from({ length: 13 }, (_, i): [number, number] => [
            c - s * 0.26 + s * 0.52 * (i / 12),
            y + 0.27 + 0.05 * Math.sin((i / 12) * 2 * Math.PI),
          ]),
          0.018,
          0.012,
          steel,
        ),
      )
      for (const [x, v] of [
        [out + s * 0.03, y + 0.5],
        [out + s * 0.05, y + 0.225],
      ])
        for (const [i, r] of [0.028, 0.02].entries())
          parts.push(
            painted(
              new T.SphereGeometry(r, 8, 6).scale(1.2, 0.8, 0.6).translate(x, v + i * 0.026, 0.02),
              0xb8a274,
            ),
          )
    }
  }
  return fuse(...parts)
}
// Curving lead lines at the ends of the broad window, where they can be read.
function leading() {
  const parts: T.BufferGeometry[] = []
  for (const s of both)
    for (const [x, y, r] of [
      [2.05, 5.5, 0.62],
      [2.75, 4.9, 0.7],
      [2.1, 4.3, 0.6],
      [2.8, 3.7, 0.66],
    ]) {
      parts.push(
        scroll(
          spiral(s * x, y, r, 0.42, s > 0 ? 1.9 : 1.24, s).map(([a, b]) => [
            clamp(a, s > 0 ? 1.99 : -2.95, s > 0 ? 2.95 : -1.99),
            clamp(b, 3.02, 6.01),
          ]),
          0.013,
          0,
          0xb9bbb0,
          0.004,
        ),
      )
    }
  return fuse(...parts)
}
const embrace = () => lifted([lift('embrace', 0, 0, 1.24, 1.9)])
const entree = () => lifted([lift('entree', 0, 0, 0.56, 0.125)])
function flank(s: number) {
  // Local x runs north on the avenue side. The door is the middle bay.
  group(s * half[3], 0, 314.84, s * -90, () => {
    for (const x of [-2.49, 2.49]) {
      box(x, 0.5, 0.012, 1.3, 3.0, 0.02, iron)
      whole('drape', drape, x, 0.56, 0.03)
      for (const q of [-0.53, 0.53]) box(x + q, 0.5, 0.04, 0.05, 3, 0.05, iron)
      for (const y of [2.28, 3.42]) box(x, y, 0.04, 1.1, 0.05, 0.05, iron)
      for (const q of [-0.72, 0.72]) box(x + q, 0.4, 0.035, 0.16, 3.36, 0.07, pale)
      box(x, 0.34, 0.12, 1.6, 0.12, 0.28, pale)
      whole('balconet', balconet, x, 0.46, 0.24)
    }
    box(0, 0.38, 0.012, 1.24, 3.1, 0.02, 0x17191c)
    if (s > 0) whole('door', door, 0, 0.4, 0.03)
    else whole('drape', drape, 0, 0.5, 0.03)
    for (const q of [-0.7, 0.7]) box(q, 0.38, 0.045, 0.16, 3.38, 0.09, pale)
    if (s < 0) return
    box(0, 0, 0.55, 2.0, 0.38, 1.1, white)
    box(0, 0, 0.72, 2.6, 0.25, 1.44, white)
    box(0, 0, 0.88, 3.1, 0.125, 1.76, white)
  })
}
function forecourt() {
  hedge(0, 0, 306.24, 10.5, 0.82, 0.74)
  for (const s of both) {
    hedge(s * 7.3, 0, 304.85, 4, 0.96, 0.8)
    hedge(s * 5.42, 0, 305.6, 0.6, 0.86, 1.1)
    hedge(s * 9.05, 0, 306.0, 0.62, 0.92, 1.5)
  }
  lawns.forEach((line, i) => {
    whole('lawn' + i, () => turf(line), 0, 0, 0)
    turfed(line, () => 0.045)
    // Low wire edging on short pins.
    line.forEach(([x, z], k) => {
      const [X, Z] = line[(k + 1) % line.length]
      if (Math.max(z, Z) > 304.3) return
      const n = Math.max(1, Math.round(Math.hypot(X - x, Z - z) / 1.35))
      beam(x, 0.27, z, X, 0.27, Z, 0.014, 0.014, 0x6f7064)
      for (let j = 0; j < n; j++)
        box(x + ((X - x) * j) / n, 0, z + ((Z - z) * j) / n, 0.014, 0.28, 0.014, 0x6f7064)
    })
  })
  for (const [x, z, a] of [
    [7.03, 303.9, 180],
    [8.9, 303.7, 118],
    [-8.2, 303.9, 180],
    [-9.4, 304.2, 205],
  ])
    whole('notice', notice, x, 0, z, a)
  for (const [x, z, a] of [
    [11.3, 310.2, 100],
    [10.9, 311.3, 60],
    [12.1, 311.4, -80],
    [11.6, 309.2, 160],
    [12.4, 318.2, 80],
    [12.5, 319.1, 95],
  ])
    whole('chair', chair, x, 0, z, a)
}

export function collectionneur(_: Place) {
  // From here x is measured from the centre line and z is that of the fit.
  group(0, 0, -salon.z, 0, () => {
    finish('plaster', () => {
      masses()
      for (const s of both) flank(s)
      gardenSide()
    })
    group(0, 0, round.z, 180, () => {
      whole('rotunda', rotunda, 0, 0, 0)
      whole('strips', strips, 0, 0, 0)
      for (const k of [0, 1, 2]) whole('frieze' + k, () => panel(k), 0, 0, 0)
      for (const a of [-round.turn, 0, round.turn]) {
        whole('curtain', glazing, 0, 0, 0, a)
        whole('sash', sashes, 0, 0, 0, a)
      }
    })
    for (const s of both)
      whole('painting' + s, () => painting(41 + s), s * 7.18, 0, front[2] - 0.02, 180)
    whole('sign', sign, -0.1, 10.52, 311.5, 180)
    whole('sign', sign, half[0] - 0.12, 10.52, 314.4, -90)
    const { x, z, w, d, h } = salon.group
    finish('stone', () => {
      box(x, 0, z + d / 2, w, h - 0.13, d, white)
      box(x, h - 0.13, z + d / 2, w + 0.01, 0.13, d + 0.01, pale)
    })
    whole('janniot', janniot, x, h, z + d / 2, 180)
    forecourt()
  })
}
