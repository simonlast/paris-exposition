// Ruhlmann's boudoir in the Hôtel du Collectionneur. A46733S was solved for its
// camera together with the plan in La Construction moderne of 3 January 1926,
// to within 3 pixels of 2048. Colours follow A46733S and A46734S.
// Local frame: origin on the floor in the middle of the chimney wall, x toward
// the inner wall of the house, z into the room. The window is on the left.
//
// Left out until they are properly carved: the bronze dancers on the mantel and
// the child by the window. The near half of the room mirrors the far half on
// the plan; what hangs on its walls is inferred to be plain.
import * as T from 'three'
import { both, finish, group, relief } from '../../kit/kit.ts'
import { painting } from '../../kit/paintings.ts'
import {
  clamp,
  dice,
  ease,
  fuse,
  painted,
  sheet,
  slab,
  turned,
  type V3,
  sown,
} from '../../kit/southKit.ts'
import { crystalline, crystals } from './cathedralGlass.ts'
import { bar } from './diamantaires.ts'
import { cloud, mix, shade } from './plumet.ts'

const put = (key: string, make: () => T.BufferGeometry, x = 0, y = 0, z = 0, bearing = 0) =>
  relief('boudoir-' + key, make, x, y, z, 1, 1, 1, 0xffffff, bearing)
const named = (name: string, g: T.BufferGeometry) => {
  g.name = name
  return g
}
const grey = 0xc6bca4,
  gold = 0xb39a68,
  ebony = 0x2b211b,
  bone = 0xd9d0b8
export const room = {
  half: 1.37,
  // Middle of the room, and where the corner walls begin and end.
  middle: 2,
  corner: { x: 0.86, near: 0.58, far: 1.24 },
  breast: 0.78,
  band: 3.135,
  ceiling: 3.42,
  ring: { r: 1.22, y: 3.35 },
  window: { from: 1.34, to: 2.66, head: 3.2 },
  // Read off the edges of the plate, which was taken through it.
  door: { half: 0.6, head: 2.63, x: 0.16 },
} as const
const { half, middle, corner, breast, band } = room
const wallPaint = (x: number, y: number, z: number) =>
  shade(grey, 0.96 + 0.06 * cloud(x * 1.3 + z, y * 0.9))
// Strip of gold moulding.
const rod = (x: number, y: number, z: number, w: number, h: number, d = 0.012) =>
  slab(x, y, z, w, h, d, gold)
// Thin gold line round a panel.
const outline = (x0: number, x1: number, y0: number, y1: number, z = 0.004, w = 0.008) => [
  rod((x0 + x1) / 2, y0, z, x1 - x0, w, 0.006),
  rod((x0 + x1) / 2, y1 - w, z, x1 - x0, w, 0.006),
  rod(x0 + w / 2, y0, z, w, y1 - y0, 0.006),
  rod(x1 - w / 2, y0, z, w, y1 - y0, 0.006),
]
const wall = (x0: number, x1: number, y0: number, y1: number, z = 0) =>
  slab((x0 + x1) / 2, y0, z - 0.02, x1 - x0, y1 - y0, 0.04, wallPaint)

