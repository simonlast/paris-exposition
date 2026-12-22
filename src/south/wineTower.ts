// One Plumet tower. A single face and a single shaft repeat around the square.
// Heights and widths follow the joint fit; A45415 and A46215S give the parts.
import * as T from 'three'
import { box, drum, group, relief, both } from '../kit.ts'
import { fuse, painted, planting, sheet, slab, turned, type V3 } from '../southKit.ts'
import { ledge } from '../gardens.ts'
import { claustra, cloud, lamps, lettering, mix, plate, shade, spill, sweep } from './plumet.ts'

const wall = 0xf8f2e7,
  pale = 0xfcf8ee,
  timber = 0x75685a,
  frame = 0x2b3634
const s = 6.383,
  e = 1.142,
  r = 2.169
const g = s - e
const columns = [-4.16, -1.387, 1.387, 4.16]
const blossom = [0xc9574a, 0xe7b9a8, 0xd98a3e]
const slots: [number, number][] = [
  [22.84, 25.56],
  [19.37, 22.52],
  [16.65, 19.05],
  [13.77, 16.34],
  [11.15, 13.35],
  [8.5, 10.75],
]

function shaft() {
  const parts: T.BufferGeometry[] = []
  const corners: [number, number][] = [
    [-e, r],
    [e, r],
    [r, e],
    [r, -e],
    [e, -r],
    [-e, -r],
    [-r, -e],
    [-r, e],
  ]
  const top = 26.35
  const face = (
    a: number,
    u0: number,
    u1: number,
    y0: number,
    y1: number,
    back: number,
    paint = wall,
  ) => {
    const [x, z] = corners[a],
      [X, Z] = corners[(a + 1) % 8]
    const l = Math.hypot(X - x, Z - z),
      nx = -(Z - z) / l,
      nz = (X - x) / l
    parts.push(
      sheet(
        1,
        1,
        (u, v): V3 => {
          const t = u0 + (u1 - u0) * u
          return [x + (X - x) * t - nx * back, y0 + (y1 - y0) * v, z + (Z - z) * t - nz * back]
        },
        paint,
      ),
    )
  }
  for (let a = 0; a < 8; a++) {
    if (a !== 1) {
      face(a, 0, 1, 0, top, 0)
      continue
    }
    // The outward chamfer: a sunk strip holding six pierced panels.
    face(a, 0, 0.2, 0, top, 0)
    face(a, 0.8, 1, 0, top, 0)
    face(a, 0.2, 0.8, 0, 8.3, 0)
    face(a, 0.2, 0.8, 25.75, top, 0)
    face(a, 0.2, 0.8, 8.3, 25.75, 0.33, 0x3b3a34)
  }
  // Returns of the sunk strip and its cross bars, square to the chamfer.
  const turn = (q: T.BufferGeometry) => {
    const m = (e + r) / 2
    return q.rotateY(Math.PI / 4).translate(m, 0, m)
  }
  for (const i of both)
    parts.push(turn(slab(i * 0.445, 8.3, -0.17, 0.05, 17.45, 0.34, shade(wall, 0.8))))
  for (const [k, [, y]] of slots.entries()) {
    const next = k ? slots[k - 1][0] : 25.76
    parts.push(turn(slab(0, y, -0.12, 0.87, next - y, 0.22, wall)))
  }
  // Tooled band below the cap, then the splayed soffit, lamp line and dome.
  const oct = (r0: number, y0: number, r1: number, y1: number, paint: number, grain = 0) => {
    const k = 1 / Math.cos(Math.PI / 8)
    for (let a = 0; a < 8; a++) {
      const from = (a - 0.5) * (Math.PI / 4)
      const n = grain ? 28 : 1
      parts.push(
        sheet(
          n,
          grain || 1,
          (u, v): V3 => {
            const q = (r0 + (r1 - r0) * v) * k
            const x = Math.sin(from) * (1 - u) + Math.sin(from + Math.PI / 4) * u,
              z = Math.cos(from) * (1 - u) + Math.cos(from + Math.PI / 4) * u
            const bump = grain && u > 0 && u < 1 ? scale(u * 7, v * 5) : 0
            return [x * (q + bump), y0 + (y1 - y0) * v, z * (q + bump)]
          },
          paint,
        ),
      )
    }
  }
  // Overlapping scales in five courses, drawn from the 1925 night postcard.
  const scale = (x: number, y: number) => {
    const row = Math.floor(y + 1e-6),
      c = (((x + 0.5 * (row % 2)) % 1) + 1) % 1
    return 0.045 * Math.max(0, 1 - (y - row) - 0.55 * (2 * c - 1) ** 2)
  }
  oct(2.17, 26.3, 2.24, 26.4, pale)
  oct(2.19, 26.4, 2.27, 27.1, shade(wall, 0.96), 20)
  oct(2.27, 27.1, 2.4, 27.15, pale)
  // The rim steps out three times, with lamps under each step.
  oct(2.4, 27.15, 2.52, 27.2, shade(wall, 0.85))
  oct(2.52, 27.2, 2.54, 27.27, pale)
  oct(2.54, 27.27, 2.66, 27.3, shade(wall, 0.85))
  oct(2.66, 27.3, 2.68, 27.37, pale)
  oct(2.68, 27.37, 2.86, 27.42, shade(wall, 0.85))
  oct(2.86, 27.42, 2.88, 27.72, pale)
  oct(2.88, 27.72, 2.14, 27.86, pale)
  oct(2.14, 27.86, 2.1, 28.12, pale)
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI) / 11,
      b = ((i + 1) * Math.PI) / 11
    oct(2.1 * Math.cos(a), 28.12 + 0.8 * Math.sin(a), 2.1 * Math.cos(b), 28.12 + 0.8 * Math.sin(b), pale)
  }
  parts.push(
    turned(
      [
        [0.32, 28.91],
        [0, 28.94],
      ],
      8,
      pale,
    ),
  )
  const rim: V3[] = []
  for (let a = 0; a < 8; a++)
    for (let i = 0; i < 13; i++) {
      const from = (a - 0.5) * (Math.PI / 4),
        u = i / 13
      for (const [r, y] of [
        [2.54, 27.2],
        [2.68, 27.3],
        [2.87, 27.42],
      ]) {
        const q = r / Math.cos(Math.PI / 8)
        rim.push([
          q * (Math.sin(from) * (1 - u) + Math.sin(from + Math.PI / 4) * u),
          y,
          q * (Math.cos(from) * (1 - u) + Math.cos(from + Math.PI / 4) * u),
        ])
      }
    }
  parts.push(lamps(rim, 0.034))
  return fuse(...parts)
}
function screen() {
  const holes: [number, number, number, number][] = []
  // Alternating triangles meeting at a boss, read from A45489 and A45415.
  for (let i = 0; i < 5; i++) {
    const y = 0.1 + i * 0.18
    holes.push([-0.14, y - 0.005, 0.1, 3], [0.14, y - 0.005, 0.1, 3], [0, y + 0.055, 0.1, -3])
  }
  return claustra(
    0.84,
    1,
    0.07,
    pale,
    holes.map(([x, y, r, n]) => [x, y, r, n]),
  )
}

