import { layer, type Mold } from './geometry/mold.ts'
import inlays from './britishInlays.json' with { type: 'json' }
import { sconces } from './britishStandards.ts'
import * as T from 'three'
import { box, both, relief, group } from './kit.ts'

const tau = Math.PI * 2
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
const cream = 0xeee6d9,
  butter = 0xc6ae7a,
  gold = 0xc79d5d,
  umber = 0x735844,
  dark = 0x372e29,
  steel = 0x938f82,
  slate = 0x575459
const path = <A>(n: number, at: (i: number) => A) => Array.from({ length: n + 1 }, (_, i) => at(i))
function reveal(m: Map<number, Mold>) {
  const shell = layer(m, 0xaa9276),
    rim = layer(m, umber),
    pale = layer(m, cream)
  const surf = (a: number, t: number) =>
    V((2.31 - 0.56 * t) * Math.cos(a), 6.58 + (3.07 - 0.91 * t) * Math.sin(a), -0.901 * t)
  const along = (x: number, y: number, z: number, a: number) =>
    V(x * Math.cos(a), 6.58 + y * Math.sin(a), z)
  const n = 64
  // Counterclockwise seen from the street. Inwards on the splayed sides.
  shell.span(n, (i) => [surf((Math.PI * i) / n, 0), surf((Math.PI * i) / n, 1)])
  rim.span(n, (i) => [surf((Math.PI * i) / n, 1), along(1.75, 2.16, -1.106, (Math.PI * i) / n)])
  pale.cord(
    path(n, (i) => surf((Math.PI * i) / n, 0)),
    0.037,
    8,
  )
  rim.cord(
    path(n, (i) => surf((Math.PI * i) / n, 1)),
    0.023,
    6,
  )
  for (const s of both) {
    const line = (x: number, y: number, z: number) => V(s * x, y, z)
    shell.span(1, (i) => [line(2.31, 1 + 5.58 * i, 0), line(1.75, 1 + 5.58 * i, -0.901)], s < 0)
    rim.span(1, (i) => [line(1.75, 1 + 5.58 * i, -0.901), line(1.75, 1 + 5.58 * i, -1.106)], s < 0)
    pale.line(
      [
        [s * 2.31, 1, 0],
        [s * 2.31, 6.58, 0],
      ],
      0.037,
      8,
    )
  }
  // Each setting is built in the tangent plane of the return.
  let badge = 0
  const roundel = (p: T.Vector3, U: T.Vector3, B: T.Vector3) => {
    const N = U.clone().cross(B).normalize()
    const at = (a: number, r: number, h: number) =>
      p
        .clone()
        .addScaledVector(U, r * Math.cos(a))
        .addScaledVector(B, r * Math.sin(a))
        .addScaledVector(N, h)
    const ring = (b: Mold, r: number, h: number, thick: number) =>
      b.cord(
        path(32, (i) => at((tau * i) / 32, r, h)),
        thick,
      )
    const scale = badge < 8 ? 1 : 0.855
    const enamel = layer(m, 0x776d60),
      stone = layer(m, steel)
    ring(rim, 0.32 * scale, 0.029, 0.024)
    ring(stone, 0.29 * scale, 0.04, 0.012)
    ring(enamel, 0.27 * scale, 0.045, 0.009)
    const centre = enamel.vertex(at(0, 0, 0.036))
    for (let i = 0; i < 32; i++) enamel.vertex(at((tau * i) / 32, 0.307 * scale, 0.036))
    for (let i = 0; i < 32; i++) enamel.indices.push(centre, centre + i + 1, centre + 1 + ((i + 1) % 32))
    // A45534 left jamb and soffit, A45536 right. These contours retain
    // the resolved light islands, without assigning identities or words.
    const paleInlay = layer(m, 0xb1b5aa)
    for (const rings of inlays[badge++]) {
      const points = rings.map((coords) =>
        Array.from(
          { length: coords.length / 2 },
          (_, i) => new T.Vector2(coords[i * 2], coords[i * 2 + 1]),
        ),
      )
      const faces = T.ShapeUtils.triangulateShape(points[0], points.slice(1))
      const verts = points
        .flat()
        .map(({ x, y }) =>
          paleInlay.vertex(at(Math.atan2(y, x), (0.286 * scale * Math.hypot(x, y)) / 48, 0.039)),
        )
      for (const [a, b, c] of faces) paleInlay.indices.push(verts[a], verts[b], verts[c])
    }
  }
  for (const s of both) {
    for (const y of [2.07, 3.6, 5.14, 6.655])
      roundel(
        V(2.035 * s, y, -0.44),
        V(0.53 * s, 0, 0.848)
          .normalize()
          .multiplyScalar(0.78),
        V(0, s, 0),
      )
  }
  for (const a of [Math.PI / 4, Math.PI / 2, Math.PI * 0.75]) {
    const u = surf(a + 0.002, 0.5)
      .sub(surf(a - 0.002, 0.5))
      .normalize()
    const n = u
      .clone()
      .cross(surf(a, 1).sub(surf(a, 0)))
      .normalize()
    roundel(surf(a, 0.5), u, n.cross(u))
  }
}