// ------------------------------------------------------------- the shell
function shell() {
  const { ceiling, window: w, door } = room
  const parts: T.BufferGeometry[] = []
  const deep = 2 * middle
  // Carpet, a warm mauve grey with a close pile.
  parts.push(
    sheet(
      90,
      130,
      (u, v) => [-half + 2 * half * u, 0.004, deep * (1 - v)],
      (x, _y, z) => shade(0x7d7168, 0.94 + 0.1 * cloud(x * 60, z * 60) - 0.05 * cloud(x * 3, z * 3)),
    ),
  )
  // Recesses beside both end walls, their returns and the end walls.
  for (const f of both) {
    const turn = (g: T.BufferGeometry) => (f > 0 ? g : g.rotateY(Math.PI).translate(0, 0, deep))
    for (const s of both) {
      const end = f > 0 ? breast : door.half - s * door.x
      const a = s > 0 ? end : -corner.x - 0.01,
        b = s > 0 ? corner.x + 0.01 : -end
      parts.push(turn(wall(a, b, 0, ceiling, f > 0 ? 0.05 : 0)))
      const side = slab(
        s * (corner.x + 0.02),
        0,
        corner.near / 2 + 0.01,
        0.04,
        ceiling,
        corner.near + 0.02,
        wallPaint,
      )
      parts.push(
        turn(
          fuse(
            side,
            ...[band, 2.36].map((y) => rod(s * corner.x, y, 0.315, 0.02, 0.03, 0.53)),
            // A narrow door panel framed in gold.
            ...[0.1, 0.5].map((z) => rod(s * corner.x, 0.1, z, 0.012, 2.1, 0.012)),
            rod(s * corner.x, 2.19, 0.3, 0.012, 0.012, 0.41),
          ),
        ),
      )
    }
  }
  // The doorway in the wall opposite the fire.
  parts.push(
    wall(-door.half - door.x - 0.02, door.half - door.x + 0.02, door.head, ceiling, 0)
      .rotateY(Math.PI)
      .translate(0, 0, deep),
  )
  parts.push(rod(door.x, door.head - 0.02, deep - 0.01, 2 * door.half, 0.03, 0.04))
  for (const s of both) parts.push(rod(door.x + s * door.half, 0, deep - 0.01, 0.03, door.head, 0.04))
  // Inner side wall, and the wall round the window opposite.
  const long = (x: number, z0: number, z1: number, y0: number, y1: number) =>
    slab(x, y0, (z0 + z1) / 2, 0.04, y1 - y0, z1 - z0, wallPaint)
  const [c0, c1] = [corner.far - 0.02, deep - corner.far + 0.02]
  parts.push(long(half + 0.02, c0, c1, 0, ceiling))
  parts.push(
    long(-half - 0.02, c0, w.from, 0, ceiling),
    long(-half - 0.02, w.to, c1, 0, ceiling),
    long(-half - 0.02, w.from, w.to, w.head, ceiling),
  )
  parts.push(rod(-half, w.head, middle, 0.03, 0.025, w.to - w.from + 0.05))
  for (const z of [w.from, w.to]) parts.push(rod(-half, 0, z, 0.03, w.head, 0.025))
  for (const y of [band, 2.36]) parts.push(rod(half, y, middle, 0.02, 0.03, c1 - c0))
  for (const z of [1.42, 2.58]) parts.push(rod(half, 0.25, z, 0.012, 2.0, 0.01))
  for (const y of [0.25, 2.24]) parts.push(rod(half, y, middle, 0.012, 0.01, 1.17))
  return named('coat', fuse(...parts))
}
// Flat ceiling with a round recess in its middle, held by a ring of gilt blocks.
function ceiling() {
  const { r, y } = room.ring
  const tone = 0xbab19b
  const parts: T.BufferGeometry[] = [
    // From the ring out to the walls, a little arched.
    sheet(
      96,
      10,
      (u, v) => {
        // A quarter of the steps to each side, so that every corner is met.
        const k = Math.min(3, Math.floor(u * 4 + 1e-6))
        const corner = Math.atan2(middle + 0.02, half + 0.02)
        const span = k % 2 ? Math.PI - 2 * corner : 2 * corner
        const a = (k * Math.PI) / 2 + (u * 4 - k - 0.5) * span
        const [c, s] = [Math.cos(a), Math.sin(a)]
        const edge = Math.min(
          (half + 0.02) / Math.max(1e-6, Math.abs(c)),
          (middle + 0.02) / Math.max(1e-6, Math.abs(s)),
        )
        const q = r + 0.05 + (Math.max(edge, r + 0.06) - r - 0.05) * v
        return [q * c, room.ceiling - 0.005 - 0.055 * ease(0.25, 0, v), middle + q * s]
      },
      (x, _y, z) => shade(tone, 0.96 + 0.06 * cloud(x * 2, z * 2)),
    ),
    // The field inside the ring.
    sheet(
      64,
      8,
      (u, v) => {
        const a = u * Math.PI * 2,
          q = (r - 0.01) * (1 - v)
        return [q * Math.cos(a), y + 0.16 + 0.05 * (1 - (q / r) ** 2), middle + q * Math.sin(a)]
      },
      (x, _y, z) => shade(tone, 0.9 + 0.08 * cloud(x * 2, z * 2)),
      true,
    ),
  ]
  const ring = (inner: number, outer: number, y0: number, y1: number, paint: number) =>
    turned(
      [
        [inner, y1],
        [inner, y0],
        [inner, y0],
        [outer, y0],
      ],
      96,
      paint,
    )
  parts.push(
    ring(r + 0.015, r + 0.06, y - 0.012, y + 0.02, gold).translate(0, 0, middle),
    ring(r - 0.012, r + 0.015, y + 0.115, y + 0.15, gold).translate(0, 0, middle),
  )
  // The frieze itself, dark behind, with upright gilt blocks before it.
  parts.push(
    sheet(
      96,
      1,
      (u, v) => {
        const a = u * Math.PI * 2
        return [(r + 0.02) * Math.cos(a), y - 0.005 + 0.16 * v, middle + (r + 0.02) * Math.sin(a)]
      },
      0x54442c,
    ),
  )
  const n = 132
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2
    parts.push(
      slab(0, y, 0, 0.046, 0.12, 0.022, 0xc4a566).translate(0, 0, r).rotateY(a).translate(0, 0, middle),
    )
  }
  return named('glazed ceiling', fuse(...parts))
}

// ------------------------------------------------------- the chimney wall
function chimney() {
  const parts: T.BufferGeometry[] = [
    // The breast with its shallow head over the band.
    wall(-breast, breast, 1.05, band, 0),
    wall(-breast - 0.02, breast + 0.02, band, room.ceiling, 0.012),
    rod(0, band, 0.004, 2 * breast + 0.02, 0.028, 0.03),
    ...outline(-0.507, 0.519, 2.573, 3.075, 0.003, 0.005),
    ...outline(-0.71, -0.58, 1.286, 2.64),
    ...outline(0.595, 0.719, 1.286, 2.636),
  ]
  // Mirror frame, stepped, with a small ledge that carries the basket.
  for (const [w, z] of [
    [0.03, 0.02],
    [0.018, 0.034],
  ])
    for (const s of both) {
      parts.push(slab(s * (0.512 - w / 2), 1.167, z / 2, w, 1.365, z, 0xb99a58))
      parts.push(slab(0, s > 0 ? 2.532 - w : 1.167, z / 2, 1.024, w, z, 0xb99a58))
    }
  parts.push(
    slab(0, 2.532, 0.025, 1.0, 0.018, 0.05, gold),
    slab(0.01, 2.55, 0.02, 0.66, 0.02, 0.04, gold),
  )
  return named('coat', fuse(...parts))
}
// What the plate shows in it: the panelled corner and its cabinet, a pale wall
// and the dark opening the photograph was taken through.
const mirror = () =>
  named(
    'glazed mirror',
    sheet(
      194,
      66,
      (u, v) => [-0.485 + 0.97 * u, 1.19 + 1.32 * v, 0.008],
      (x, y) => {
        const v = (y - 1.19) / 1.32
        const [corner, opening] = [ease(-0.25, -0.262, x), ease(0.005, 0.025, x) * ease(0.87, 0.85, v)]
        let c = mix(0xb9b39f, 0xd2ccb9, clamp((x + 0.28) * 2.4))
        c = mix(c, 0x9a927e, corner)
        // Cabinet with its shelves, between two gilt strips.
        const shelf = Math.max(...[0.12, 0.35, 0.58].map((q) => ease(0.008, 0.003, Math.abs(v - q))))
        const pane = ease(-0.445, -0.435, x) * ease(-0.335, -0.345, x) * ease(0.72, 0.71, v)
        c = mix(c, mix(0x8f7a5e, 0xc9c0aa, shelf), pane)
        for (const q of [-0.455, -0.325])
          c = mix(c, 0xb39a68, ease(0.007, 0.003, Math.abs(x - q)) * corner)
        c = mix(c, mix(0x1f1a16, 0x3d342b, 0.5 + 0.5 * Math.sin(x * 90) * ease(0.18, 0.05, x)), opening)
        return shade(c, 0.9)
      },
    ),
  )