// Curved outline points used by the lamps.
function along(b: number, f: number, back: number, rad: number, y: number, step: number) {
  const pts: V3[] = []
  const side = f - rad - back,
    bend = (rad * Math.PI) / 2,
    front = 2 * (b - rad),
    total = 2 * side + 2 * bend + front
  for (let t = step / 2; t < total; t += step) {
    const u = Math.min(t, total - t),
      m = t > total / 2 ? 1 : -1
    if (u < side) pts.push([m * b, y, back + u])
    else if (u < side + bend) {
      const a = (u - side) / rad
      pts.push([m * (b - rad + rad * Math.cos(a)), y, f - rad + rad * Math.sin(a)])
    } else pts.push([m * (b - rad - (u - side - bend)), y, f])
  }
  return pts
}

function faceShell() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const front = 7.9
  // The tall wall, with three deep openings between fluted piers.
  const w = 0.818
  const edges = [-g, -2.774 - w, -2.774 + w, -w, w, 2.774 - w, 2.774 + w, g]
  for (let i = 0; i < 7; i += 2)
    add(slab((edges[i] + edges[i + 1]) / 2, 6, front - 0.3, edges[i + 1] - edges[i], 9.4, 0.6, wall))
  add(slab(0, 6, front - 0.3, 2 * g, 3.28, 0.6, wall))
  add(slab(0, 15.33, front - 0.3, 2 * g, 5, 0.6, wall))
  for (const c of [-2.774, 0, 2.774]) {
    for (const i of both) {
      for (let k = 0; k < 3; k++)
        add(
          slab(
            c + i * (w + 0.09 + k * 0.13),
            9,
            front + 0.03 - k * 0.012,
            0.075,
            6.65 + 0.12 * k,
            0.13 - 0.03 * k,
            pale,
          ),
        )
      add(slab(c + i * (w - 0.03), 9.28, front - 0.42, 0.06, 6.05, 0.3, shade(wall, 0.85)))
    }
    add(slab(c, 15.36, front + 0.02, 2 * w + 0.5, 0.16, 0.2, pale))
    add(slab(c, 9.08, front + 0.06, 2 * w + 0.35, 0.18, 0.3, pale))
    // Carved tablet over each window.
    add(slab(c, 16.05, front + 0.01, 2.05, 0.95, 0.06, shade(wall, 0.93)))
    for (const y of [16.02, 16.96]) add(slab(c, y, front + 0.04, 2.2, 0.07, 0.12, pale))
    for (const i of both) add(slab(c + i * 1.07, 16.02, front + 0.04, 0.07, 1, 0.12, pale))
    // A thin raised line with a canted foot frames each tablet, as in A45415.
    const ring: [number, number][] = [
      [-0.93, 16.78],
      [0.93, 16.78],
      [0.93, 16.36],
      [0.52, 16.2],
      [-0.52, 16.2],
      [-0.93, 16.36],
    ]
    for (const [i, [x, y]] of ring.entries()) {
      const [X, Y] = ring[(i + 1) % 6]
      const bar = new T.BoxGeometry(Math.hypot(X - x, Y - y) + 0.03, 0.03, 0.03).rotateZ(
        Math.atan2(Y - y, X - x),
      )
      add(painted(bar.translate(c + (x + X) / 2, (y + Y) / 2, front + 0.05), shade(wall, 0.8)))
    }
  }
  // Ribbon of small square lights below the restaurant.
  const lights = [-2.774, 0, 2.774].flatMap((c) => [c - 0.8, c, c + 0.8]).concat([-4.72, 4.72])
  add(slab(0, 17.28, front + 0.05, 2 * g, 0.14, 0.2, pale))
  add(slab(0, 18.5, front + 0.05, 2 * g, 0.14, 0.2, pale))
  for (const x of lights) {
    for (const i of both) add(slab(x + i * 0.36, 17.42, front + 0.04, 0.1, 1.08, 0.16, pale))
    add(
      slab(x, 17.42, front + 0.04, 0.72, 0.16, 0.16, pale),
      slab(x, 18.32, front + 0.04, 0.72, 0.18, 0.16, pale),
    )
  }
  // Four curved brackets carry the bay.
  for (const x of columns) {
    const q = new T.Shape()
    q.moveTo(7.8, 15.6)
    q.lineTo(8.02, 15.6)
    q.bezierCurveTo(8.16, 17, 8.42, 18.1, 8.72, 18.72)
    q.lineTo(9.1, 18.95)
    q.lineTo(9.12, 19.3)
    q.lineTo(7.8, 19.3)
    q.closePath()
    const b = new T.ExtrudeGeometry(q, { depth: 0.44, curveSegments: 8, bevelEnabled: false })
    // Shape x runs outward: swap it onto z.
    b.translate(0, 0, -0.22)
      .rotateY(-Math.PI / 2)
      .translate(x, 0, 0)
    add(painted(b, wall))
    for (const i of both) add(slab(x + i * 0.13, 15.7, 8.045, 0.02, 0.9, 0.02, shade(wall, 0.8)))
  }
  // Lower balcony: a panelled soffit, three rolls and a trough.
  const back = 7.6
  add(plate(5.68, 9.24, back, 1.35, 19.2, false, 0x8d877c))
  // Dark figured panels between the brackets.
  for (const [x, w] of [
    [-2.774, 2.2],
    [0, 2.2],
    [2.774, 2.2],
    [-4.95, 0.95],
    [4.95, 0.95],
  ]) {
    const n = Math.round(w * 14)
    add(
      sheet(
        n,
        14,
        (u, v): V3 => [x + (u - 0.5) * w, 19.17, 7.98 + 1.02 * v],
        (X, _y, z) => {
          const a = Math.sin((X - x) * 13) * Math.sin(z * 13) + 0.6 * Math.sin((X - x) * 26 + z * 9)
          return a > 0.25 ? 0x8b857b : 0x4a4844
        },
      ),
    )
  }
  const roll = (y: number, out: number, h: number): [number, number][] =>
    [0, 1, 2, 3, 4].map((i) => [out + 0.07 * Math.sin((i * Math.PI) / 4), y + (h * i) / 4])
  add(
    ...sweep(
      5.68,
      9.24,
      back,
      1.35,
      [
        [-0.06, 19.2],
        ...roll(19.24, 0, 0.16),
        ...roll(19.42, 0.05, 0.16),
        ...roll(19.6, 0.1, 0.17),
        [0.1, 19.9],
        [-0.05, 19.9],
      ],
      pale,
    ),
  )
  add(plate(5.63, 9.19, back, 1.35, 19.86, true, 0x6a5b43))
  add(
    lamps(along(5.73, 9.29, back, 1.4, 19.19, 0.19), 0.045),
    lamps(along(5.76, 9.32, back, 1.4, 19.41, 0.19), 0.022),
    lamps(along(5.81, 9.37, back, 1.42, 19.59, 0.19), 0.022),
  )
  // Glazed restaurant: sill, posts, lintel and curved corner lights.
  add(
    ...sweep(
      5.06,
      8.74,
      back,
      0.95,
      [
        [0.04, 19.8],
        [0.04, 20.02],
        [0.1, 20.02],
        [0.1, 20.1],
        [-0.08, 20.1],
      ],
      (_x, y) => (y < 20.4 ? 0xddd6c8 : timber),
    ),
  )
  add(
    ...sweep(
      5.06,
      8.74,
      back,
      0.95,
      [
        [-0.08, 22.02],
        [0.05, 22.02],
        [0.05, 22.2],
        [0.14, 22.36],
        [0.55, 22.5],
      ],
      timber,
    ),
  )
  // A pale screen with a thin rail stands behind the flowers.
  add(
    ...sweep(
      5.34,
      9,
      back,
      1.15,
      [
        [0, 19.86],
        [0, 20.44],
      ],
      0xe6e1d6,
      9,
    ),
    ...sweep(
      5.34,
      9,
      back,
      1.15,
      [
        [-0.02, 20.44],
        [0.025, 20.44],
        [0.025, 20.47],
        [-0.02, 20.47],
      ],
      0xf4f1ea,
      9,
    ),
    ...sweep(
      5.32,
      8.98,
      back,
      1.15,
      [
        [0, 20.44],
        [0, 19.86],
      ],
      0xd2cbbd,
      9,
    ),
  )
  for (const x of columns) {
    add(slab(x, 20, 8.72, 0.27, 2.4, 0.3, timber))
    add(slab(x, 20.5, 8.88, 0.1, 1.5, 0.05, shade(timber, 1.15)))
    // The head of each post tapers forward under the roof edge.
    for (let k = 0; k < 4; k++)
      add(
        slab(
          x,
          22.08 + k * 0.1,
          8.84 + k * 0.07,
          0.2 + k * 0.03,
          0.12,
          0.34 + k * 0.14,
          shade(timber, 1.05),
        ),
      )
  }
  // Oversailing roof edge and the terrace parapet.
  add(plate(5.76, 9.38, back, 1.5, 22.5, false, 0x877c69))
  add(
    ...sweep(
      5.76,
      9.38,
      back,
      1.5,
      [
        [0, 22.5],
        [0.1, 22.52],
        [0.16, 22.58],
        [0.14, 22.66],
        [0, 22.7],
        [-0.3, 22.8],
      ],
      pale,
    ),
  )
  add(plate(5.5, 9.1, back, 1.3, 22.79, true, 0xcfc4ae))
  add(lamps(along(5.87, 9.49, back, 1.6, 22.55, 0.2), 0.034))
  add(
    ...sweep(
      5.02,
      8.7,
      back,
      1.1,
      [
        [0, 22.78],
        [0, 23.36],
        [0.05, 23.36],
        [0.05, 23.46],
        [-0.12, 23.46],
        [-0.12, 22.78],
      ],
      wall,
    ),
  )
  for (const x of columns) add(slab(x, 22.8, 8.72, 0.2, 0.76, 0.2, pale))
  // Upper room, side cheeks and the dark pergola.
  add(slab(0, 22.7, 7.2, 2 * g, 0.7, 0.3, 0x5d5040), slab(0, 24.95, 7.2, 2 * g, 0.2, 0.4, 0x4d4336))
  for (const i of both) add(slab(i * 4.85, 22.7, 7.2, 0.8, 2.4, 0.4, 0x5d5040))
  for (const x of columns)
    add(slab(x, 23.3, 7.4, 0.2, 1.8, 0.2, 0x4c4336), slab(x, 25.02, 7.7, 0.14, 0.2, 2, 0x3d382f))
  for (const [x, w] of [
    [-2.774, 2.5],
    [0, 2.5],
    [2.774, 2.5],
  ]) {
    add(slab(x, 24.2, 7.38, w, 0.09, 0.1, 0x453d31))
    for (let k = -1; k <= 1; k++) add(slab(x + k * 0.62, 23.4, 7.38, 0.06, 1.65, 0.1, 0x453d31))
  }
  add(slab(0, 25.12, 8.55, 2 * g + 0.2, 0.2, 0.12, 0x35312a))
  add(
    lamps(
      Array.from({ length: 52 }, (_, i): V3 => [-g + 0.15 + i * 0.2, 25.1, 8.62]),
      0.026,
    ),
  )
  for (let i = 0; i <= 21; i++) {
    const b = new T.BoxGeometry(0.06, 0.1, 2.9)
      .rotateX(-0.14)
      .translate(-g + 0.12 + i * 0.488, 25.47, 7.75)
    add(painted(b, 0x38332b))
  }
  return fuse(...parts)
}

