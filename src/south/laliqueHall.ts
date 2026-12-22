// The hall of René Lalique's pavilion, its two wings and the great glass vase,
// after A46182S. Local frame: origin on the floor in the middle of the hall,
// x to the right of somebody facing the pavilion, z toward the entrance.
import * as T from 'three'
import { both, finish, group, relief } from '../kit.ts'
import { clamp, ease, fuse, painted, sheet, slab, type V3 } from '../southKit.ts'
import { surface } from './cathedralGlass.ts'
import { bar } from './diamantaires.ts'
import { lalique, laliqueInside } from './gardenPavilionSites.ts'
import {
  ceilingBoss,
  ceilingField,
  front,
  ceilingPanes,
  ceilingWeb,
  carved,
  half,
  plaster,
  wallPaint,
} from './laliqueCeiling.ts'
import { horse, lowerSprig, spray, upperSprig } from './laliquePress.ts'
import { cloud, mix, shade } from './plumet.ts'

const { opening, block: base } = laliqueInside
const wing = lalique.wing
// The wings end here, at the inner face of their doors.
const end = lalique.half + wing.out - 0.3
const room = wing.depth / 2 - 0.3
const low = 3.42

export const put = (
  key: string,
  make: () => T.BufferGeometry,
  x = 0,
  y = 0,
  z = 0,
  bearing = 0,
  tone = 0xffffff,
) => relief('pavillon-' + key, make, x, y, z, 1, 1, 1, tone, bearing)
export const named = (name: string, g: T.BufferGeometry) => {
  g.name = name
  return g
}
// Clear glass that only adds its gleam.
export function clear(list: [x: number, y: number, z: number, w: number, h: number, turn?: number][]) {
  const g = fuse(
    ...list.map(([x, y, z, w, h, turn = 0]) =>
      painted(new T.PlaneGeometry(w, h).rotateY(turn).translate(x, y + h / 2, z), 0xdfe6e4),
    ),
  )
  const far = Array.from({ length: 2 * g.attributes.position.count }, (_, i) => (i % 2 ? -99 : 0))
  g.setAttribute('uv', new T.Float32BufferAttribute(far, 2))
  return named(surface, g)
}

// ---------------------------------------------------------- leaves of glass
const iron = 0x2a2c2b
// A door leaf or window light: dark iron round strips of pressed glass, each
// crossing marked with a rosette, and clear panes between them. EAL 21 shows
// the strips square on, A46182S from inside.
export function leaf(w: number, h: number, across: number, up: number, rim = 0.055, foot = rim) {
  const parts: T.BufferGeometry[] = [
    slab(0, 0, 0, w, foot, 0.05, iron),
    slab(0, h - rim, 0, w, rim, 0.05, iron),
    ...both.map((s) => slab(s * (w / 2 - rim / 2), foot, 0, rim, h - foot - rim, 0.05, iron)),
  ]
  const tile = 0.075
  const [x0, x1, y0, y1] = [
    -w / 2 + rim + tile / 2,
    w / 2 - rim - tile / 2,
    foot + tile / 2,
    h - rim - tile / 2,
  ]
  const px = (i: number) => x0 + ((x1 - x0) * i) / across,
    py = (j: number) => y0 + ((y1 - y0) * j) / up
  const glass = (x: number, y: number) => mix(0xb3ae9c, 0xe9e4d2, cloud(x * 23 + 3, y * 23))
  // Half petals fan out from both ends of every strip.
  const strip = (a: Point, b: Point) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]],
      l = Math.hypot(dx, dy) - tile,
      n = Math.max(2, Math.round(l / 0.1))
    for (const f of both)
      for (let k = 0; k < n; k++) {
        const t = (tile / 2 + ((k + 0.5) / n) * l) / Math.hypot(dx, dy)
        const [cx, cy] = [a[0] + dx * t, a[1] + dy * t]
        const long = l / n - 0.008
        const g = new T.SphereGeometry(0.5, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2)
          .rotateX(Math.PI / 2)
          .scale(dx ? long : tile * 0.92, dx ? tile * 0.92 : long, 0.045 * f)
          .translate(cx, cy, 0.008 * f)
        if (f < 0) flip(g)
        parts.push(painted(g, (x, y) => glass(x, y)))
      }
    parts.push(
      slab(
        (a[0] + b[0]) / 2,
        Math.min(a[1], b[1]) - (dx ? tile / 2 : 0),
        0,
        dx ? Math.abs(dx) : tile,
        dx ? tile : Math.abs(dy),
        0.018,
        0x8f8b7b,
      ),
    )
  }
  for (let j = 0; j <= up; j++)
    for (let i = 0; i <= across; i++) {
      if (i < across) strip([px(i), py(j)], [px(i + 1), py(j)])
      if (j < up) strip([px(i), py(j)], [px(i), py(j + 1)])
      for (const f of both) {
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2
          const g = new T.SphereGeometry(0.5, 5, 3)
            .scale(0.013, 0.027, 0.014)
            .translate(0, 0.021, 0.014 * f)
            .rotateZ(a)
            .translate(px(i), py(j), 0)
          parts.push(painted(g, glass(k * 0.3 + i, j)))
        }
        parts.push(
          painted(new T.SphereGeometry(0.009, 6, 4).translate(px(i), py(j), 0.016 * f), 0x7d786a),
        )
      }
    }
  return named('glazed tiles', fuse(...parts))
}
const flip = (g: T.BufferGeometry) => {
  const index = g.index!
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i)
    index.setX(i, index.getX(i + 1))
    index.setX(i + 1, a)
  }
  const n = g.attributes.normal
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i))
  return g
}
type Point = [number, number]