// Gilt basket of round flowers over the mirror. Every disc was read off the plate.
function basket() {
  const parts: T.BufferGeometry[] = []
  const leaf = (x: number, y: number, z: number) =>
    mix(0x8d7a4e, 0xd8c48c, clamp(0.2 + 8 * z + 0.35 * cloud(x * 40, y * 40)))
  // x, y, radius, how far each stands out.
  const discs = [
    [-0.2, 2.82, 0.12, 0.006],
    [0.17, 2.79, 0.12, 0.006],
    [-0.02, 2.955, 0.12, 0.01],
    [0.35, 2.95, 0.112, 0.01],
    [-0.33, 2.935, 0.125, 0.014],
    [0.16, 2.94, 0.128, 0.016],
    [0.43, 2.85, 0.112, 0.016],
    [-0.14, 2.915, 0.118, 0.022],
    [-0.28, 2.835, 0.108, 0.026],
    [0.31, 2.83, 0.108, 0.026],
    [0.45, 2.735, 0.112, 0.022],
    [-0.38, 2.745, 0.115, 0.03],
    [0.02, 2.845, 0.135, 0.034],
    [0.235, 2.775, 0.09, 0.034],
    [0.38, 2.7, 0.085, 0.032],
    [-0.345, 2.655, 0.085, 0.034],
  ]
  for (const [x, y, r, z] of discs)
    parts.push(
      sheet(
        40,
        7,
        (u, v) => {
          const a = u * Math.PI * 2
          // A flat dish with a fine rim, a little hollow in its middle.
          const h = z + 0.004 * v ** 2 + 0.003 * ease(0.9, 0.94, v) - (z + 0.004) * ease(0.95, 1, v)
          return [x + r * v * Math.sin(a), y - r * v * Math.cos(a), h]
        },
        leaf,
        true,
      ),
    )
  // The fluted basket, wider at its top.
  parts.push(
    sheet(
      108,
      8,
      (u, v) => {
        const flute = Math.abs(Math.sin(u * Math.PI * 9))
        const w = 0.27 + 0.045 * v ** 1.4
        const x = 0.01 + (u - 0.5) * 2 * w
        return [x, 2.572 + 0.165 * v, 0.008 + 0.024 * flute ** 0.7 + 0.012 * v * v]
      },
      leaf,
    ),
  )
  return named('cast gilt basket', fuse(...parts))
}
// Two lamps on a pair of bent stems, with pleated shades trimmed in dark fringe.
function sconce() {
  const parts: T.BufferGeometry[] = []
  const brass = 0xc09a4e
  parts.push(
    painted(new T.SphereGeometry(1, 20, 12).scale(0.036, 0.066, 0.02).translate(0, 0.065, 0.012), brass),
    painted(new T.CylinderGeometry(0.013, 0.013, 0.06, 12).translate(0, 0.09, 0.035), brass),
  )
  for (const s of both) {
    const curve = new T.CatmullRomCurve3([
      new T.Vector3(s * 0.008, 0.115, 0.045),
      new T.Vector3(s * 0.025, 0.18, 0.06),
      new T.Vector3(s * 0.055, 0.28, 0.08),
      new T.Vector3(s * 0.06, 0.4, 0.085),
    ])
    parts.push(painted(new T.TubeGeometry(curve, 16, 0.008, 8), brass))
    parts.push(
      painted(new T.CylinderGeometry(0.056, 0.056, 0.02, 28).translate(s * 0.06, 0.42, 0.085), 0x3a2d22),
    )
  }
  return named('cast brass', fuse(...parts))
}
const shades = () =>
  named(
    'lit shades',
    fuse(
      ...both.map((s) =>
        sheet(
          120,
          4,
          (u, v) => {
            const a = u * Math.PI * 2
            const q = 0.05 + 0.004 * v + 0.0015 * Math.cos(a * 30)
            return [s * 0.06 + q * Math.sin(a), 0.43 + 0.125 * v, 0.085 + q * Math.cos(a)]
          },
          (x, y, z) => {
            const pleat = 0.5 + 0.5 * Math.cos(Math.atan2(x - s * 0.06, z - 0.085) * 30)
            // Brightest where the bulb stands behind the silk.
            const lamp = Math.exp(-(((y - 0.475) / 0.045) ** 2))
            return shade(mix(0x7d644a, 0xe6cda4, 0.15 + 0.7 * lamp), 0.68 + 0.32 * pleat)
          },
        ),
      ),
    ),
  )
const marble = (x: number, y: number, z: number) => {
  const vein = 1 - Math.abs(2 * cloud(x * 1.7 + 3 * cloud(x, y), y * 2.4 + z) - 1)
  return mix(mix(0xc3bdb0, 0xd6d0c4, cloud(x * 5 + z, y * 5)), 0x9c978c, 0.3 * ease(0.93, 1, vein))
}
function mantel() {
  const parts: T.BufferGeometry[] = [
    slab(-0.03, 1.085, 0.075, 1.64, 0.018, 0.27, marble),
    slab(0, 1.103, 0.0, 1.5, 0.062, 0.05, marble),
    slab(0, 0.95, 0.05, 1.5, 0.135, 0.1, marble),
  ]
  for (const s of both) {
    parts.push(
      slab(s * 0.685, 0, 0.05, 0.13, 0.95, 0.1, marble),
      slab(s * 0.605, 0, 0.035, 0.035, 0.95, 0.07, marble),
      slab(s * 0.572, 0, 0.02, 0.03, 0.95, 0.04, marble),
    )
    // Bronze flutes at the head of each pier.
    for (let k = 0; k < 14; k++)
      parts.push(slab(s * 0.68 - 0.052 + k * 0.008, 1.012, 0.103, 0.0045, 0.04, 0.008, 0x8a6b3a))
  }
  parts.push(slab(0, 0.93, 0.035, 1.18, 0.03, 0.07, marble), slab(0, 0, 0.17, 1.46, 0.035, 0.36, marble))
  return named('glazed marble', fuse(...parts))
}
// The opening is lined with narrow tiles set upright, darker toward the hearth.
function hearth() {
  const parts: T.BufferGeometry[] = []
  const n = 26
  for (let k = 0; k < n; k++) {
    const x = -0.56 + ((k + 0.5) / n) * 1.12
    parts.push(
      slab(x, 0.76, 0.012, 1.12 / n - 0.004, 0.18, 0.012, () =>
        shade(0xa1967f, 0.93 + 0.1 * Math.sin(k * 12.9) ** 2),
      ),
    )
  }
  for (const s of both)
    for (let k = 0; k < 4; k++)
      parts.push(
        slab(s * (0.545 - k * 0.043), 0.035, 0.012, 0.039, 0.72, 0.012, shade(0x9a8f79, 1 - 0.05 * k)),
      )
  parts.push(
    slab(0, 0.03, -0.052, 1.12, 0.91, 0.12, 0x4f483b),
    // Dark hood, and the mouth of the hearth.
    slab(0, 0.73, 0.02, 0.94, 0.045, 0.05, 0x2d2823),
    slab(0, 0.035, 0.0, 0.8, 0.7, 0.03, 0x1b1714),
  )
  return named('glazed tiles', fuse(...parts))
}