function grille(m: Map<number, Mold>) {
  const pale = layer(m, cream),
    lit = layer(m, butter),
    edge = layer(m, umber)
  const arc = (rx: number, ry: number, z: number, a: number) =>
    V(rx * Math.cos(a), 6.18 + ry * Math.sin(a), z)
  const backing = layer(m, slate)
  const apex = backing.vertex(arc(0, 0, -1.56, 0))
  for (let i = 0; i <= 48; i++) {
    const point = backing.vertex(arc(1.09, 1.712, -1.56, (Math.PI * i) / 48))
    if (i) backing.indices.push(apex, point - 1, point)
  }
  const recess = layer(m, 0x62716e)
  recess.span(56, (i) => [
    arc(1.084, 1.727, -1.196, (Math.PI * i) / 56),
    arc(1.065, 1.71, -1.57, (Math.PI * i) / 56),
  ])
  for (const [r, h, z, th] of [
    [1.08, 1.732, -1.19, 0.043],
    [1.145, 1.802, -1.2, 0.025],
  ]) {
    pale.cord(
      path(48, (i) => arc(r, h, z, (Math.PI * i) / 48)),
      th,
      8,
    )
  }
  const ray = (i: number) =>
    arc(i % 2 === 0 ? 1.523 : 1.232, i % 2 === 0 ? 2.227 : 1.87, -1.182, (Math.PI * i) / 28)
  const screen = layer(m, cream)
  // Serrated metal band. The points and edges read against a pale screen.
  screen.span(56, (i) => [
    arc(1.766, 2.64, -1.24, (Math.PI * i) / 56),
    arc(1.1, 1.742, -1.24, (Math.PI * i) / 56),
  ])
  lit.span(28, (i) => [ray(i), arc(1.12, 1.762, -1.18, (Math.PI * i) / 28)])
  edge.cord(path(28, ray), 0.014)
  for (const b of [0, 0.056]) {
    edge.cord(
      path(28, (i) =>
        arc((i % 2 === 0 ? 1.68 : 1.57) + b, (i % 2 === 0 ? 2.5 : 2.36) + b, -1.2, (Math.PI * i) / 28),
      ),
      b ? 0.013 : 0.024,
    )
  }
  // Narrow six-lobed lattice. Clip each curved segment where it enters
  // the rim. The nodes are connected by slender raised collars.
  pale.cord(
    path(56, (i) => arc(1.063, 1.712, -1.469, (Math.PI * i) / 56)),
    0.032,
    8,
  )
  const dx = 0.169,
    dy = 0.324,
    first = 6.219
  const inner = (x: number, y: number) => Math.hypot(x / 1.065, (y - 6.18) / 1.712)
  pale.line(
    [
      [-1.076, first, -1.469],
      [1.076, first, -1.469],
    ],
    0.025,
  )
  const bars = layer(m, steel)
  for (const row of [2, 4]) {
    const y = first + row * dy
    const r = 1.065 * Math.sqrt(1 - ((y - 6.18) / 1.712) ** 2)
    bars.line(
      [
        [-r, y, -1.505],
        [r, y, -1.505],
      ],
      0.013,
    )
  }
  // Follow each wire from the base into the arch. A shared row of
  // paired eyelets ties the two wires together at every intersection.
  for (let row = 0; row <= 5; row++)
    for (let col = -7; col <= 7; col++) {
      if ((row + col) % 2 === 0) continue
      const x = col * dx,
        y = first + dy * row
      if (inner(x, y) < 0.98 && row > 0) {
        for (const side of both)
          pale.cord(
            path(8, (k) => {
              const a = (k * tau) / 8
              return V(x + side * (0.024 + 0.023 * Math.cos(a)), y + 0.033 * Math.sin(a), -1.452)
            }),
            0.014,
            5,
          )
        pale.line(
          [
            [x, y - 0.045, -1.45],
            [x, y + 0.072, -1.45],
          ],
          0.015,
          5,
        )
      }
      for (const s of both) {
        const pts: T.Vector3[] = []
        const sample = (t: number) =>
          V(x + s * (dx * t + 0.025 * Math.sin(Math.PI * t)), y + dy * t, -1.471)
        const inside = (v: T.Vector3) => inner(v.x, v.y) <= 1
        let prev = sample(0)
        for (let k = 0; k <= 6; k++) {
          const p = sample(k / 6)
          if (inside(p) !== inside(prev)) {
            let a = 0,
              b = 1
            for (let j = 0; j < 9; j++) {
              const t = (a + b) / 2
              if (inside(prev.clone().lerp(p, t)) === inside(prev)) a = t
              else b = t
            }
            pts.push(prev.clone().lerp(p, (a + b) / 2))
          }
          if (inside(p)) pts.push(p)
          prev = p
        }
        if (pts.length > 1 && pts[0].distanceTo(pts.at(-1)!) > 0.018) pale.cord(pts, 0.017, 6)
      }
    }
}
export function portal() {
  const m = new Map<number, Mold>()
  const setbackCorrection = 0.156
  group(0, 0, setbackCorrection, 0, () => {
    grille(m)
    threshold(m)
  })
  // Front of inner screen sits just behind the narrow throat.
  for (const b of m.values()) for (let i = 2; i < b.p.length; i += 3) b.p[i] += setbackCorrection
  reveal(m)
  sconces(m)
  for (const [c, b] of m)
    relief(
      'portal' + c,
      () => {
        const surface = b.geometry()
        surface.name = 'British entrance'
        return surface
      },
      0,
      0,
      0,
      1,
      1,
      1,
      c,
    )
}