// ---------------------------------------------------------------- the vase
// Radius at each height above its block, from the outline in the plate.
const R = {
  foot: [
    [0.355, 0],
    [0.313, 0.144],
  ],
  // Leaf panels in two rows of 24.
  lower: [
    [0.298, 0.15],
    [0.385, 0.34],
    [0.45, 0.5],
    [0.48, 0.627],
  ],
  upper: [
    [0.468, 0.627],
    [0.502, 0.76],
    [0.516, 0.88],
    [0.516, 1.0],
  ],
  horses: [
    [0.503, 1.004],
    [0.498, 1.14],
    [0.468, 1.32],
    [0.418, 1.48],
    [0.36, 1.578],
  ],
  // Reeded panels, then four plain rings that stand inside each other.
  reeds: [
    [0.338, 1.584],
    [0.302, 1.7],
    [0.247, 1.844],
  ],
  a: [
    [0.212, 1.852],
    [0.18, 1.98],
    [0.155, 2.104],
  ],
  b: [
    [0.143, 2.11],
    [0.123, 2.314],
  ],
  c: [
    [0.112, 2.32],
    [0.078, 2.514],
  ],
  neck: [
    [0.066, 2.52],
    [0.066, 2.644],
  ],
} satisfies Record<string, Point[]>
const along = (line: readonly (readonly number[])[]) => {
  const [y0, y1] = [line[0][1], line[line.length - 1][1]]
  const curve = new T.CatmullRomCurve3(
    line.map(([r, y]) => new T.Vector3(r, y, 0)),
    false,
    'centripetal',
  )
  const table = curve.getPoints(80)
  return {
    y0,
    y1,
    r: (y: number) => {
      const i = table.findIndex((p) => p.y >= y - 1e-6)
      if (i <= 0) return table[i < 0 ? 80 : 0].x
      const [p, q] = [table[i - 1], table[i]]
      return p.x + ((q.x - p.x) * (y - p.y)) / (q.y - p.y || 1)
    },
  }
}
const frost = (deep: number) => mix(0xa19d8b, 0xf6f1de, ease(0, 1, deep))
// A ring of moulded panels. `rise` gives the relief from 0 to 1 at a place in a
// panel, both ways from 0 to 1. Panels are flat between the bars.
function ring(
  line: Point[],
  sides: number,
  nu: number,
  nv: number,
  rise: (u: number, v: number, k: number) => number,
  depth: number,
  tone = (h: number) => h,
  count = sides,
) {
  const { y0, y1, r } = along(line)
  const parts: T.BufferGeometry[] = []
  const step = (Math.PI * 2) / sides
  for (let k = 0; k < count; k++) {
    const [a, b] = [k * step, (k + 1) * step]
    const mid = (a + b) / 2
    // The relief also sets the tone: pressed glass is dark in its hollows.
    const deep: number[] = []
    let i = 0
    const g = sheet(
      nu,
      nv,
      (u, v) => {
        const y = y0 + (y1 - y0) * v,
          q = r(y)
        // Panels meet under the bars, so their relief ends there.
        const h = rise(u, v, k) * ease(0, 0.02, Math.min(u, 1 - u))
        deep.push(tone(rise(u, v, k)))
        const x = q * (Math.sin(a) + (Math.sin(b) - Math.sin(a)) * u) + h * depth * Math.sin(mid),
          z = q * (Math.cos(a) + (Math.cos(b) - Math.cos(a)) * u) + h * depth * Math.cos(mid)
        return [x, y, z]
      },
      () => frost(deep[i++]),
    )
    parts.push(g)
  }
  return parts
}
// The scalloped lip in which one ring sits on the next.
function lip(r: number, y: number, n: number, out = 0.028) {
  return sheet(
    n * 8,
    5,
    (u, v) => {
      const a = u * Math.PI * 2
      const wave = Math.abs(Math.sin((n * a) / 2)) ** 0.7
      const t = v * Math.PI
      const q = r - 0.012 + (0.012 + out * (0.35 + 0.65 * wave)) * Math.sin(t)
      return [q * Math.sin(a), y + 0.008 * Math.cos(t) - 0.016 * wave * Math.sin(t), q * Math.cos(a)]
    },
    (x, _y, z) => frost(0.38 + 0.34 * ease(r, r + out, Math.hypot(x, z))),
    true,
  )
}
// The finely pressed rings repeat round the vase, so each panel is made once: a
// sprig for either lower ring, and one pair of horses.
// The raised parts gather light and the grooves lose it.
const gathered = (h: number) => 0.04 + 0.44 * ease(0.14, 0.4, h) + 0.14 * ease(0.5, 0.95, h)
const pressed = gathered
export const lowerPanel = () =>
  named('glazed press', fuse(...ring(R.lower as Point[], 24, 28, 190, lowerSprig, 0.012, pressed, 1)))