// ------------------------------------------------- glass cabinet in a corner
const wide = Math.hypot(half - corner.x, corner.far - corner.near)
const box = { half: 0.27, foot: 0.4, head: 2.33 }
function cabinet() {
  const parts: T.BufferGeometry[] = []
  const w = wide / 2 + 0.02,
    { half: g, foot, head } = box
  // Wall round the case and over it.
  for (const s of both) parts.push(wall(s > 0 ? g + 0.03 : -w, s > 0 ? w : -g - 0.03, 0, room.ceiling))
  parts.push(
    wall(-g - 0.03, g + 0.03, head + 0.03, room.ceiling),
    wall(-g - 0.03, g + 0.03, 0, foot - 0.03),
  )
  parts.push(rod(0, band, 0.004, 2 * w, 0.028, 0.03))
  for (const s of both) parts.push(rod(s * (w - 0.05), 2.36, 0.004, 0.1, 0.03, 0.03))
  // Fluted panel standing forward over the case, gold in every joint.
  parts.push(slab(0, 2.37, 0.02, 0.62, 0.72, 0.04, wallPaint))
  for (const x of [-0.195, -0.065, 0.065, 0.195]) parts.push(rod(x, 2.375, 0.04, 0.01, 0.71, 0.008))
  // Panels under the case.
  for (const x of [-0.195, -0.065, 0.065, 0.195]) parts.push(rod(x, 0.05, 0.002, 0.01, 0.3, 0.008))
  // Frame, two steps.
  for (const [q, z] of [
    [0.03, 0.03],
    [0.015, 0.045],
  ])
    for (const s of both) {
      parts.push(slab(s * (g + 0.03 - q / 2), foot - 0.03, z / 2, q, head - foot + 0.06, z, 0xa39c8b))
      parts.push(slab(0, s > 0 ? head + 0.03 - q : foot - 0.03, z / 2, 2 * g + 0.06, q, z, 0xa39c8b))
    }
  // Lined with pale wood that glows with a hidden lamp.
  const lining = (x: number, y: number) =>
    shade(
      mix(0xb08d66, 0xdcb98d, 0.35 + 0.65 * ease(foot, head, y)),
      0.9 + 0.12 * cloud(x * 30, y * 1.2),
    )
  parts.push(
    sheet(
      24,
      40,
      (u, v) => {
        const x = (u - 0.5) * 2
        return [g * x, foot + (head - foot) * v, -0.19 + 0.19 * Math.abs(x) ** 5]
      },
      lining,
    ),
    slab(0, foot - 0.02, -0.1, 2 * g, 0.02, 0.2, 0xb6946c),
    slab(0, head, -0.1, 2 * g, 0.02, 0.2, 0x9a8162),
  )
  return named('coat', fuse(...parts))
}
const shelves = [1.128, 1.516, 1.883]
// Shelves of thick glass, the pane, and the small glasses the plate shows.
function caseGlass(full: boolean) {
  const { half: g, foot, head } = box
  const parts: T.BufferGeometry[] = []
  for (const y of shelves)
    parts.push(
      crystalline(slab(0, y - 0.004, -0.085, 2 * g - 0.03, 0.007, 0.15, 0xdde8dc), (_x, _y, z) =>
        z > -0.012 ? 0.6 : 0.16,
      ),
    )
  const pane = painted(
    new T.PlaneGeometry(2 * g, head - foot).translate(0, (foot + head) / 2, 0.006),
    0xdfe6e4,
  )
  parts.push(crystalline(pane, () => 0.004))
  const cut = (profile: [number, number][], x: number, y: number, n: number) =>
    parts.push(
      crystalline(
        turned(profile, 28, 0xf6f4e8),
        (a, b, c) => 0.2 + 0.3 * Math.abs(Math.cos(Math.atan2(a, c) * n)) + 0.2 * ease(0.01, 0, b),
      ).translate(x, y, -0.09),
    )
  if (full) {
    const cup = (r: number, h: number): [number, number][] => [
      [0.001, 0.004],
      [r * 0.72, 0],
      [r * 0.8, h * 0.2],
      [r, h],
      [r * 0.93, h],
      [r * 0.72, h * 0.25],
      [0.001, h * 0.2],
    ]
    cut(cup(0.042, 0.085), -0.09, shelves[1], 6)
    cut(cup(0.026, 0.062), 0.11, shelves[1], 6)
    // Tall flask with its stopper, and a low stemmed cup.
    cut(
      [
        [0.001, 0],
        [0.036, 0],
        [0.04, 0.012],
        [0.03, 0.07],
        [0.012, 0.115],
        [0.009, 0.145],
        [0.015, 0.15],
        [0.016, 0.168],
        [0.006, 0.182],
        [0.001, 0.184],
      ],
      -0.16,
      shelves[0],
      8,
    )
    cut(
      [
        [0.02, 0],
        [0.018, 0.006],
        [0.005, 0.014],
        [0.005, 0.028],
        [0.032, 0.044],
        [0.036, 0.052],
      ],
      0.1,
      shelves[0],
      5,
    )
  }
  return crystals(...parts)
}