const pane = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  paint: (u: number, v: number) => number,
  nu = 1,
  nv = 1,
) =>
  sheet(
    nu,
    nv,
    (u, v): V3 => [x + (u - 0.5) * w, y + v * h, z],
    (X, Y) => paint((X - x) / w + 0.5, (Y - y) / h),
  )
function faceGlass() {
  const parts: T.BufferGeometry[] = []
  // Leaded windows. A stem with opening leaves repeats up each light.
  for (const [i, c] of [-2.774, 0, 2.774].entries()) {
    parts.push(
      pane(
        c,
        9.28,
        7.5,
        1.6,
        6.05,
        (u, v) => {
          const x = Math.abs(u - 0.5) * 1.6,
            y = v * 6.05
          const leaf = (y * 0.72 + i * 0.3) % 1
          const curve = Math.abs(x - 0.72 * Math.sqrt(leaf) + 0.1 * Math.sin(y * 9))
          const bar = Math.min(Math.abs(((y + 0.5) % 1) - 0.5), Math.abs(x))
          if (x > 0.72) return Math.sin(y * 16) > 0 ? 0xa9b2b0 : 0x56626a
          if (curve < 0.045 || bar < 0.022) return 0x33434c
          const t = cloud(x * 5 + i, y * 2.3)
          return curve < 0.16 ? mix(0x71807f, 0x8f9285, t) : mix(0x3b4c5a, 0x64788a, 1.3 * t - 0.1)
        },
        24,
        88,
      ),
    )
  }
  const dim = (u: number, v: number) => mix(0x20292b, 0x4d5b5d, v * v + 0.2 * u)
  for (const x of [-2.774, 0, 2.774].flatMap((c) => [c - 0.8, c, c + 0.8]).concat([-4.72, 4.72]))
    parts.push(pane(x, 17.55, 7.93, 0.66, 0.8, dim), slab(x, 17.97, 7.94, 0.62, 0.035, 0.03, frame))
  // Three wide sashes. Upper lights are screened, lower ones open to the room.
  for (const [i, c] of [-2.774, 0, 2.774].entries()) {
    parts.push(
      pane(
        c,
        20.1,
        8.55,
        2.5,
        1.12,
        (_u, v) => (i === 2 ? mix(0xcfcdc4, 0xb9bab3, v) : mix(0x1c2021, 0x35332d, v)),
        1,
        1,
      ),
    )
    parts.push(
      pane(c, 21.22, 8.58, 2.5, 0.78, (_u, v) =>
        i === 2 ? mix(0x1d2424, 0x30383a, v) : mix(0xcfcdc4, 0xb0b2ad, v),
      ),
    )
    for (let k = 0; k <= 4; k++)
      if (i < 2 || k !== 2)
        parts.push(
          slab(
            c - 1.2 + k * 0.6,
            i === 2 ? 20.1 : 21.22,
            8.62,
            0.045,
            i === 2 ? 1.12 : 0.78,
            0.07,
            frame,
          ),
        )
      else
        parts.push(
          slab(c, 21.22, 8.6, 0.05, 0.78, 0.05, 0x9a9a92),
          slab(c, 20.1, 8.6, 0.035, 1.12, 0.04, frame),
        )
    for (const y of [20.08, 21.19, 21.98]) parts.push(slab(c, y, 8.62, 2.52, 0.06, 0.07, frame))
    for (const j of both) parts.push(slab(c + j * 1.22, 20.1, 8.62, 0.09, 1.92, 0.07, frame))
    parts.push(
      pane(
        c,
        23.35,
        7.32,
        2.5,
        1.72,
        (u, v) =>
          v < 0.52 || [0b0011, 0b1011, 0b0010][i] & (1 << Math.floor(u * 3.99))
            ? mix(0xd2cfc4, 0xb4b5ae, v)
            : 0x24292a,
        8,
        12,
      ),
    )
  }
  parts.push(
    ...sweep(
      4.94,
      8.5,
      7.7,
      0.95,
      [
        [-0.06, 20.1],
        [-0.06, 21.3],
      ],
      0xb3b4ad,
    ),
  )
  parts.push(
    ...sweep(
      4.94,
      8.5,
      7.7,
      0.95,
      [
        [-0.06, 21.3],
        [-0.06, 22.02],
      ],
      0xc6c5bc,
    ),
  )
  parts.push(
    ...sweep(
      4.94,
      8.5,
      7.7,
      0.95,
      [
        [-0.03, 21.27],
        [-0.03, 21.34],
      ],
      frame,
    ),
  )
  for (const i of both)
    for (const a of [0.25, 0.8, 1.35])
      parts.push(
        slab(i * (4.05 + 0.93 * Math.cos(a)), 20.1, 7.73 + 0.93 * Math.sin(a), 0.05, 1.92, 0.05, frame),
      )
  const q = fuse(...parts)
  q.name = 'glazed tower'
  return q
}