export const upperPanel = () =>
  named('glazed press', fuse(...ring(R.upper as Point[], 24, 28, 160, upperSprig, 0.013, pressed, 1)))
export function horsePair() {
  // A double moulding frames each panel.
  const frame = (u: number, v: number) => {
    const d = Math.min(Math.min(u, 1 - u) * 0.6, Math.min(v, 1 - v))
    return 0.62 * ease(0.034, 0.029, d) - 0.3 * Math.exp(-(((d - 0.017) / 0.0035) ** 2))
  }
  return named(
    'glazed press',
    fuse(
      ...ring(
        R.horses as Point[],
        8,
        170,
        270,
        (u, v, k) => Math.max(frame(u, v), horse((k % 2 ? 1 - u : u) * 1.12 - 0.06, v * 1.08 - 0.04)),
        0.018,
        gathered,
        2,
      ),
    ),
  )
}
export function vaseGlass() {
  const parts = [
    ...ring(R.foot as Point[], 8, 2, 4, () => 0.25, 0),
    ...ring(
      R.reeds as Point[],
      8,
      60,
      100,
      (u, v) => spray(u, v),
      0.008,
      (h) => 0.35 + 0.5 * h,
    ),
    ...ring(R.a as Point[], 8, 16, 4, (u) => 0.3 + 0.3 * Math.abs(Math.sin(u * Math.PI * 4)), 0.006),
    ...ring(R.b as Point[], 8, 12, 3, (u) => 0.3 + 0.3 * Math.abs(Math.sin(u * Math.PI * 3)), 0.005),
    ...ring(R.c as Point[], 8, 8, 3, (u) => 0.3 + 0.3 * Math.abs(Math.sin(u * Math.PI * 2)), 0.004),
    ...ring(R.neck as Point[], 12, 4, 2, (u) => 0.4 + 0.5 * Math.sin(u * Math.PI), 0.008),
    lip(0.498, 0.63, 24),
    lip(0.53, 1.0, 24, 0.024),
    lip(0.36, 1.582, 24, 0.022),
    lip(0.248, 1.85, 16, 0.02),
    lip(0.156, 2.108, 16, 0.02),
    lip(0.123, 2.318, 12, 0.02),
    lip(0.078, 2.518, 12, 0.026),
    lip(0.07, 2.65, 12, 0.026),
  ]
  // Shelves behind the lips, on which the panels stand.
  for (const [y, inner, outer] of [
    [1.0, 0.43, 0.525],
    [1.582, 0.29, 0.355],
    [1.85, 0.18, 0.245],
    [2.108, 0.12, 0.152],
    [2.318, 0.09, 0.12],
  ])
    parts.push(
      painted(new T.RingGeometry(inner, outer, 48).rotateX(-Math.PI / 2).translate(0, y, 0), frost(0.3)),
    )
  // The stopper: a bud of overlapping petals.
  for (let row = 0; row < 3; row++)
    for (let k = 0; k < 8; k++) {
      const a = ((k + (row % 2) / 2) / 8) * Math.PI * 2
      parts.push(
        painted(
          new T.SphereGeometry(1, 8, 6)
            .scale(0.032, 0.062, 0.014)
            .rotateX(0.62 - 0.35 * row)
            .translate(0, 2.7 + 0.034 * row, 0.064 - 0.016 * row)
            .rotateY(a),
          frost(0.8),
        ),
      )
    }
  parts.push(painted(new T.SphereGeometry(0.036, 12, 8).translate(0, 2.76, 0), frost(0.9)))
  return named('glazed press', fuse(...parts))
}
// Silvered bars that hold the panels, with a small stud at every joint.
export function vaseMetal() {
  const silver = 0xd2cfc2
  const parts: T.BufferGeometry[] = []
  const at = (r: number, y: number, a: number): V3 => [r * Math.sin(a), y, r * Math.cos(a)]
  const hold = (line: Point[], sides: number, w: number) => {
    const { y0, y1, r } = along(line)
    const n = 8
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2
      for (let j = 0; j < n; j++) {
        const [p, q] = [y0 + ((y1 - y0) * j) / n, y0 + ((y1 - y0) * (j + 1)) / n]
        parts.push(bar(at(r(p) + 0.007, p, a), at(r(q) + 0.007, q, a), w, silver, w))
      }
      for (const y of [y0, y1])
        parts.push(
          painted(new T.SphereGeometry(w * 0.9, 6, 4).translate(...at(r(y) + 0.008, y, a)), silver),
        )
    }
  }
  const hoop = (r: number, y: number, w = 0.007) =>
    parts.push(painted(new T.TorusGeometry(r, w, 5, 72).rotateX(Math.PI / 2).translate(0, y, 0), silver))
  hold(R.foot as Point[], 8, 0.011)
  hold(R.lower as Point[], 24, 0.007)
  hold(R.upper as Point[], 24, 0.007)
  hold(R.horses as Point[], 8, 0.008)
  hold(R.reeds as Point[], 8, 0.007)
  hold(R.a as Point[], 8, 0.008)
  hold(R.b as Point[], 8, 0.007)
  hold(R.c as Point[], 8, 0.006)
  hoop(0.357, 0.006, 0.009)
  hoop(0.314, 0.146)
  hoop(0.484, 0.627)
  hoop(0.518, 1.003)
  hoop(0.362, 1.58)
  hoop(0.249, 1.848, 0.005)
  return named('cast silver', fuse(...parts))
}