// ------------------------------------------------------------- furniture
// Macassar ebony: near black, with fine brown streaks along the grain.
const wood = (along: number, across: number) =>
  mix(0x1a120d, 0x46301f, clamp(0.12 + 0.9 * cloud(across * 70, along * 1.6) ** 2.2))
// Roll-top desk. Slats of ebony follow the S of its flank, edged with ivory.
export function desk() {
  const parts: T.BufferGeometry[] = []
  // x across from the window to the sitter, y above the floor.
  const [w, l] = [0.22, 0.43]
  const curve = new T.CatmullRomCurve3(
    [
      [-w, 0.955],
      [-w * 0.72, 0.965],
      [-w * 0.35, 0.93],
      [w * 0.1, 0.845],
      [w * 0.55, 0.785],
      [w, 0.765],
    ].map(([x, y]) => new T.Vector3(x, y, 0)),
  )
  const at = (t: number) => curve.getPoint(t)
  const n = 34
  // Slats, each a small half round.
  parts.push(
    sheet(
      n * 6,
      1,
      (u, v) => {
        const p = at(u),
          t = curve.getTangent(u)
        const h = 0.0045 * Math.abs(Math.sin(u * n * Math.PI)) ** 0.5 - 0.008
        return [p.x - t.y * h, p.y + t.x * h, (l - 0.02) * (1 - 2 * v)]
      },
      (x, y, z) => shade(wood(z, x + y), 1.1),
    ),
  )
  for (const s of both) {
    // Flank under the curve.
    parts.push(
      sheet(
        40,
        10,
        (u, v) => {
          const p = at(u)
          return [p.x, 0.6 + (p.y - 0.6) * v, s * l]
        },
        (x, y) => wood(x, y),
        s < 0,
      ),
      sheet(
        40,
        1,
        (u, v) => {
          const p = at(u)
          return [p.x, p.y, s * (l - 0.02 + 0.02 * (s > 0 ? 1 - v : v))]
        },
        ebony,
      ),
    )
    // Ivory beads along the edge.
    for (let k = 0; k <= 52; k++) {
      const p = at(k / 52)
      parts.push(slab(p.x, p.y - 0.004, s * (l - 0.008), 0.0072, 0.011, 0.018, bone))
    }
    // Ivory along the two level edges.
    parts.push(slab(s * w, s > 0 ? 0.76 : 0.948, 0, 0.012, 0.011, 2 * l, bone))
    // Front and back.
    parts.push(
      slab(s * (w - 0.006), 0.6, 0, 0.012, s > 0 ? 0.163 : 0.352, 2 * l, (_x, y, z) => wood(z, y)),
    )
  }
  // Drawer: a fine line round it, an oval pull and two small knobs at each end.
  parts.push(
    painted(
      new T.SphereGeometry(1, 20, 12).scale(0.006, 0.026, 0.018).translate(w + 0.002, 0.685, 0),
      bone,
    ),
    ...both.flatMap((s) => [
      slab(w + 0.001, 0.625, s * 0.33, 0.002, 0.115, 0.003, 0x140e0a),
      ...[0, 0.03].map((q) =>
        painted(new T.SphereGeometry(0.007, 10, 8).translate(w + 0.003, 0.69, s * (0.36 + q)), bone),
      ),
    ]),
    slab(0, 0.594, 0, 2 * w, 0.01, 2 * l, ebony),
  )
  // Fluted legs that taper to small ivory shoes.
  for (const sx of both)
    for (const sz of both) {
      const [x, z] = [sx * (w - 0.022), sz * (l - 0.022)]
      parts.push(
        turned(
          [
            [0.009, 0],
            [0.011, 0.035],
            [0.0225, 0.6],
          ],
          8,
          (a, y, c) => wood(y, a + c),
        ).translate(x, 0, z),
        turned(
          [
            [0.0105, 0],
            [0.0125, 0.035],
            [0.0125, 0.037],
          ],
          8,
          bone,
        ).translate(x, 0, z),
      )
    }
  return named('glazed ebony desk', fuse(...parts))
}
// Desk chair: a curved ebony back down to the floor side, a grey stuffed seat.
export function deskChair() {
  const parts: T.BufferGeometry[] = []
  const back = (t: number, flip: boolean) =>
    sheet(
      16,
      12,
      (u, v) => {
        const a = (u - 0.5) * 2,
          y = 0.36 + 0.46 * v
        return [
          a * (0.2 + 0.012 * v),
          y + 0.012 * (1 - a * a) * v,
          -0.2 + 0.05 * a * a - 0.09 * v * v + t,
        ]
      },
      (x, y) => wood(y, x),
      flip,
    )
  parts.push(back(0.011, false), back(-0.011, true))
  // Edge all round the back.
  parts.push(
    sheet(
      16,
      1,
      (u, v) => {
        const a = (u - 0.5) * 2
        return [a * 0.212, 0.82 + 0.012 * (1 - a * a), -0.29 + 0.05 * a * a + 0.011 - 0.022 * v]
      },
      ebony,
    ),
  )
  for (const s of both)
    parts.push(
      sheet(
        1,
        12,
        (u, v) => [
          s * (0.2 + 0.012 * v),
          0.36 + 0.46 * v,
          -0.15 - 0.09 * v * v + 0.011 * (s > 0 ? 1 - 2 * u : 2 * u - 1),
        ],
        ebony,
      ),
    )
  const cloth = (x: number, _y: number, z: number) => shade(0x6f665c, 0.9 + 0.16 * cloud(x * 70, z * 70))
  parts.push(
    sheet(
      18,
      18,
      (u, v) => {
        const [a, b] = [(u - 0.5) * 2, (v - 0.5) * 2]
        const k = (1 - a ** 6) * (1 - b ** 6)
        return [a * (0.205 + 0.012 * (1 - v)), 0.405 + 0.05 * k ** 0.5, 0.02 - b * 0.205]
      },
      cloth,
    ),
    slab(0, 0.345, 0.02, 0.41, 0.06, 0.41, (x, y, z) => wood(x + z, y)),
  )
  // Sabre legs, square and tapering.
  for (const s of both)
    for (const f of both)
      parts.push(
        ...[0, 1, 2, 3].map((k) => {
          const turn = (k * Math.PI) / 2
          return sheet(
            1,
            12,
            (u, v) => {
              const t = 1 - v,
                w = 0.018 - 0.008 * t
              const [a, b] = [(u * 2 - 1) * w, w]
              return [
                s * (0.19 + 0.005 * t) + a * Math.cos(turn) + b * Math.sin(turn),
                0.36 * v,
                (f > 0 ? 0.2 + 0.012 * t : -0.17 - 0.1 * t * t) -
                  a * Math.sin(turn) +
                  b * Math.cos(turn),
              ]
            },
            ebony,
          )
        }),
      )
  return named('glazed ebony chair', fuse(...parts))
}
// Big armchair in white cloth, with black seams and thin wandering stalks that
// carry dark buds.
const buds = (() => {
  const roll = dice(33)
  return Array.from(
    { length: 260 },
    () => [roll() * 2.4 - 1.2, roll() * 2.4 - 1.2, roll() * Math.PI] as const,
  )
})()
const cloth = (x: number, y: number, z: number) => {
  // One pattern in the plane of each face, near enough.
  const [a, b] = [x + 0.8 * z, y - 0.6 * z]
  let k = 0
  for (const [p, q, t] of buds) {
    const [dx, dy] = [a - p, b - q]
    if (Math.abs(dx) > 0.02 || Math.abs(dy) > 0.02) continue
    const [e, f] = [dx * Math.cos(t) + dy * Math.sin(t), dy * Math.cos(t) - dx * Math.sin(t)]
    if (Math.hypot(e / 0.0065, f / 0.011) < 1) k = 1
  }
  if (k) return 0x3a332d
  const line = Math.abs(Math.sin(a * 27 + 2.6 * Math.sin(b * 19) + 1.7 * Math.sin(b * 43 + a * 9)))
  return shade(
    mix(0xc9c0ab, 0x9a907c, 0.6 * ease(0.07, 0.02, line)),
    0.96 + 0.08 * cloud(a * 12, b * 12),
  )
}
export function armchair() {
  const parts: T.BufferGeometry[] = []
  const w = 0.33,
    seam = 0x231c18
  // Stuffed block with soft edges, drawn finely enough to hold the pattern.
  const block = (
    x: number,
    y: number,
    z: number,
    W: number,
    H: number,
    D: number,
    round = 0.03,
    puff = 0,
  ) => {
    const g = new T.BoxGeometry(
      W,
      H,
      D,
      Math.ceil(W / 0.008),
      Math.ceil(H / 0.008),
      Math.ceil(D / 0.008),
    )
    const p = g.attributes.position
    const inner = [W / 2 - round, H / 2 - round, D / 2 - round]
    for (let i = 0; i < p.count; i++) {
      const v = [p.getX(i), p.getY(i), p.getZ(i)]
      const c = v.map((q, k) => clamp(q, -inner[k], inner[k]))
      const d = v.map((q, k) => q - c[k])
      const l = Math.hypot(...d) || 1
      const s = l > 1e-6 ? round / l : 0
      const out = c.map((q, k) => q + d[k] * s)
      if (puff && v[1] > 0)
        out[1] += puff * (1 - (2 * v[0]) ** 2 / W ** 2) * (1 - (2 * v[2]) ** 2 / D ** 2)
      p.setXYZ(i, out[0] + x, out[1] + y + H / 2, out[2] + z)
    }
    g.deleteAttribute('uv')
    g.computeVertexNormals()
    return painted(g, cloth)
  }
  parts.push(
    block(0, 0.1, 0.05, 2 * w - 0.1, 0.24, 0.66, 0.02),
    block(0, 0.33, 0.07, 2 * w - 0.13, 0.13, 0.62, 0.045, 0.03),
  )
  // Sides fall in one line from the back to the arms.
  const profile = (z: number) =>
    z < -0.17 ? 0.93 - 0.35 * ease(-0.24, -0.17, z) : 0.6 - 0.09 * ((z + 0.17) / 0.54)
  const [z0, z1] = [-0.36, 0.37]
  for (const s of both) {
    for (const f of [0, 1])
      parts.push(
        sheet(
          96,
          90,
          (u, v) => {
            const z = z0 + (z1 - z0) * u
            return [s * (w - (f ? 0.065 : 0)), 0.09 + (profile(z) - 0.09) * v, z]
          },
          cloth,
          s > 0 !== !!f,
        ),
      )
    parts.push(
      sheet(
        6,
        64,
        (u, v) => {
          const z = z0 + (z1 - z0) * v
          return [s * (w - 0.065 * u), profile(z), z]
        },
        cloth,
        s < 0,
      ),
      slab(s * (w - 0.0325), 0.09, z1 - 0.001, 0.065, profile(z1) - 0.09, 0.004, cloth),
    )
    // Black piping along the outer edge.
    const line: V3[] = Array.from({ length: 33 }, (_, i) => {
      const z = z0 + ((z1 - z0) * i) / 32
      return [s * w, profile(z), z]
    })
    line.push([s * w, 0.09, z1])
    for (let i = 1; i < line.length; i++) parts.push(bar(line[i - 1], line[i], 0.014, seam, 0.014))
    parts.push(bar([s * w, 0.09, z0], [s * w, 0.09, z1], 0.014, seam, 0.014))
  }
  // Back: its head rises in a flat double curve.
  const head = (a: number) =>
    0.93 + 0.055 * Math.cos((a * Math.PI) / 2) ** 2 * (1 + 0.25 * Math.cos(a * Math.PI))
  for (const f of [0, 1])
    parts.push(
      sheet(
        84,
        100,
        (u, v) => {
          const a = (u - 0.5) * 2
          const y = (f ? 0.09 : 0.42) + (head(a) - (f ? 0.09 : 0.42)) * v
          return [
            a * w,
            y,
            f ? -0.36 : -0.2 - 0.05 * v + 0.022 * (1 - a ** 4) * Math.sin(Math.PI * clamp(v * 1.05)),
          ]
        },
        cloth,
        !!f,
      ),
    )
  parts.push(sheet(56, 3, (u, v) => [(u - 0.5) * 2 * w, head((u - 0.5) * 2), -0.25 - 0.11 * v], cloth))
  for (const z of [-0.25, -0.36])
    for (let i = 0; i < 24; i++) {
      const p = (t: number): V3 => [(t - 0.5) * 2 * w, head((t - 0.5) * 2), z]
      parts.push(bar(p(i / 24), p((i + 1) / 24), 0.014, seam, 0.014))
    }
  parts.push(slab(0, 0.085, 0.37, 2 * w - 0.12, 0.012, 0.014, seam))
  for (const sx of both)
    for (const z of [-0.3, 0.32])
      parts.push(
        turned(
          [
            [0.014, 0.03],
            [0.02, 0.09],
          ],
          12,
          ebony,
        ).translate(sx * (w - 0.05), 0, z),
        painted(new T.SphereGeometry(0.018, 14, 10).translate(sx * (w - 0.05), 0.018, z), 0xb99454),
      )
  return named('mat', fuse(...parts))
}
// Fire screen: a painted disc in a broad black rim, on a block. The painting,
// three wood pigeons in a ring, is lifted from the plate by tools/boudoir_screen.py.
const disc = 0.3725
function screen() {
  return named(
    'glazed ebony screen',
    fuse(
      turned(
        [
          [0.001, -0.02],
          [0.412, -0.02],
          [0.416, -0.012],
          [0.416, 0.012],
          [0.405, 0.02],
          [disc - 0.004, 0.016],
          [disc - 0.006, 0.002],
          [0.001, 0.002],
        ],
        72,
        ebony,
      )
        .rotateX(Math.PI / 2)
        .translate(0, 0.56, 0),
      slab(0, 0, -0.01, 0.26, 0.16, 0.13, (x, y) => wood(x, y)),
    ),
  )
}
// Round table on arched legs.
function gueridon() {
  const parts: T.BufferGeometry[] = [
    turned(
      [
        [0.001, 0.69],
        [0.255, 0.69],
        [0.27, 0.7],
        [0.27, 0.715],
        [0.262, 0.72],
        [0.001, 0.72],
      ],
      56,
      (x, _y, z) => wood(x, z),
    ),
  ]
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.5
    const p = (t: number): V3 => {
      const r = 0.03 + 0.24 * Math.sin((t * Math.PI) / 2) ** 0.9
      return [r * Math.sin(a), 0.69 * Math.cos((t * Math.PI) / 2) ** 0.75, r * Math.cos(a)]
    }
    const line = new T.CatmullRomCurve3(
      Array.from({ length: 9 }, (_, i) => new T.Vector3(...p(i / 8))),
      false,
      'centripetal',
    )
    parts.push(painted(new T.TubeGeometry(line, 28, 0.014, 8), ebony))
  }
  // Foot of the lamp.
  parts.push(
    turned(
      [
        [0.06, 0.72],
        [0.06, 0.732],
        [0.02, 0.745],
        [0.016, 0.9],
        [0.03, 0.93],
      ],
      24,
      0xcfc6b2,
    ),
  )
  return named('glazed ebony table', fuse(...parts))
}
// Domed silk shade in twelve gores with a dark fringe.
function lampshade() {
  const g = 12
  const dome = sheet(
    144,
    16,
    (u, v) => {
      const a = u * Math.PI * 2,
        t = (v * Math.PI) / 2
      const rib = 1 - 0.035 * (1 - Math.abs(Math.cos((a * g) / 2))) * Math.cos(t)
      const q = 0.135 * Math.cos(t) ** 0.62 * rib
      return [q * Math.sin(a), 0.955 + 0.2 * Math.sin(t), q * Math.cos(a)]
    },
    (x, y, z) => {
      const rib = Math.abs(Math.cos((Math.atan2(x, z) * g) / 2))
      return shade(mix(0xbfb49c, 0xe9e0c8, ease(0.95, 1.12, y)), 0.9 + 0.1 * ease(0, 0.2, rib))
    },
  )
  const fringe = turned(
    [
      [0.138, 0.935],
      [0.141, 0.948],
      [0.137, 0.96],
    ],
    72,
    (x, _y, z) => shade(0x2f2620, 0.7 + 0.5 * Math.abs(Math.sin(Math.atan2(x, z) * 60))),
  )
  return named('mat', fuse(dome, fringe))
}
// Chandelier of glass beads on strings, in three drums, each lower and narrower.
function chandelier() {
  const top = 3.44
  const beads: T.Matrix4[] = [],
    tones: number[] = []
  const bead = new T.OctahedronGeometry(1, 1)
  const drums: [number, number, number, number][] = [
    [0.185, 3.29, 2.885, 46],
    [0.15, 3.3, 2.82, 36],
    [0.115, 3.3, 2.76, 30],
    [0.12, top, 3.3, 28],
  ]
  const roll = dice(9)
  for (const [r, y1, y0, n] of drums)
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2
      const m = Math.round((y1 - y0) / 0.0235)
      for (let j = 0; j <= m; j++) {
        const s = 0.0082 * (0.85 + 0.3 * roll())
        beads.push(
          new T.Matrix4()
            .makeRotationY(a + roll())
            .scale(new T.Vector3(s, s * 1.25, s))
            .setPosition(r * Math.sin(a), y0 + j * 0.0235 - 0.004 * Math.cos(k * 2), r * Math.cos(a)),
        )
        tones.push(0.45 + 0.5 * roll())
      }
    }
  const strung = sown(bead, beads, (_x, _y, _z, k) => mix(0xb9b6a6, 0xffffff, tones[k]))
  const each = bead.attributes.position.count
  return crystalline(strung, (_x, _y, _z, i) => 0.3 + 0.55 * tones[Math.floor(i / each)])
}
const hoops = () =>
  named(
    'cast brass',
    fuse(
      ...[
        [0.185, 3.3],
        [0.15, 3.31],
        [0.115, 3.31],
        [0.12, 3.455],
      ].map(([r, y]) =>
        painted(new T.TorusGeometry(r, 0.005, 6, 48).rotateX(Math.PI / 2).translate(0, y, 0), 0xa99a78),
      ),
      painted(new T.CylinderGeometry(0.07, 0.07, 0.03, 32).translate(0, 3.54, 0), 0xa99a78),
      painted(new T.CylinderGeometry(0.006, 0.006, 0.1, 8).translate(0, 3.5, 0), 0xa99a78),
    ),
  )