// Avenue-side entrance: a trough canopy, tiled awning and a restaurant front.
function entrance() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const o = 12.84
  add(slab(0, 0, 10.8, 13.6, 0.12, 4.9, 0xd9cfbc))
  for (const i of both) {
    add(
      slab(i * 5.9, 0, o, 0.92, 6.9, 0.92, wall),
      slab(i * 5.9, 0, o, 1.04, 0.5, 1.04, shade(wall, 0.88)),
    )
    for (const [y, w] of [
      [6.5, 1.04],
      [7.32, 1.16],
      [6.92, 1.3],
    ])
      add(slab(i * 5.9, y, o, w, 0.2, w, pale))
    for (let k = -2; k <= 2; k++) add(slab(i * 7.2 + k * 0.29, 0.9, 12.46, 0.05, 2.85, 0.07, 0x6b5a44))
    for (const y of [0.9, 1.85, 3]) add(slab(i * 7.2, y, 12.46, 1.15, 0.06, 0.06, 0x6b5a44))
    add(
      slab(i * 7.2, 0.72, 12.5, 1.5, 0.18, 0.3, pale),
      slab(i * 7.2, 0, 12.42, 1.86, 0.5, 0.1, shade(wall, 0.86)),
    )
    add(
      slab(i * 7.2, 4.5, 12.42, 1.4, 0.8, 0.07, shade(wall, 0.94)),
      slab(i * 7.2, 5.6, 12.5, 1.9, 0.12, 0.24, pale),
    )
    // Wings return to the shafts beside each pier.
    add(slab(i * 7.2, 0, 10.6, 1.8, 5.85, 3.6, wall), slab(i * 7.2, 5.85, 10.7, 2, 0.6, 4, pale))
    add(
      slab(i * 7.2, 0.9, 12.41, 1.15, 2.85, 0.04, 0x2b3434),
      slab(i * 7.2, 3.75, 12.5, 1.2, 0.16, 0.2, pale),
    )
  }
  add(
    slab(0, 5.62, 10.45, 11, 0.22, 4, 0xe5dcc8),
    slab(0, 5.84, 12.15, 10.9, 0.55, 0.7, pale),
    slab(0, 6.3, 12.15, 11, 0.12, 0.84, pale),
  )
  for (let i = -5; i <= 5; i++) add(slab(i, 5.45, 12.4, 0.2, 0.3, 0.5, wall))
  // Shop wall, three wide bays under a dark header.
  add(slab(0, 0, 8.75, 10.9, 5.7, 0.3, 0xd6c8ae), slab(0, 4.62, 8.93, 10.6, 0.62, 0.06, 0xe2d6bd))
  for (const x of columns.concat([-5.3, 5.3])) add(slab(x, 0.1, 9, 0.3, 4.6, 0.26, 0xb4a184))
  for (const c of [-2.774, 0, 2.774]) {
    add(slab(c, 0.12, 8.94, 2.4, 0.7, 0.1, 0x7e6c52), slab(c, 3.3, 8.98, 2.4, 0.1, 0.08, 0x54452f))
    for (let k = -1; k <= 1; k++) add(slab(c + k * 0.8, 0.8, 8.98, 0.07, 3.75, 0.08, 0x54452f))
  }
  add(slab(0, 4.68, 8.98, 10.4, 0.5, 0.04, 0x453a2c))
  for (const [x, t] of [
    [-3.5, 'VINS'],
    [0, 'RESTAURANT'],
    [3.5, 'DE FRANCE'],
  ] as const)
    add(...lettering(t, x, 4.77, 9.02, 0.32, 0xd9bd78))
  return fuse(...parts)
}
// Timber balustrade with cut-out lettering, on the avenue terrace in A46215S.
function terrace() {
  const wood = 0x8a7a63,
    parts: T.BufferGeometry[] = []
  for (const y of [23.46, 24.02]) parts.push(slab(0, y, 8.78, 8.6, 0.09, 0.12, wood))
  for (const x of [-4.25, ...columns.slice(1, 3), 4.25])
    parts.push(slab(x, 23.4, 8.78, 0.18, 0.92, 0.2, wood))
  for (let i = 0; i < 44; i++)
    parts.push(slab((i - 21.5) * 0.19, 23.5, 8.74, 0.035, 0.52, 0.03, 0x4a4032))
  parts.push(...lettering('RESTAURANT', 0, 23.57, 8.82, 0.42, 0xb09f84))
  return fuse(...parts)
}
// The free fronts: three doors under a planted cornice. Only the wall's outline
// shows in the plates, so the joinery follows the avenue front.
function service() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const z = 8.45
  add(slab(0, 0, 8.05, 10.6, 5.9, 0.8, wall), slab(0, 0, 8.1, 10.76, 0.7, 0.86, shade(wall, 0.86)))
  const prof: [number, number][] = [
    [0, 5.5],
    [0.1, 5.56],
    [0.14, 5.7],
    [0.5, 5.86],
    [0.5, 6.02],
    [0.44, 6.08],
    [0.44, 6.46],
    [0.5, 6.46],
    [0.5, 6.54],
    [0.3, 6.54],
  ]
  add(...sweep(5.32, z, 7.7, 0.3, prof, pale, 4), plate(5.3, z + 0.4, 7.7, 0.3, 6.48, true, 0x5f5039))
  for (const x of [-2.774, 0, 2.774]) {
    add(
      slab(x, 0.1, z + 0.01, 1.7, 3.7, 0.04, 0x222b2b),
      slab(x, 0.02, z + 0.25, 2.3, 0.12, 0.6, 0xc4b9a6),
    )
    for (const i of both) {
      for (let k = 0; k < 3; k++)
        add(slab(x + i * (0.9 + 0.11 * k), 0, z + 0.12 - k * 0.04, 0.11, 3.95 + 0.11 * k, 0.24, pale))
      // Leaves with kick panels, rails and a bronze pull.
      add(
        slab(x + i * 0.42, 0.14, z + 0.05, 0.8, 0.85, 0.06, 0x5d4b38),
        slab(x + i * 0.42, 0.26, z + 0.09, 0.56, 0.6, 0.03, 0x6d5943),
      )
      for (const u of [0.06, 0.42, 0.79]) add(slab(x + i * u, 0.14, z + 0.06, 0.06, 2.8, 0.07, 0x5d4b38))
      add(slab(x + i * 0.12, 1.15, z + 0.13, 0.03, 0.4, 0.04, 0xb09058))
    }
    add(
      slab(x, 2.9, z + 0.07, 1.7, 0.1, 0.1, 0x5d4b38),
      slab(x, 1.9, z + 0.05, 1.7, 0.05, 0.06, 0x5d4b38),
    )
    for (let k = -3; k <= 3; k++) add(slab(x + k * 0.24, 3, z + 0.05, 0.03, 0.8, 0.04, 0x8a7450))
    for (let k = 0; k < 3; k++)
      add(slab(x, 3.8 + 0.11 * k, z + 0.12 - k * 0.04, 1.9 + 0.22 * k, 0.11, 0.24, pale))
    add(slab(x, 4.28, z + 0.2, 2.5, 0.12, 0.44, pale))
  }
  for (const x of [-4.95, -1.387, 1.387, 4.95]) {
    add(slab(x, 0.7, z + 0.03, 0.34, 4.8, 0.08, pale), slab(x, 5.1, z + 0.06, 0.44, 0.34, 0.14, pale))
    add(
      slab(x, 3.2, z + 0.16, 0.12, 0.3, 0.2, 0x4c4a40),
      turned(
        [
          [0, 3.44],
          [0.11, 3.5],
          [0.14, 3.64],
          [0.1, 3.8],
          [0, 3.84],
        ],
        10,
        0xf4ead0,
      ).translate(x, 0, z + 0.26),
    )
  }
  return fuse(...parts)
}
function entranceGlass() {
  const q = fuse(
    ...[-2.774, 0, 2.774].map((c) =>
      pane(
        c,
        0.82,
        8.92,
        2.4,
        3.75,
        (u, v) => mix(0x1d2423, 0x5a5b4d, 0.8 * v * v + 0.2 * Math.abs(u - 0.5)),
        4,
        5,
      ),
    ),
  )
  q.name = 'glazed entrance'
  return q
}