// The stained centre light, continuous jamb frieze, folding leaf and
// wave-profile canopy follow the boundaries in A45534 and A45535.
function threshold(m: Map<number, Mold>) {
  const pale = layer(m, cream),
    band = layer(m, gold),
    edge = layer(m, umber),
    black = layer(m, dark)
  for (const s of both) {
    box(1.417 * s, 1, -1.295, 0.735, 5.25, 0.12, cream)
    box(1.065 * s, 1, -1.24, 0.078, 5.1, 0.115, umber)
    box(1.058 * s, 1, -1.51, 0.08, 5.1, 0.64, 0x62716e)
    box(1.018 * s, 1, -1.19, 0.042, 5.1, 0.08, butter)
    const zig = (i: number, dx: number) =>
      V((1.594 + dx + 0.058 * (i % 2 ? 1 : -1)) * s, 1 + 0.25 * i, -1.207)
    for (const d of [0, 0.074])
      band.cord(
        path(20, (i) => zig(i, d)),
        d ? 0.014 : 0.029,
      )
    for (let i = 0; i < 9; i++) {
      const point = (t: number) =>
        V(1.344 * s + 0.136 * Math.cos(t), 1.28 + i * 0.543 + 0.193 * Math.sin(t), -1.178)
      band.cord(
        path(20, (j) => point((tau * j) / 20)),
        0.012,
        5,
      )
      for (const dx of [-0.07, 0.07]) {
        band.cord(
          path(10, (j) =>
            V(
              1.344 * s + dx * Math.sin((j * Math.PI) / 10),
              1.28 + i * 0.543 - 0.176 * Math.cos((j * Math.PI) / 10),
              -1.19,
            ),
          ),
          0.012,
          5,
        )
      }
    }
    pale.line(
      [
        [1.344 * s, 1, -1.088],
        [1.344 * s, 5.99, -1.088],
      ],
      0.054,
      10,
    )
    edge.line(
      [
        [1.344 * s, 5.75, -1.088],
        [1.344 * s, 6.055, -1.088],
      ],
      0.073,
      10,
    )
  }
  // The two jambs and end of the recess enclose the dark interior.
  casework(m)
  box(0, 5.78, -1.47, 2.13, 0.46, 0.58, 0x302526)
  box(0, 5.78, -1.161, 2.08, 0.075, 0.054, umber)
  // Opening leaf turns into the entrance, revealing its panelled face.
  for (const side of both) {
    const turn = side > 0 ? 0.023 : 0.346,
      depth = Math.sqrt(1 - turn * turn)
    const leaf = (x: number, y: number, z: number) =>
      V(side * (1.018 - turn * x - depth * z), y, -1.542 - depth * x + turn * z)
    const quad = (b: Mold, a: number, bot: number, r: number, top: number, z: number) =>
      b.span(1, (i) => [leaf(i ? r : a, bot, z), leaf(i ? r : a, top, z)], side > 0)
    const oak = side > 0 ? edge : layer(m, 0xaa9276),
      field = side > 0 ? black : band
    quad(oak, 0, 1, 1, 5.75, 0)
    quad(oak, 1, 1, 0, 5.75, -0.059)
    for (const u of [0, 1])
      oak.span(1, (i) => [leaf(u, 1, -0.059 * i), leaf(u, 5.75, -0.059 * i)], side > 0 === (u === 1))
    for (let i = 0; i < 5; i++) {
      const a = 1.26 + i * 0.871,
        h = 0.698,
        w = 0.84
      quad(black, 1 - w, a, w, a + h, 0.01)
      quad(oak, 1 - w + 0.059, a + 0.048, w - 0.059, a + h - 0.048, 0.022)
      field.cord(
        [
          [1 - w, a],
          [w, a],
          [w, a + h],
          [1 - w, a + h],
          [1 - w, a],
        ].map(([u, y]) => leaf(u, y, 0.025)),
        0.013,
        5,
      )
    }
    // Recessed plate and short round boss in the centre panel.
    const button = (i: number, r: number, z: number) =>
      leaf(0.5 + r * Math.cos((tau * i) / 16), 2.64 + r * Math.sin((tau * i) / 16), z)
    black.span(16, (i) => [button(i, 0.125, 0.023), button(i, 0.053, 0.046)], side > 0)
    field.cord(
      path(16, (i) => button(i, 0.12, 0.032)),
      0.01,
    )
    for (const [r, z, rr, zz] of [
      [0.056, 0.03, 0.04, 0.09],
      [0.04, 0.09, 0.065, 0.122],
      [0.065, 0.122, 0.015, 0.16],
    ])
      black.span(16, (i) => [button(i, r, z), button(i, rr, zz)], side > 0)
  }
  // Crown of the projecting canopy, rising toward the centre.
  const cap = (i: number, d: number, dy: number) => {
    const x = i / 40 - 1
    return V(x * 1.74, 5.994 + 0.202 * (1 - x * x) ** 2 + dy, d)
  }
  const front = -0.646
  black.span(80, (i) => [cap(i, front, -0.08), cap(i, front, 0.018)])
  const low = (i: number, z: number) => V((i / 40 - 1) * 1.74, 5.825 + 0.072 * (i / 40 - 1) ** 4, z)
  edge.span(80, (i) => [low(i, front + 0.012), cap(i, front + 0.012, -0.073)])
  black.span(80, (i) => [low(i, -1.24), low(i, front + 0.012)])
  for (const i of [0, 80])
    edge.span(
      1,
      (j) => [low(i, j ? front + 0.012 : -1.24), cap(i, j ? front + 0.012 : -1.24, 0.018)],
      i === 80,
    )
  for (const y of [0.118, 0.081, 0.044]) litTrim(pale, y)
  function litTrim(b: Mold, y: number) {
    b.cord(
      path(40, (i) => V(i / 20 - 1, 5.937 + y * (1 - (i / 20 - 1) ** 2), front + 0.019)),
      0.009,
      5,
    )
  }
  edge.span(80, (i) => [cap(i, front, 0.018), cap(i, -1.24, 0.018)])

  for (const y of [0.02, -0.046, -0.09])
    pale.cord(
      path(80, (i) => cap(i, front + 0.015, y)),
      0.018,
      5,
    )
  for (let i = -4; i <= 4; i++)
    pale.cord(
      path(10, (j) =>
        V(
          i * 0.224 + 0.112 * Math.cos((j * Math.PI) / 10),
          5.87 + 0.066 * Math.sin((j * Math.PI) / 10),
          front + 0.019,
        ),
      ),
      0.015,
      5,
    )
  box(0, 5.823, -0.928, 2.08, 0.033, 0.604, 0x62716e)
}