// Curtains: thin white silk over the glass, green silk drawn to one side with
// a frill down its edge.
function sheers() {
  const { from, to, head } = room.window
  return named(
    'lit silk',
    sheet(
      180,
      20,
      (u, v) => {
        const z = to + (from - to) * u
        return [
          -half - 0.1 + 0.014 * Math.sin(u * 95 + 1.5 * Math.sin(u * 31)),
          0.03 + (head - 0.05) * v,
          z,
        ]
      },
      (x, y) => {
        const fold = clamp((x + half + 0.114) / 0.028)
        return shade(mix(0x8fb096, 0xd3dccb, 0.2 + 0.8 * fold), 0.86 + 0.14 * ease(0, 2.2, y))
      },
    ),
  )
}
// Thin silk. Seen from the room it has the day behind it and carries its own
// light, from the avenue it hangs in the shade of the glass.
export function curtains(inside: boolean) {
  const { from, to, head } = room.window
  const parts: T.BufferGeometry[] = []
  for (const s of both) {
    const z0 = s > 0 ? from + 0.02 : to - 0.02
    // Hung close at the head, swept back at mid height.
    const reach = (y: number) => 0.52 - 0.34 * ease(head, 0.5, y) + 0.06 * ease(0.5, 0, y)
    const at = (u: number, y: number): V3 => {
      const wave = Math.sin(u * 34 + 0.8 * Math.sin(y * 2 + u * 4))
      return [-half - 0.012 + 0.022 * wave * (0.6 + 0.4 * u), y, z0 + s * reach(y) * u]
    }
    const silk = (x: number, y: number) => {
      const fold = clamp((x + half + 0.032) / 0.045)
      return shade(mix(0x3f7a55, 0x9cc9a4, fold ** 1.5), (inside ? 0.72 : 0.85) + 0.15 * ease(0, 2.5, y))
    }
    parts.push(sheet(110, 60, (u, v) => at(u, 0.03 + (head - 0.05) * v), silk, s > 0 === inside))
    // The frill, gathered in waves along the free edge.
    parts.push(
      sheet(
        7,
        840,
        (u, v) => {
          const y = 0.03 + (head - 0.35) * v
          const [x, , z] = at(1, y)
          // Tight pleats at the seam that fall open and overlap toward the hem.
          const p = v * 240 + 2.4 * Math.sin(v * 23) + 1.3 * Math.sin(v * 57)
          const w = Math.sin(p)
          const broad = 0.075 + 0.018 * Math.sin(v * 41)
          return [
            x + 0.026 * u * w + 0.01 * Math.sin(p * 2 + 1) * u * u,
            y - 0.05 * u * u - 0.02 * u * Math.cos(p),
            z + s * u * broad * (1 + 0.14 * w),
          ]
        },
        (x, y) =>
          shade(
            mix(0x5f9672, 0xc6e0c6, clamp((x + half + 0.062) / 0.09)),
            (inside ? 0.72 : 0.85) + 0.15 * ease(0, 2.5, y),
          ),
        s > 0 === inside,
      ),
    )
  }
  return named(inside ? 'lit curtain' : 'mat', fuse(...parts))
}