// ---------------------------------------------------------- floor and walls
const stone = 0xd6ceba
function flags() {
  const tone = (x: number, _y: number, z: number) => {
    return shade(stone, 0.95 + 0.04 * (cloud(x * 5, z * 5) - 0.5))
  }
  const field = (x0: number, x1: number, z0: number, z1: number) =>
    sheet(
      Math.round((x1 - x0) * 8),
      Math.round((z1 - z0) * 8),
      (u, v) => [x0 + (x1 - x0) * u, 0.006, z1 + (z0 - z1) * v],
      tone,
    )
  const parts = [
    field(-half - 0.02, half + 0.02, -half - 0.02, half - 0.02),
    ...both.map((s) => field(Math.min(s * half, s * end), Math.max(s * half, s * end), -room, room)),
    // Through to the dining room.
    field(-opening.back, opening.back, -5.05, -half),
  ]
  // A paler square round the block, and a line of pressed tiles round that.
  parts.push(slab(0, 0.004, 0, 1.52, 0.012, 1.52, 0xc9bfa8))
  const ring = 1.09
  for (let k = 0; k < 4; k++)
    for (let i = 0; i < 27; i++) {
      const t = -ring + ((i + 0.5) / 27) * 2 * ring
      const g = slab(t, 0.004, ring, 0.066, 0.008, 0.075, i % 2 ? 0xaeb0a2 : 0x8e9285)
      parts.push(g.rotateY((k * Math.PI) / 2))
    }
  return named('glazed floor', fuse(...parts))
}
// Inner faces of the walls. They stand clear of the shell, so nothing flickers.
function walls() {
  const parts: T.BufferGeometry[] = []
  const paint = (x: number, y: number, z: number) =>
    shade(wallPaint(x, y, z), 0.97 + 0.03 * ease(0, 0.4, y))
  const face = (x0: number, x1: number, y0: number, y1: number, z = half) =>
    sheet(
      Math.max(1, Math.round((x1 - x0) * 3)),
      Math.max(1, Math.round((y1 - y0) * 3)),
      (u, v) => [x1 + (x0 - x1) * u, y0 + (y1 - y0) * v, z],
      paint,
    )
  const pierced = (o: number, head: number, turn: number) => {
    for (const g of [face(-half, -o, 0, 5.75), face(o, half, 0, 5.75), face(-o, o, head, 5.75)])
      parts.push(g.rotateY(turn))
  }
  for (const s of both) pierced(opening.side, opening.head, (s * Math.PI) / 2)
  pierced(opening.back, opening.tall, Math.PI)
  // The entrance wall, a little nearer, round its glazed front.
  const { door } = lalique,
    lintel = door.top - lalique.floor
  parts.push(
    face(-half, -door.half, 0, 5.75, front),
    face(door.half, half, 0, 5.75, front),
    face(-door.half, door.half, lintel, 5.75, front),
  )
  // Its jambs and head, back to the iron frame.
  const deep = half + 0.3 - front
  parts.push(
    slab(0, lintel - 0.004, front + deep / 2, 2 * door.half + 0.04, 0.02, deep, plaster),
    ...both.map((s) => slab(s * (door.half + 0.006), 0, front + deep / 2, 0.02, lintel, deep, plaster)),
  )
  // Jambs and heads of the three openings.
  const reveal = (o: number, head: number, deep: number, turn: number) => {
    const at = half + deep / 2
    for (const g of [
      slab(0, head - 0.01, at, 2 * o + 0.02, 0.02, deep, plaster),
      ...both.map((s) => slab(s * (o - 0.005), 0, at, 0.02, head, deep, plaster)),
    ])
      parts.push(g.rotateY(turn))
  }
  for (const s of both) reveal(opening.side, opening.head, 0.42, (s * Math.PI) / 2)
  reveal(opening.back, opening.tall, 0.42, Math.PI)
  return named('indoors walls', fuse(...parts))
}
// One wing, seen toward its doors: side walls, a low ceiling, and three doors
// under a header. `open` leaves the middle one for a leaf standing open.
function wingRoom() {
  const parts: T.BufferGeometry[] = []
  const paint = (x: number, y: number, z: number) =>
    shade(mix(0xcdbd98, 0xd8c9a6, cloud((x + z) * 0.6, y * 0.5)), 0.96)
  const [a, b] = [lalique.half + 0.02, end]
  for (const s of both)
    parts.push(
      sheet(8, 9, (u, v) => [s > 0 ? a + (b - a) * (1 - u) : a + (b - a) * u, low * v, s * room], paint),
    )
  parts.push(
    sheet(10, 14, (u, v) => [a + (b - a) * u, low, -room + 2 * room * v], shade(0xd8c9a6, 0.92)),
  )
  // Round the opening to the hall, on this side of its wall.
  const o = opening.side
  parts.push(slab(a - 0.005, opening.head, 0, 0.03, low - opening.head, 2 * room, paint))
  for (const s of both)
    parts.push(slab(a - 0.005, 0, (s * (o + room)) / 2, 0.03, opening.head, room - o, paint))
  // Wall round the doors.
  const w = 1.04,
    p = laliqueInside.leaf.pitch,
    h = laliqueInside.leaf.head
  parts.push(slab(b + 0.06, h, 0, 0.12, low - h, 2 * room, paint))
  for (const z of [-0.5 * p, 0.5 * p]) parts.push(slab(b + 0.06, 0, z, 0.12, h, p - w, paint))
  for (const s of both)
    parts.push(slab(b + 0.06, 0, s * (room + p + w / 2) * 0.5, 0.12, h, room - p - w / 2, paint))
  // Mat before the doors.
  parts.push(slab(b - 0.75, 0.007, 0.1, 0.42, 0.012, 1.3, 0xb7ad97))
  return fuse(...parts)
}
// Satin hangings on a silvered pole, from both ends of an opening.
function curtain(o: number, high: number, wide = 0.74) {
  const parts: T.BufferGeometry[] = []
  for (const s of both)
    for (const back of [false, true])
      parts.push(
        sheet(
          96,
          24,
          (u, v) => {
            const y = 0.02 + (high - 0.02) * v
            // Four deep folds gathered at the hooks, fuller toward the hem.
            const f = u * 4.5 * Math.PI * 2
            const full = 0.035 + 0.05 * (1 - v) ** 0.6
            const x = o - 0.03 - wide * u + 0.018 * Math.sin(f * 2 + 3 * v) * (1 - v)
            const pinch = 1 - 0.35 * Math.exp(-((1 - v) / 0.05))
            return [
              s * x,
              y - 0.02 * Math.cos(f) * Math.exp(-(1 - v) / 0.04),
              pinch * full * (Math.sin(f + 0.5 * Math.sin(3 * v)) + 0.22 * Math.sin(2.3 * f + 2 * v)),
            ]
          },
          (x, y, z) =>
            mix(
              mix(0xc99c58, 0xf0cb88, ease(-0.07, 0.03, z)),
              0xffe9b8,
              ease(0.02, 0.09, z) * (0.6 + 0.4 * cloud(x * 9, y * 1.5)),
            ),
          s > 0 === back,
        ),
      )
  for (let k = 0; k < 6; k++)
    for (const s of both)
      parts.push(
        painted(
          new T.TorusGeometry(0.022, 0.0035, 4, 12)
            .rotateY(Math.PI / 2)
            .translate(s * (o - 0.05 - (wide * k) / 5.2), high + 0.035, 0),
          0xb9b3a0,
        ),
      )
  parts.push(
    painted(
      new T.CylinderGeometry(0.017, 0.017, 2 * o, 12).rotateZ(Math.PI / 2).translate(0, high + 0.045, 0),
      0xb9b3a0,
    ),
  )
  return named('glazed satin', fuse(...parts))
}
// A flower of pressed glass that hangs close under the ceiling of a wing.
function pendant() {
  const parts: T.BufferGeometry[] = []
  // Broad petals that open upward from a bud, each with a raised rib and rim.
  for (let k = 0; k < 6; k++)
    for (const inner of [false, true])
      for (const back of [false, true]) {
        const petal = sheet(
          14,
          20,
          (u, v) => {
            const t = (u - 0.5) * 2
            const w = (inner ? 0.14 : 0.22) * Math.sin(Math.PI * (0.06 + 0.7 * v)) ** 0.75
            const out = (inner ? 0.02 : 0.03) + (inner ? 0.17 : 0.34) * v ** 1.7
            return [t * w, -0.7 + 0.66 * v, out - 0.09 * t * t * v + 0.008 * Math.cos(t * 12)]
          },
          (_x, y, z) =>
            mix(0xc3c2b2, 0xfbf6e6, ease(-0.68, -0.2, y) * (0.75 + 0.25 * cloud(y * 9, z * 9))),
          back,
        )
        parts.push(petal.rotateY(((k + (inner ? 0.5 : 0)) / 6) * Math.PI * 2))
      }
  parts.push(
    painted(new T.SphereGeometry(0.045, 14, 10).scale(1, 1.3, 1).translate(0, -0.68, 0), 0xe9e5d6),
  )
  return named('glazed petals', fuse(...parts))
}
// Glass case on a dark plinth against the wall of a wing. A46182S shows the end
// of one. What it held cannot be seen, so it stands empty.
function showcase() {
  const [w, d, foot, head] = [1.9, 0.45, 0.3, 1.95]
  const parts = [
    slab(0, 0, 0, w, foot, d, 0x35322c),
    slab(0, foot, 0, w - 0.02, 0.02, d - 0.02, 0xd8cfb8),
    slab(0, head, 0, w, 0.03, d, 0x9f9c90),
    slab(0, foot, -d / 2 + 0.012, w - 0.03, head - foot, 0.012, 0xcabf9f),
  ]
  for (const x of both)
    for (const z of both)
      parts.push(slab(x * (w / 2 - 0.01), foot, z * (d / 2 - 0.01), 0.02, head - foot, 0.02, 0x9f9c90))
  return named('glazed case', fuse(...parts))
}
// The chair in the corner: pale wood with a woven back, plain as far as it can be seen.
function hallChair() {
  const wood = 0xcfc4a8
  return fuse(
    slab(0, 0.42, 0, 0.45, 0.05, 0.43, wood),
    ...both.flatMap((s) => [
      slab(s * 0.2, 0, 0.19, 0.036, 0.42, 0.036, wood),
      slab(s * 0.2, 0, -0.195, 0.036, 0.86, 0.036, wood),
    ]),
    slab(0, 0.6, -0.195, 0.38, 0.25, 0.026, (x, y) =>
      Math.sin(x * 90) * Math.sin(y * 90) > 0 ? 0xbdb08e : wood,
    ),
  )
}