export function tufts(
  y: number,
  z: number,
  from: number,
  to: number,
  hang: 'short' | 'long' = 'short',
  seed = 0,
) {
  const n = Math.max(1, Math.round((to - from) / 1.6))
  for (let i = 0; i < n; i++) {
    const k = (i * 2 + seed) % 3
    relief(
      'spill-' + hang + k,
      () => spill(11 + k * 7, blossom, hang === 'long' ? 0.8 : 0.32),
      from + ((i + 0.5) * (to - from)) / n,
      y,
      z,
      1.05,
      1,
      1,
      0xffffff,
    )
  }
}
// Faces are numbered by the bearing they look toward: 0 south, 90 west in kit terms.
export function wineTower(avenue: number, gallery: number) {
  box(0, 0, 0, 15.2, 6.2, 15.2, wall)
  box(0, 6, 0, 13.9, 16.8, 13.9, wall)
  box(0, 22.8, 0, 14.4, 2.3, 14.4, wall)
  box(0, 25.1, 0, 16.2, 0.22, 16.2, 0xb8ad9a)
  box(0, 25.26, 0, 6.4, 0.75, 6.4, wall)
  box(0, 26, 0, 7.4, 0.16, 7.4, pale)
  for (const a of [0, 90, 180, 270])
    group(0, 0, 0, a, () => {
      relief('tower-face', faceShell, 0, 0, 0, 1, 1, 1, 0xffffff)
      relief('tower-glass', faceGlass, 0, 0, 0, 1, 1, 1, 0xffffff)
      relief('tower-shaft', shaft, s, 0, s, 1, 1, 1, 0xffffff)
      group(s + (e + r) / 2, 0, s + (e + r) / 2, -45, () => {
        for (const [y, Y] of slots) relief('tower-screen', screen, 0, y, -0.21, 1, Y - y, 1, 0xffffff)
      })
      // Wallflowers stand low behind the rolls, and separate plants climb down
      // the pale parapet above.
      ledge(0, 19.84, 9.2, 9.4, { depth: 0.22, rise: 0.3, drop: 0.05, flowers: 'salmon', bloom: 0.55 })
      if (a === avenue) relief('tower-terrace', terrace, 0, 0, 0, 1, 1, 1, 0xffffff)
      else
        for (const [k, x] of [-4.2, -2.9, -1.5, -0.7, 0.6, 1.7, 2.9, 4.1].entries())
          ledge(x, 23.42, 8.78, 0.5 + 0.35 * ((k * 5) % 3), {
            depth: 0.16,
            rise: 0.22,
            drop: 0.5,
            flowers: 'pale',
            bloom: 0.1,
          })
      if (a === avenue) {
        relief('tower-entrance', entrance, 0, 0, 0, 1, 1, 1, 0xffffff)
        relief('tower-entrance-glass', entranceGlass, 0, 0, 0, 1, 1, 1, 0xffffff)
        relief('gallery-awning', awning, 0, 0, 12.84, 10.7 / 6.36, 1, 1, 0xffffff)
        tufts(6.42, 12.5, -5.3, 5.3, 'long')
        for (const i of both) {
          tufts(6.45, 12.6, i * 7.2 - 0.9, i * 7.2 + 0.9)
          planting('ball', i * 5.9, 7.12, 12.84, 1.2, 1.45, 1.2)
        }
      } else if (a !== gallery) {
        relief('tower-service', service, 0, 0, 0, 1, 1, 1, 0xffffff)
        tufts(6.5, 8.7, -5, 5)
      }
    })
  drum(0, 26.24, 0, 0.6, 0.5, pale, 8, 0.6)
}