export function boudoir() {
  put('shell', shell)
  put('ceiling', ceiling)
  finish('coat', () => put('chimney', chimney))
  put('mirror', mirror)
  put('basket', basket)
  put('mantel', mantel)
  put('hearth', hearth)
  for (const x of [-0.632, 0.656]) {
    put('sconce', sconce, x, 1.6, 0.01)
    put('shades', shades, x, 1.6, 0.01)
  }
  const [cx, cz] = [(half + corner.x) / 2, (corner.near + corner.far) / 2]
  const turn = (Math.atan2(corner.far - corner.near, half - corner.x) * 180) / Math.PI
  for (const sx of both)
    for (const f of both) {
      // Bearing of the wall's face, out of each corner toward the middle.
      const bearing = f > 0 ? sx * turn : 180 - sx * turn
      const z = f > 0 ? cz : 2 * middle - cz
      put('cabinet', cabinet, sx * cx, 0, z, bearing)
      const full = sx < 0 && f > 0
      put(full ? 'case-full' : 'case', () => caseGlass(full), sx * cx, 0, z, bearing)
    }
  put('desk', desk, -1.11, 0, 1.63)
  put('desk-chair', deskChair, -0.62, 0, 1.76, 126)
  put('armchair', armchair, -0.63, 0, 0.98, -47)
  put('armchair', armchair, 0.72, 0, 2.75, 156)
  group(0.07, 0, 0.42, 0, () => {
    put('screen', screen)
    const ring = Array.from({ length: 64 }, (_, k) => {
      const a = (k / 64) * Math.PI * 2
      return [disc * Math.cos(a), disc * Math.sin(a)] as [number, number]
    })
    painting('boudoir-screen', ring, 0, 0.56, 0.006, { tone: 0x61594f, oil: true })
  })
  put('table', gueridon, 0.86, 0, 1.2)
  put('lampshade', lampshade, 0.86, 0, 1.2)
  put('chandelier', chandelier, 0, 0, middle)
  put('hoops', hoops, 0, 0, middle)
  put('sheers', sheers)
  put('curtains', () => curtains(true))
  put('curtains-back', () => curtains(false))
}