// Table, plinth and upright case in A45534 and A45535. No assertion
// about the unresolved objects on the cross bars. Depth estimated.
function casework(m: Map<number, Mold>) {
  const caseTrim = layer(m, butter),
    metal = layer(m, steel)
  box(0, 0.97, -3.74, 3.6, 0.03, 5.15, 0x564537)
  box(0, 1, -5.81, 3.71, 4.97, 0.2, 0x251e1e)
  for (const s of both) box(s * 1.54, 1, -3.75, 0.12, 4.94, 3.97, 0x3d3432)
  box(0, 5.75, -3.76, 3.15, 0.1, 4.18, dark)
  for (const y of [4.89, 5.034, 5.272]) box(0, y, -5.65, 3.1, 0.043, 0.13, 0x433629)
  for (const s of both) box(0.73 * s, 4.92, -5.68, 0.033, 0.758, 0.045, 0x51433a)
  box(0.21, 1, -4.586, 1.55, 0.202, 1.02, 0x564536)
  for (const x of [-0.48, 0.89]) box(x, 1.2, -4.32, 0.075, 0.62, 0.09, 0x605447)
  box(0.21, 1.813, -4.69, 1.58, 0.101, 0.875, 0x59402e)
  box(0.21, 1.9, -4.69, 1.62, 0.054, 0.89, 0xdbc6a4)
  box(0.21, 1.187, -4.53, 1.55, 0.023, 0.913, 0xc5bca8)
  for (const x of [-0.22, 0.6])
    caseTrim.line(
      [
        [x, 1.94, -4.56],
        [x, 3.183, -4.56],
      ],
      0.011,
    )
  caseTrim.line(
    [
      [-0.22, 3.183, -4.56],
      [0.6, 3.183, -4.56],
    ],
    0.013,
  )
  metal.line(
    [
      [0.19, 1.96, -4.535],
      [0.19, 3.173, -4.535],
    ],
    0.013,
  )
  for (const y of [2.343, 2.742])
    metal.line(
      [
        [-0.21, y, -4.53],
        [0.59, y, -4.53],
      ],
      0.008,
    )
  // Stepped pale base below the fine uprights. Object identity unresolved.
  box(0.19, 1.956, -4.57, 0.753, 0.046, 0.298, 0xb89d75)
  const dome = layer(m, cream)
  const profile = (i: number, t: number) =>
    V(
      0.19 + 0.325 * Math.cos(t) * Math.cos((tau * i) / 24),
      1.995 + 0.19 * Math.sin(t),
      -4.57 + 0.148 * Math.cos(t) * Math.sin((tau * i) / 24),
    )
  for (let k = 0; k < 6; k++)
    dome.span(24, (i) => [profile(i, k * 0.25), profile(i, k * 0.25 + 0.25)], true)
  caseTrim.line(
    [
      [0.19, 2.172, -4.57],
      [0.19, 2.241, -4.57],
    ],
    0.035,
  )
  for (const y of [2.36, 2.758])
    for (const x of [-0.114, 0.485]) box(x, y, -4.53, 0.19, 0.017, 0.088, cream)
  caseTrim.line(
    [
      [0.19, 2.129, -4.508],
      [0.19, 2.93, -4.508],
    ],
    0.019,
  )
  for (const y of [2.258, 2.41, 2.724])
    caseTrim.cord(
      path(12, (i) =>
        V(0.19 + 0.047 * Math.cos((i * tau) / 12), y, -4.51 + 0.047 * Math.sin((i * tau) / 12)),
      ),
      0.013,
    )
  // A45534 left of the table, curved back and splayed feet.
  const back = (t: number) =>
    V(
      -0.632 + 0.204 * Math.cos(t),
      1.81 + 0.123 * Math.sin(t) + 0.084 * Math.cos(t),
      -4.187 + 0.103 * Math.cos(t),
    )
  dome.cord(
    path(24, (i) => back((i * tau) / 24)),
    0.018,
  )
  const seat = layer(m, butter)
  const boss = seat.vertex(V(-0.632, 1.81, -4.24))
  for (let i = 0; i <= 24; i++) {
    const q = seat.vertex(back((i * tau) / 24))
    if (i) seat.indices.push(boss, q - 1, q)
  }
  for (const s of both) {
    const p = V(-0.664 + s * 0.117, 1.417, -4.219)
    dome.line([[-0.663 + s * 0.188, 1, -4.109], p.toArray(), back(s < 0 ? Math.PI : 0).toArray()], 0.015)
    dome.line([[-0.663 + s * 0.158, 1, -4.45], p.toArray()], 0.014)
  }
  box(-0.654, 1.42, -4.24, 0.32, 0.038, 0.351, 0xb59b78)
}