// The tiled lip and pierced beam shared by the galleries, one bay of 6.36 m.
// The post line is z = 0 and the eave overhangs it.
export function awning() {
  const parts: T.BufferGeometry[] = [],
    L = 6.36,
    n = 14
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const iron = 0x5b5650
  // A broad lower chord, the pierced web and a thin upper chord.
  add(slab(0, 4.86, 0, L, 0.15, 0.34, 0x4d4843), slab(0, 5.5, 0, L, 0.05, 0.2, 0x4a453f))
  const holes: [number, number, number, number][] = [],
    w = (L - 0.36) / n
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w
    holes.push([x, 0.245, 0.155, 18])
    if (i) for (const j of both) holes.push([x - w / 2, 0.245 + j * 0.155, 0.072, j > 0 ? -3 : 3])
  }
  add(claustra(L, 0.49, 0.05, iron, holes).translate(0, 5.01, -0.02))
  // A plain block over each post.
  for (const i of both) add(slab(i * (L / 2 - 0.1), 5.0, 0, 0.2, 0.5, 0.16, 0x57524c))
  const slope = (
    o: number,
    y: number,
    O: number,
    Y: number,
    paint: number | ((x: number, y: number, z: number) => number),
    n = 1,
  ) => add(sheet(n, 1, (u, v): V3 => [(u - 0.5) * L, y + (Y - y) * v, o + (O - o) * v], paint))
  // Soffit in burnt orange, a fillet, then brackets in the shadow of the fascia.
  slope(0.06, 5.52, 0.9, 5.1, (x) => mix(0xc98350, 0xb0703f, 0.5 + 0.5 * Math.sin(x * 3)), 24)
  slope(0.9, 5.1, 0.9, 5.06, 0x3d2c22)
  slope(0.9, 5.06, 0.95, 5.04, 0x8d6e52)
  slope(0.95, 5.04, 1.34, 5.0, 0x2e2621)
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (L / n)
    const q = new T.Shape()
    q.moveTo(0.94, 5.05)
    q.lineTo(0.94, 4.97)
    q.quadraticCurveTo(1.12, 4.95, 1.24, 4.86)
    q.lineTo(1.33, 4.86)
    q.lineTo(1.33, 5.02)
    q.closePath()
    const b = new T.ExtrudeGeometry(q, { depth: 0.15, curveSegments: 4, bevelEnabled: false })
    add(
      painted(
        b
          .translate(0, 0, -0.075)
          .rotateY(-Math.PI / 2)
          .translate(x, 0, 0),
        0x3b3029,
      ),
    )
    // A lamp hangs from the nose of each bracket.
    add(
      turned(
        [
          [0, 4.81],
          [0.017, 4.825],
          [0.02, 4.845],
          [0.012, 4.87],
        ],
        7,
        0xb5a894,
      ).translate(x, 0, 1.24),
    )
  }
  // Fascia of terracotta slabs, their joints left open.
  add(slab(0, 4.86, 1.345, L, 0.19, 0.015, 0x3a2219))
  for (let i = 0; i < 2 * n; i++) {
    const t = cloud(i * 3.1, 2)
    add(
      slab(
        (i - n + 0.5) * (L / 2 / n),
        4.86,
        1.36,
        L / 2 / n - 0.022,
        0.19,
        0.03,
        mix(0xab8878, 0xcbac9b, t),
      ),
    )
  }
  // Red cornice in three fillets.
  slope(1.375, 5.05, 1.41, 5.08, 0x4e3129)
  slope(1.41, 5.08, 1.41, 5.12, 0x72483d)
  slope(1.41, 5.12, 1.44, 5.14, 0x452b24)
  slope(1.44, 5.14, 1.47, 5.19, 0x6b4238)
  slope(1.47, 5.19, 1.44, 5.2, 0x3f2822)
  // Flat white tiles in six courses, each with a raised lip on its neighbour.
  const m = 28,
    courses = 6
  for (let k = 0; k < courses; k++)
    for (let i = 0; i < m; i++) {
      const t = cloud(i * 2.7 + k, k * 3.3),
        x = (i - (m - 1) / 2 + 0.5 * (k % 2)) * (L / m)
      if (x > L / 2) continue
      const z = 1.5 - k * 0.41,
        y = 5.215 + k * 0.128 + 0.012 * t
      const tone = mix(0xf1ebdf, 0xcfc2b0, t)
      const tile = new T.BoxGeometry(L / m - 0.014, 0.024, 0.46).rotateX(0.302)
      add(painted(tile.translate(x, y + 0.075, z - 0.22), tone))
      if (!k) add(slab(x + L / m / 2, y, z - 0.03, 0.035, 0.05, 0.09, shade(tone, 0.94)))
    }
  slope(1.44, 5.18, -0.9, 5.9, 0x8f8577)
  // Round lamps along the edge, clear of the tiles in A45557S and A45594S.
  for (let i = 0; i < 2 * n; i++)
    add(
      painted(
        new T.SphereGeometry(0.03, 7, 5).translate((i - n + 0.5) * (L / 2 / n), 5.335, 1.475),
        0xfffbef,
      ),
    )
  return fuse(...parts)
}
