import { layer, type Mold } from '../../geometry/mold.ts'
import inlays from './inlays.json' with { type: 'json' }
import { sconces } from './standards.ts'
import * as T from 'three'
import { box, both, relief, group } from '../../kit/kit.ts'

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
  const rim = layer(m, umber)
  const surf = (a: number, t: number) =>
    V((2.31 - 0.56 * t) * Math.cos(a), 6.58 + (3.07 - 0.91 * t) * Math.sin(a), -0.901 * t)
  const along = (x: number, y: number, z: number, a: number) =>
    V(x * Math.cos(a), 6.58 + y * Math.sin(a), z)
  const n = 64
  // Counterclockwise seen from the street. Inwards on the splayed sides.
  rim.span(n, (i) => [surf((Math.PI * i) / n, 1), along(1.75, 2.16, -1.106, (Math.PI * i) / n)])
  rim.cord(
    path(n, (i) => surf((Math.PI * i) / n, 1)),
    0.023,
    6,
  )
  for (const s of both) {
    const line = (x: number, y: number, z: number) => V(s * x, y, z)
    rim.span(1, (i) => [line(1.75, 1 + 5.58 * i, -0.901), line(1.75, 1 + 5.58 * i, -1.106)], s < 0)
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
  const pale = layer(m, cream)
  const arc = (rx: number, ry: number, z: number, a: number) =>
    V(rx * Math.cos(a), 6.18 + ry * Math.sin(a), z)
  const backing = layer(m, slate)
  const apex = backing.vertex(arc(0, 0, -1.56, 0))
  for (let i = 0; i <= 48; i++) {
    const point = backing.vertex(arc(1.09, 1.712, -1.56, (Math.PI * i) / 48))
    if (i) backing.indices.push(apex, point - 1, point)
  }
  const recess = layer(m, 0x7d857f)
  recess.span(56, (i) => [
    arc(1.084, 1.727, -1.196, (Math.PI * i) / 56),
    arc(1.065, 1.71, -1.57, (Math.PI * i) / 56),
  ])
  for (const [r, h, z, th] of [
    [1.08, 1.732, -1.19, 0.043],
    [1.145, 1.802, -1.2, 0.025],
  ]) {
    layer(m, 0xc3cbc2).cord(
      path(48, (i) => arc(r, h, z, (Math.PI * i) / 48)),
      th,
      8,
    )
  }
  for (const s of both) {
    pale.line(
      [
        [s * 1.08, 6.18, -1.19],
        [s * 1.08, 5.98, -1.19],
      ],
      0.043,
      8,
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
const setbackCorrection = 0.156
// The sill and the back of the display floor in the entrance hall frame.
export const lobby = {
  front: setbackCorrection - 1.165,
  rear: setbackCorrection - 6.315,
  half: 1.8,
  finish: 0.03,
}

export function portal() {
  const m = new Map<number, Mold>()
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
    box(1.065 * s, 1, -1.24, 0.078, 5.18, 0.115, 0x5b6266)
    box(1.058 * s, 1, -1.51, 0.08, 5.18, 0.64, 0x4f7a62)
    box(1.012 * s, 1, -1.19, 0.055, 5.18, 0.08, 0xd9b765)
    // A white lance leans in either corner, its foot nearer the door. The canopy's end hides
    // the dark socket, and the point stands out above.
    const shaft = (y: number) => (1.26 + (0.155 * (y - 1)) / 4.8) * s
    pale.line(
      [
        [shaft(1), 1, -1.088],
        [shaft(5.56), 5.56, -1.088],
      ],
      0.034,
      10,
    )
    black.line(
      [
        [shaft(5.54), 5.54, -1.088],
        [shaft(5.81), 5.81, -1.088],
      ],
      0.041,
      10,
    )
    const point = [
      [5.86, 0.03],
      [6.02, 0.04],
      [6.08, 0.032],
      [6.36, 0.003],
    ]
    for (let k = 1; k < point.length; k++)
      pale.span(
        10,
        (i) => {
          const a = (tau * i) / 10
          return [point[k - 1], point[k]].map(([y, r]) =>
            V(shaft(y) + r * Math.cos(a), y, -1.165 + r * Math.sin(a)),
          ) as [T.Vector3, T.Vector3]
        },
        true,
      )
  }
  // The two jambs and end of the recess enclose the dark interior.
  casework(m)
  box(0, 5.66, -1.47, 2.13, 0.52, 0.58, 0x474d52)
  box(0, 5.7, -1.161, 2.08, 0.12, 0.054, 0x5b6266)
  // Opening leaf turns into the entrance, revealing its panelled face.
  for (const side of both) {
    const turn = side > 0 ? 0.023 : 0.346,
      depth = Math.sqrt(1 - turn * turn)
    const leaf = (x: number, y: number, z: number) =>
      V(side * (1.018 - turn * x - depth * z), y, -1.542 - depth * x + turn * z)
    const quad = (b: Mold, a: number, bot: number, r: number, top: number, z: number) =>
      b.span(1, (i) => [leaf(i ? r : a, bot, z), leaf(i ? r : a, top, z)], side > 0)
    const oak = layer(m, 0x8a7048),
      groove = layer(m, 0x4f3f2b),
      light = layer(m, 0xb39a6c)
    const head = 5.66
    quad(oak, 0, 1, 1, head, 0)
    quad(oak, 1, 1, 0, head, -0.059)
    for (const u of [0, 1])
      oak.span(1, (i) => [leaf(u, 1, -0.059 * i), leaf(u, head, -0.059 * i)], side > 0 === (u === 1))
    // Five panels on the scan of A45534. Each stands in a rounded moulding that draws in at its
    // foot over a dark bar. A cut-out like a bracket ends the leaf at the bottom.
    const trim = (b: Mold, points: number[][], r: number, z: number) =>
      b.cord(
        points.map(([u, y]) => leaf(u, y, z)),
        r,
        6,
      )
    for (let i = 0; i < 5; i++) {
      const a = 1.62 + i * 0.787,
        top = a + 0.62
      const frame = (o: number) => [
        [0.27 + o, a + 0.05 + o],
        [0.27 + o, a + 0.12],
        [0.2 + o, a + 0.15],
        [0.17 + o, a + 0.21],
        [0.17 + o, top - 0.05],
        [0.2 + o, top - 0.012 - o],
        [0.25, top - o],
        [0.75, top - o],
        [0.8 - o, top - 0.012 - o],
        [0.83 - o, top - 0.05],
        [0.83 - o, a + 0.21],
        [0.8 - o, a + 0.15],
        [0.73 - o, a + 0.12],
        [0.73 - o, a + 0.05 + o],
        [0.27 + o, a + 0.05 + o],
      ]
      trim(groove, frame(-0.022), 0.012, 0.004)
      trim(light, frame(0), 0.021, 0.012)
      trim(groove, frame(0.026), 0.013, 0.006)
      quad(light, 0.27, top - 0.105, 0.73, top - 0.085, 0.012)
      quad(groove, 0.27, top - 0.125, 0.73, top - 0.105, 0.012)
      quad(groove, 0.22, a - 0.005, 0.78, a + 0.03, 0.01)
    }
    const bracket = [
      [0.1, 1.2],
      [0.17, 1.215],
      [0.27, 1.38],
      [0.34, 1.4],
      [0.66, 1.4],
      [0.73, 1.38],
      [0.83, 1.215],
      [0.9, 1.2],
    ]
    trim(groove, bracket, 0.024, 0.006)
    trim(
      light,
      bracket.map(([u, y]) => [u, y - 0.032]),
      0.015,
      0.01,
    )
    // Recessed plate and short round boss in the second panel.
    const button = (i: number, r: number, z: number) =>
      leaf(0.5 + r * Math.cos((tau * i) / 16), 2.75 + r * Math.sin((tau * i) / 16), z)
    black.span(16, (i) => [button(i, 0.125, 0.023), button(i, 0.053, 0.046)], side > 0)
    light.cord(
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
  // A45534 and A45536. The arch rises about one tenth of its span.
  // The oblique view places the tips just over the posts. The extra
  // projection of the middle is an estimate from the two upper edges.
  const arch = (x: number) => (1 - (x / 1.74) ** 2) ** 2
  const front = (x: number) => -1.052 + 0.314 * arch(x)
  const xAt = (i: number) => 1.74 * (i / 40 - 1)
  const high = (x: number) => 5.916 + 0.323 * arch(x)
  const roof = (x: number, dy: number, rear = false) => V(x, high(x) + dy, rear ? -1.246 : front(x))
  const edgeAt = (x: number, rear = false) => V(x, 5.782, rear ? -1.246 : front(x))
  black.span(80, (i) => [edgeAt(xAt(i)), roof(xAt(i), 0.018)])
  black.span(80, (i) => [edgeAt(xAt(i), true), edgeAt(xAt(i))])
  edge.span(80, (i) => [roof(xAt(i), 0.018), roof(xAt(i), 0.018, true)])
  black.span(80, (i) => [roof(xAt(i), 0.018, true), edgeAt(xAt(i), true)])
  for (const x of [-1.74, 1.74])
    edge.span(1, (i) => [edgeAt(x, i === 1), roof(x, 0.018, i === 1)], x < 0)
  // The thin dark slots below the lip occur on both exposures. Keep
  // them as changes of depth in the metal rather than open holes.
  const field = layer(m, 0x62716e)
  const rim = layer(m, steel)
  const wave = (i: number, t: number, depth: number) => {
    const x = xAt(i)
    const u = Math.abs(x) / 1.74
    const valley =
      Math.max(0, 1 - Math.abs(u - 0.18) / 0.17) + Math.max(0, 1 - Math.abs(u - 0.43) / 0.115)
    const h = high(x) - 0.052 - 0.067 * valley
    const base = 5.83 + 0.105 * arch(x)
    return V(x, base + (h - base) * t, front(x) + depth * (1 - u * u) + 0.005)
  }
  // Three nested folded crests. The short shoulders converge at the ends.
  for (let j = 0; j < 3; j++) {
    field.span(80, (i) => [wave(i, j / 3, 0), wave(i, (j + 0.6) / 3, 0.028)])
    rim.span(80, (i) => [wave(i, (j + 0.6) / 3, 0.028), wave(i, (j + 1) / 3, 0)])
  }
  for (const t of [0, 1])
    field.span(80, (i) => [wave(i, t, 0), wave(i, t, 0).setZ(front(xAt(i)) - 0.003)], t === 0)
  for (const i of [0, 80])
    field.span(1, (j) => [wave(i, j, 0), wave(i, j, 0).setZ(front(xAt(i)) - 0.003)], i === 80)
  for (const y of [0.018, -0.025])
    pale.cord(
      path(80, (i) => {
        const x = xAt(i)
        return V(x, high(x) + y, front(x) + 0.009)
      }),
      0.018,
      5,
    )
  // A45534 and the second exposure A45535 suggest five smaller
  // scallops on either side of the middle notch. The widths increase
  // towards the columns. Their thickness and glaze remain estimates.
  const joins = [0, 0.21, 0.43, 0.666, 0.92, 1.196]
  const spring = (x: number) => 5.8 + 0.023 * arch(x)
  for (const s of both)
    for (let k = 0; k < joins.length - 1; k++) {
      const lobe = (i: number, top: boolean) => {
        const t = i / 10
        const x = s * (joins[k] + (joins[k + 1] - joins[k]) * t)
        const rise = (0.026 + 0.044 * arch(x)) * Math.sin(Math.PI * t) ** 0.53
        return V(x, spring(x) + (top ? rise : -0.012), front(x) + 0.007)
      }
      rim.span(10, (i) => [lobe(i, false), lobe(i, true)], s < 0)
      field.span(10, (i) => [lobe(i, true), lobe(i, true).add(V(0, 0, -0.011))], s < 0)
      pale.cord(
        path(10, (i) => lobe(i, true)),
        0.01,
        5,
      )
    }
  const base = (x: number, aft: boolean, top: boolean) =>
    V(x, spring(x) - (top ? 0.006 : 0.044), aft ? -1.225 : front(x) + 0.02)
  const u = (i: number) => 1.2 * (i / 24 - 1)
  pale.span(48, (i) => [base(u(i), false, false), base(u(i), false, true)])
  field.span(48, (i) => [base(u(i), true, false), base(u(i), false, false)])
  field.span(48, (i) => [base(u(i), true, true), base(u(i), true, false)])
  field.span(48, (i) => [base(u(i), false, true), V(u(i), spring(u(i)) - 0.006, front(u(i)) - 0.01)])
  for (const x of [-1.2, 1.2]) field.span(1, (i) => [base(x, !!i, false), base(x, !!i, true)], x < 0)
}

// Upright case in A45534 and A45535. Its table is in rooms.ts. No assertion
// about the unresolved objects on the cross bars. Depth estimated.
function casework(m: Map<number, Mold>) {
  const caseTrim = layer(m, 0xcfc3a4),
    metal = layer(m, steel)
  // Measured on the scan: a case of .71 by 1.12 m on a table .78 m high.
  for (const x of [-0.19, 0.52])
    caseTrim.line(
      [
        [x, 1.79, -4.56],
        [x, 2.89, -4.56],
      ],
      0.009,
    )
  caseTrim.line(
    [
      [-0.19, 2.89, -4.56],
      [0.52, 2.89, -4.56],
    ],
    0.016,
  )
  metal.line(
    [
      [0.165, 1.99, -4.535],
      [0.165, 2.88, -4.535],
    ],
    0.009,
  )
  for (const y of [2.15, 2.505])
    metal.line(
      [
        [-0.18, y, -4.53],
        [0.51, y, -4.53],
      ],
      0.006,
    )
  box(0.165, 1.782, -4.57, 0.73, 0.036, 0.42, 0xd8c39a)
  // A dish cover with soft ribs, its brim running out over the slab.
  const dome = layer(m, 0xd9c7a4)
  const bell = [
    [0.262, 0],
    [0.257, 0.022],
    [0.222, 0.05],
    [0.197, 0.1],
    [0.172, 0.155],
    [0.135, 0.19],
    [0.07, 0.203],
  ]
  for (let k = 1; k < bell.length; k++)
    dome.span(
      60,
      (i) => {
        const a = (tau * i) / 60
        return [bell[k - 1], bell[k]].map(([r, y]) => {
          const R = r * (1 - 0.055 * Math.abs(Math.sin(6 * a)) ** 0.7)
          return V(0.165 + R * Math.cos(a), 1.818 + y, -4.57 + 0.75 * R * Math.sin(a))
        }) as [T.Vector3, T.Vector3]
      },
      true,
    )
  const crown = dome.vertex(V(0.165, 2.024, -4.57))
  for (let i = 0; i <= 24; i++) {
    const t = (tau * i) / 24
    const q = dome.vertex(V(0.165 + 0.07 * Math.cos(t), 2.021, -4.57 + 0.053 * Math.sin(t)))
    if (i) dome.indices.push(crown, q, q - 1)
  }
  for (const y of [2.165, 2.52])
    for (const x of [-0.085, 0.415]) box(x, y, -4.53, 0.19, 0.014, 0.088, cream)
  caseTrim.line(
    [
      [0.165, 2.01, -4.57],
      [0.165, 2.5, -4.57],
    ],
    0.014,
  )
  for (const [y, r] of [
    [2.045, 0.034],
    [2.11, 0.02],
    [2.2, 0.026],
    [2.24, 0.018],
    [2.49, 0.022],
  ])
    caseTrim.line(
      [
        [0.165, y - 0.012, -4.57],
        [0.165, y + 0.012, -4.57],
      ],
      r,
      10,
    )
  // A tub chair of woven cane left of the table: a round back leaning away, a waisted body
  // and four splayed legs with a stretcher.
  const back = (t: number) =>
    V(
      -0.43 + 0.2 * Math.cos(t),
      1.72 + 0.12 * Math.sin(t) + 0.08 * Math.cos(t),
      -4.187 + 0.17 * Math.sin(t),
    )
  const cane = layer(m, 0xc9b184)
  cane.cord(
    path(24, (i) => back((i * tau) / 24)),
    0.02,
  )
  const hoop = (t: number, r: number, y: number) =>
    V(-0.46 + r * Math.cos(t), y, -4.187 + r * Math.sin(t))
  const tiers: ((t: number) => T.Vector3)[] = [
    back,
    (t) => back(t).lerp(hoop(t, 0.17, 1.5), 0.55),
    (t) => hoop(t, 0.155, 1.5),
    (t) => hoop(t, 0.14, 1.4),
    (t) => hoop(t, 0.165, 1.33),
  ]
  for (let k = 1; k < tiers.length; k++) {
    const row = (i: number): [T.Vector3, T.Vector3] => [
      tiers[k - 1]((i * tau) / 24),
      tiers[k]((i * tau) / 24),
    ]
    cane.span(24, row)
    cane.span(24, row, true)
    if (k > 1)
      cane.cord(
        path(24, (i) => tiers[k]((i * tau) / 24)),
        0.012,
      )
  }
  for (const a of [0.8, 2.35, 3.93, 5.5])
    cane.line([hoop(a, 0.15, 1.34).toArray(), hoop(a, 0.21, 1).toArray()], 0.013)
  for (const a of [0.8, 3.93])
    cane.line([hoop(a, 0.19, 1.11).toArray(), hoop(a + 1.55, 0.19, 1.11).toArray()], 0.009)
}