// The block under the vase: polished stone, clouded and flecked as in A46182S.
function block() {
  const [b, h] = [base / 2, 0.333]
  const tone = (x: number, y: number, z: number) => {
    const bed = cloud((x + z) * 5 + 3, y * 11 + (x - z) * 2)
    const fleck = cloud((x - z) * 41 + 9, y * 47 + (x + z) * 17)
    return mix(0xa8967a, 0xddd0b2, clamp(0.55 * bed + 0.75 * fleck - 0.12))
  }
  const face = (at: (u: number, v: number) => V3) => sheet(56, 24, at, tone)
  return named(
    'glazed stone',
    fuse(
      ...[0, 1, 2, 3].map((k) => face((u, v) => [(u * 2 - 1) * b, v * h, b]).rotateY((k * Math.PI) / 2)),
      sheet(56, 56, (u, v) => [(u * 2 - 1) * b, h, (1 - v * 2) * b], tone),
    ),
  )
}

// One bar stands a little to the left in A46182S, and the next panel turns to the light.
const vaseTurn = 21
export function laliqueHall() {
  finish('coat', () => {
    put('walls', walls)
    for (let k = 0; k < 4; k++) {
      put('field-' + k, () => ceilingField(k))
      if (!carved()) continue
      put('web-' + k, () => ceilingWeb(k))
      put('panes-' + k, () => ceilingPanes(k))
    }
    put('boss', ceilingBoss)
  })
  put('flags', flags)
  put('block', block)
  put('vase', vaseGlass, 0, 0.333, 0, vaseTurn)
  for (let k = 0; k < 24; k++) {
    put('vase-lower', lowerPanel, 0, 0.333, 0, vaseTurn + k * 15)
    put('vase-upper', upperPanel, 0, 0.333, 0, vaseTurn + k * 15)
    if (k % 6 === 0) put('vase-horses', horsePair, 0, 0.333, 0, vaseTurn + k * 15)
  }
  put('vase-bars', vaseMetal, 0, 0.333, 0, vaseTurn)
  for (const s of both)
    group(0, 0, 0, s > 0 ? 0 : 180, () => {
      put('wing', wingRoom)
      put('pendant', pendant, 6.2, low, 0)
      put('curtain-side', () => curtain(opening.side, opening.head - 0.1), half + 0.24, 0, 0, 90)
      for (const t of both) {
        put('case', showcase, lalique.half + 1.5, 0, t * (room - 0.26), t > 0 ? 180 : 0)
        put(
          'case-glass',
          () => clear([[0, 0.32, 0.215, 1.86, 1.63]]),
          lalique.half + 1.5,
          0,
          t * (room - 0.26),
          t > 0 ? 180 : 0,
        )
      }
      for (const k of [-1, 0, 1]) {
        const w = 1.04,
          h = laliqueInside.leaf.head
        // The visitor comes in by the middle door toward the avenue.
        if (s < 0 && !k)
          group(end + 0.06, 0, w / 2 - 0.02, 0, () => {
            put('leaf', () => leaf(w, h, 2, 6, 0.06, 0.16), -w / 2, 0, 0, 0)
            put('leaf-glass', () => leafGlass(w, h), -w / 2, 0, 0, 0)
          })
        else {
          put(
            'leaf',
            () => leaf(w, h, 2, 6, 0.06, 0.16),
            end + 0.08,
            0,
            k * laliqueInside.leaf.pitch,
            90,
          )
          put('leaf-glass', () => leafGlass(w, h), end + 0.08, 0, k * laliqueInside.leaf.pitch, 90)
        }
      }
    })
  for (const s of both) put('chair', hallChair, s * 4.0, 0, 3.7, 180)
}
const leafGlass = (w: number, h: number) => clear([[0, 0.17, 0, w - 0.12, h - 0.23]])
