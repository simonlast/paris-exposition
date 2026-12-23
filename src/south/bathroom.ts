// Bathroom of the Hôtel du Collectionneur, south of the gallery on its avenue side.
// Solved from plate 44 of Ruhlmann's album (the room), plates 42 and 45 together (the
// sunken bath, to about 3 px) and the plan of 1926; plate 43 shows the side with the
// curtain. La Construction moderne of 3 January 1926 names white Paonazzo marble, gilt
// water spouts, a basin of beaten and gilded copper and a floor of flags.
// x runs west from the wall with the curtain, z north from the window wall, y up from
// the floor.
import * as T from 'three'
import { both, group } from '../kit.ts'
import { paper } from '../paintings.ts'
import { clamp, dice, ease, fuse, painted, sheet, slab, sown, turned, type V3 } from '../southKit.ts'
import { named, put } from './grandSalon.ts'
import { bathroom } from './hotelSites.ts'
import { cloud, mix, shade } from './plumet.ts'
import { plank, polished } from './salonFurniture.ts'

const { w: W, marble: H, soffit, ceiling, cove, bath, curtain, window: light } = bathroom
const gilt = 0xa98a4a,
  steel = 0xb9b7ae,
  dark = 0x211a17,
  plaster = 0xcfcdc6
type Paint = (x: number, y: number, z: number) => number
type Point = [number, number]
const indoors = (...parts: T.BufferGeometry[]) => named('indoors', fuse(...parts))
const wenge: Paint = (x, y, z) => shade(0x2a1a12, 0.8 + 0.5 * cloud((x + z) * 40, y * 5 + (x - z) * 4))

// ------------------------------------------------------------------- the marble
const stone = { tone: 0xdcd8ce }
type Slab = 'house-paonazzo-west' | 'house-paonazzo-north' | 'house-paonazzo-bath'
// A flat piece of a wall: corners a, b (along the foot, left to right as seen) and its
// heights, with the part of the picture it shows.
function piece(name: Slab, a: V3, b: V3, up: V3, [u, U]: Point, [v, V]: Point) {
  const c = b.map((q, i) => q + up[i]),
    d = a.map((q, i) => q + up[i])
  paper(name, [...a, ...b, ...c, ...d], [u, v, U, v, U, V, u, V], [0, 1, 2, 0, 2, 3], stone)
}
const west = (z: number) => (z < 2.72 ? z : 5.44 - z) / 2.95
// A run of the long walls. The east wall is the west one seen in a mirror: only its
// ends show between curtain and window in plate 43.
function side(s: number, z: number, Z: number, off = 0, y = 0, Y = H) {
  const cuts = [z, ...(z < 2.72 && Z > 2.72 ? [2.72] : []), Z]
  for (let i = 1; i < cuts.length; i++) {
    const [p, q] = [cuts[i - 1], cuts[i]]
    const x = s > 0 ? W - off : off
    const [a, b] = s > 0 ? [p, q] : [q, p]
    const edge = q <= 2.72 ? [west(a), west(b)] : [(5.44 - a) / 2.95, (5.44 - b) / 2.95]
    piece('house-paonazzo-west', [x, y, a], [x, y, b], [0, Y - y, 0], edge as Point, [y / H, Y / H])
  }
}
function walls() {
  const { x, X, sill, top } = light
  const south = (a: number, b: number, y: number, Y: number) =>
    piece('house-paonazzo-north', [a, y, 0], [b, y, 0], [0, Y - y, 0], [a / W, b / W], [y / H, Y / H])
  south(0, x, 0, H)
  south(X, W, 0, H)
  south(x, X, 0, sill)
  south(x, X, top, H)
  // The corners by the window stand a little forward; a metal strip closes the step.
  for (const s of both) {
    side(s, 0, 0.78, 0.045)
    if (s > 0) side(s, 0.78, bath.pier)
    else {
      side(s, 0.78, curtain.z)
      side(s, curtain.Z, bath.pier)
    }
    // Piers of the opening toward the gallery.
    const [near, end] = [bath.pier, bath.back]
    const inner = W / 2 + s * bath.open
    const wall = s > 0 ? W : 0
    const [a, b] = s > 0 ? [inner, wall] : [wall, inner]
    piece('house-paonazzo-west', [b, 0, near], [a, 0, near], [0, H, 0], [0.62, 0.655], [0, 1])
    const [p, q] = s > 0 ? [near, end] : [end, near]
    piece('house-paonazzo-west', [inner, 0, p], [inner, 0, q], [0, H, 0], [0.1, 0.27], [0, 1])
  }
  put('bath strips', () =>
    indoors(
      ...both.flatMap((s) => [
        slab(W / 2 + s * (W / 2 - 0.0225), 0, 0.782, 0.046, H, 0.006, 0xa3a199),
        slab(W / 2 + s * (W / 2 - 0.002), 0, 1.31, 0.004, H, 0.003, 0x9b9992),
      ]),
    ),
  )
}

// ------------------------------------------------------------------ the ceiling
function overhead() {
  const { x: i, z: near, Z: far } = cove
  const [a, b] = [i, W - i]
  // Plain soffit round the walls with a rounded nose, then the wall of the hollow.
  const ring = (y: number, o: Point[], p: [Point, Point], tone: Paint | number) => {
    const [[x0, z0], [x1, z1]] = p
    const l = Math.hypot(x1 - x0, z1 - z0)
    const [c, d] = [(x1 - x0) / l, (z1 - z0) / l]
    return sheet(
      Math.round(l / 0.1),
      o.length - 1,
      (u, v) => {
        const [out, up] = o[Math.round(v * (o.length - 1))]
        const s = -out + (l + 2 * out) * u
        return [x0 + c * s + d * out, y + up, z0 + d * s - c * out]
      },
      tone,
    )
  }
  const nose: Point[] = []
  for (let k = 0; k <= 8; k++) {
    const g = (k / 8) * (Math.PI / 2)
    nose.push([0.05 - 0.05 * Math.sin(g), 0.05 - 0.05 * Math.cos(g)])
  }
  nose.push([0, ceiling - soffit])
  const corners: Point[] = [
    [a, near],
    [b, near],
    [b, far],
    [a, far],
  ]
  const loop = corners.map((p, i): [Point, Point] => [p, corners[(i + 1) % 4]])
  put('bath soffit', () =>
    indoors(
      ...loop.map((p) => ring(soffit, nose, p, (_x, y) => shade(plaster, y > soffit + 0.06 ? 0.93 : 1))),
      ...[
        [0, W, 0, near - 0.05],
        [0, W, far + 0.05, bath.back + 0.02],
        [0, a - 0.05, near - 0.05, far + 0.05],
        [b + 0.05, W, near - 0.05, far + 0.05],
      ].map(([x, X, z, Z]) =>
        sheet(12, 12, (u, v) => [x + (X - x) * u, soffit, z + (Z - z) * v], plaster),
      ),
    ),
  )
  // Silver strokes and dots on the ceiling, and a square hollow in its middle.
  const { x: p, X: P, z: q, Z: Q, up } = cove.hollow
  const flat = (x: number, X: number, z: number, Z: number, y: number) => {
    const uv = (g: number, h: number) => [(g - a) / (b - a), 1 - (h - near) / (far - near)]
    paper(
      'house-silver',
      [x, y, z, X, y, z, X, y, Z, x, y, Z],
      [...uv(x, z), ...uv(X, z), ...uv(X, Z), ...uv(x, Z)],
      [0, 1, 2, 0, 2, 3],
      { tone: 0xbfbeb9 },
    )
  }
  flat(a, b, near, q, ceiling)
  flat(a, b, Q, far, ceiling)
  flat(a, p, q, Q, ceiling)
  flat(P, b, q, Q, ceiling)
  flat(p, P, q, Q, ceiling + up)
  put('bath hollow', () =>
    indoors(
      ...(
        [
          [p, q, P, q],
          [P, q, P, Q],
          [P, Q, p, Q],
          [p, Q, p, q],
        ] as const
      ).map(([x, z, X, Z]) =>
        sheet(8, 1, (u, v) => [x + (X - x) * u, ceiling + up * v, z + (Z - z) * u], shade(plaster, 0.9)),
      ),
    ),
  )
}

// -------------------------------------------------------- floor and sunken bath
// Everything of the bath is measured from the middle of its marble wall: e runs east,
// d toward the window.
const spot = (e: number, y: number, d: number): V3 => [W / 2 - e, y, bath.wall - d]
const picture = (e: number, y: number): Point => [(e + 0.9) / 1.8, (y + 0.18) / 0.54]
// A piece whose picture is taken as it stands, or from another part of the slab.
function cut(a: V3, b: V3, up: V3, [u, v]: Point, turn = false) {
  const p = spot(...a),
    q = spot(...b)
  const l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / 1.8,
    h = Math.hypot(...up) / 0.54
  const rise: V3 = [-up[0], up[1], -up[2]]
  if (turn) {
    // The veins run across the piece.
    const c = q.map((k, i) => k + rise[i]),
      d = p.map((k, i) => k + rise[i])
    const [L, H2] = [l * (1.8 / 0.54), h * (0.54 / 1.8)]
    paper(
      'house-paonazzo-bath',
      [...p, ...q, ...c, ...d],
      [u, v, u, v + L, u + H2, v + L, u + H2, v],
      [0, 1, 2, 0, 2, 3],
      stone,
    )
  } else piece('house-paonazzo-bath', p, q, rise, [u, u + l], [v, v + h])
}
function sunken() {
  const { half, top, thick, panel, kerb, rim, mouth, water } = bath
  const deep = -0.33
  const whole = (e: number, E: number, y: number, Y: number, d: number) =>
    cut([e, y, d], [E, y, d], [0, Y - y, 0], picture(e, y))
  // Its wall: one tall panel in the middle, one on either side, and a slab on top.
  whole(-half, half, 0.043, top - 0.05, 0)
  whole(-half - 0.012, half + 0.012, top - 0.05, top, 0.012)
  whole(-panel, panel, water, 0.043, 0)
  cut([-half - 0.012, top, 0.012], [half + 0.012, top, 0.012], [0, 0, -thick - 0.024], [0.02, 0.55])
  cut([half, 0, -thick], [-half, 0, -thick], [0, top - 0.05, 0], [0.03, 0.3])
  cut(
    [half + 0.012, top - 0.05, -thick - 0.012],
    [-half - 0.012, top - 0.05, -thick - 0.012],
    [0, 0.05, 0],
    [0.02, 0.86],
  )
  for (const s of both) {
    const q = (a: V3, b: V3): [V3, V3] => (s > 0 ? [a, b] : [b, a])
    const face = (e: number, y: number, Y: number, d: number, D: number, u: Point, out: 1 | -1) => {
      const [a, b] = out * s > 0 ? [D, d] : [d, D]
      cut([s * e, y, b], [s * e, y, a], [0, Y - y, 0], u)
    }
    face(half, kerb.top, top - 0.05, -thick, 0, [0.75, 0.55], 1)
    face(half + 0.012, top - 0.05, top, -thick - 0.012, 0.012, [0.72, 0.86], 1)
    // Kerb between bath and pier.
    const [k0, k1] = [kerb.in, bath.open]
    const along = q([s * k0, 0, kerb.d], [s * k1, 0, kerb.d])
    cut(along[0], along[1], [0, kerb.top, 0], [0.05, 0.45])
    const lid = q([s * k0, kerb.top, kerb.d], [s * k1, kerb.top, kerb.d])
    cut(lid[0], lid[1], [0, 0, -kerb.d - thick], [0.55, 0.3])
    const rear = q([s * k1, 0, -thick], [s * k0, 0, -thick])
    cut(rear[0], rear[1], [0, kerb.top, 0], [0.35, 0.4])
    face(k0, 0.043, kerb.top, 0, kerb.d, [0.8, 0.6], -1)
    // Low rim: a strip down the side that turns inward at its end.
    const { out, in: inner, y, back, from, to } = rim
    const lay = (e: number, E: number, d: number, D: number, u: Point) => {
      const [a, b] = q([s * e, y, D], [s * E, y, D])
      cut(a, b, [0, 0, d - D], u, D - d > 0.3)
    }
    lay(inner, out, 0, to, [0.62, 0.1])
    lay(panel, inner, 0, back, [0.7, 0.8])
    lay(mouth.half, inner, from, to, [0.05, 0.62])
    face(out, 0, y, kerb.d, to, [0.2, 0.3], 1)
    const lip = q([s * mouth.half, 0, to], [s * out, 0, to])
    cut(lip[0], lip[1], [0, y, 0], [0.02, 0.6])
    face(mouth.half, deep, y, from, mouth.d, [0.15, 0.05], -1)
    // Walls of the hollow under the rim.
    face(inner, deep, y, back, from, [0.4, 0], -1)
    const behind = q([s * panel, deep, back], [s * inner, deep, back])
    cut(behind[0], behind[1], [0, y - deep, 0], picture(s > 0 ? panel : -inner, -0.18))
    face(panel, deep, y, 0, back, [0.7, 0], 1)
    const front = q([s * inner, deep, from], [s * mouth.half, deep, from])
    cut(front[0], front[1], [0, y - deep, 0], [0.45, 0])
  }
  cut([mouth.half, deep, mouth.d], [-mouth.half, deep, mouth.d], [0, -deep, 0], [0.2, 0])
  cut([-panel, deep, 0], [panel, deep, 0], [0, water - deep, 0], [0.2, 0.1])
  cut([-rim.in, deep, mouth.d], [rim.in, deep, mouth.d], [0, 0, -mouth.d], [0.05, 0.02])
  put('bath water', () =>
    named(
      'glazed-water bath',
      fuse(
        ...(
          [
            [-panel, panel, 0, rim.back],
            [-rim.in, rim.in, rim.back, rim.from],
            [-mouth.half, mouth.half, rim.from, mouth.d],
          ] as const
        ).map(([e, E, d, D]) =>
          sheet(4, 4, (u, v) => spot(E + (e - E) * u, water, D + (d - D) * v), 0x5d6a66, true),
        ),
      ),
    ),
  )
  group(...at(0, 0.16, 0), 180, () => put('bath spout', spout))
  for (const s of both) group(...at(s * 0.105, 0.061, 0), 180, () => put('bath tap', knob))
  put('bath overflow', () => {
    const [x, , z] = spot(0, 0, 0.0025)
    return indoors(slab(x, -0.071, z, 0.23, 0.029, 0.005, 0x14110f))
  })
}
const at = (e: number, y: number, d: number): [number, number, number] => spot(e, y, d)
const spun = (line: Point[], n: number, tone: number) => turned(line, n, tone).rotateX(Math.PI / 2)
const spout = () =>
  named(
    'cast gilt',
    fuse(
      spun(
        [
          [0.085, 0],
          [0.085, 0.006],
          [0.079, 0.013],
          [0.062, 0.024],
          [0.045, 0.03],
          [0.036, 0.032],
          [0.034, 0.05],
          [0.03, 0.054],
          [0.025, 0.052],
          [0.024, 0.02],
        ],
        56,
        gilt,
      ),
      painted(new T.CircleGeometry(0.0245, 32).translate(0, 0, 0.021), 0x15110c),
    ),
  )
const knob = () =>
  named(
    'cast gilt',
    fuse(
      spun(
        [
          [0.034, 0],
          [0.034, 0.006],
          [0.031, 0.018],
          [0.023, 0.029],
          [0.012, 0.035],
          [0, 0.037],
        ],
        32,
        gilt,
      ),
    ),
  )
// Flags about a metre wide, with the bath cut out of them.
function floor() {
  const { rim, mouth } = bath
  const parts: T.BufferGeometry[] = []
  const flags: Paint = (x, _y, z) => {
    const p = ((((x - 0.76) / 1.07) % 1) + 1) % 1,
      q = ((((z - 1.4) / 1.1) % 1) + 1) % 1
    const joint = Math.min(p, 1 - p) * 1.07 < 0.008 || Math.min(q, 1 - q) * 1.1 < 0.008
    const own = Math.sin(Math.floor((x - 0.76) / 1.07) * 7.3 + Math.floor((z - 1.4) / 1.1) * 3.1)
    return shade(0xb8b0a1, (joint ? 0.84 : 0.97 + 0.02 * own) + 0.07 * (cloud(x * 5, z * 5) - 0.5))
  }
  const lay = (x: number, X: number, z: number, Z: number) => {
    const cut = (l: number) => Math.max(1, Math.round(l / 0.016))
    if (X > x && Z > z)
      parts.push(
        sheet(cut(X - x), cut(Z - z), (u, v) => [x + (X - x) * u, 0.001, Z + (z - Z) * v], flags),
      )
  }
  const end = bath.wall - mouth.d,
    turn = bath.wall - rim.to
  lay(0, W, 0, end)
  for (const s of both) {
    const q = (e: number, E: number) => (s > 0 ? [W / 2 + e, W / 2 + E] : [W / 2 - E, W / 2 - e])
    const [a, b] = q(mouth.half, W / 2)
    lay(a, b, end, turn)
    const [c, d] = q(rim.out, W / 2)
    lay(c, d, turn, bath.wall - bath.kerb.d)
  }
  return indoors(...parts)
}

// ------------------------------------------------------------------ the window
// Four slits behind a net that hangs in loose gathers from a rod with rings.
const slits = [0.65, 1.15, 1.64, 2.14]
const net = () =>
  named(
    'lit high net',
    sheet(
      220,
      24,
      (u, v) => {
        const x = light.x + 0.05 + (light.X - light.x - 0.1) * u
        return [x, light.sill + 0.02 + (light.top - light.sill) * v, -0.03 + 0.012 * fold(x, v)]
      },
      (x, y, z) => {
        const day = Math.max(...slits.map((c) => ease(0.2, 0.1, Math.abs(x - c))))
        const high = ease(light.sill, light.sill + 0.06, y) * ease(light.top, light.top - 0.05, y)
        return shade(0xaaa69b, (0.6 + 0.32 * day * high) * (0.97 + 6 * (z + 0.03)))
      },
    ),
  )
const fold = (x: number, v: number) =>
  Math.sin(x * 70 + 5 * cloud(x * 7, v * 0.8)) * (0.5 + 0.5 * cloud(x * 9 + 4, v))
function frame() {
  const { x, X, sill, top } = light
  const white = 0xd9d6cd
  return indoors(
    sheet(2, 1, (u, v) => [x, sill + (top - sill) * v, -0.06 * (1 - u)], white, true),
    sheet(2, 1, (u, v) => [X, sill + (top - sill) * v, -0.06 * u], white, true),
    sheet(2, 1, (u, v) => [x + (X - x) * u, sill, -0.06 * v], white),
    sheet(2, 1, (u, v) => [x + (X - x) * u, top, -0.06 * (1 - v)], white),
    sheet(4, 1, (u, v) => [x + (X - x) * u, sill + (top - sill) * v, -0.06], 0x8b887f),
  )
}
const rod = () =>
  named(
    'cast silver',
    fuse(
      painted(
        new T.CylinderGeometry(0.007, 0.007, light.X - light.x - 0.06, 10)
          .rotateZ(Math.PI / 2)
          .translate((light.x + light.X) / 2, light.top + 0.028, 0.02),
        steel,
      ),
      ...both.map((s) =>
        painted(
          new T.SphereGeometry(0.013, 12, 8).translate(
            (light.x + light.X) / 2 + (s * (light.X - light.x - 0.06)) / 2,
            light.top + 0.028,
            0.02,
          ),
          steel,
        ),
      ),
      ...Array.from({ length: 13 }, (_, i) =>
        painted(
          new T.TorusGeometry(0.012, 0.0018, 6, 16)
            .rotateY(Math.PI / 2)
            .translate(light.x + 0.08 + (i / 12) * (light.X - light.x - 0.16), light.top + 0.022, 0.02),
          steel,
        ),
      ),
    ),
  )
// Marble shelf below it with the round mirror, seen from behind the light.
const shelf = { x: 0.57, X: 2.09, y: 0.75, d: 0.42 }
function vanity() {
  const { x, X, y, d } = shelf
  const m = 'house-paonazzo-north'
  piece(m, [x, y, d], [X, y, d], [0, 0, -d], [0.2, 0.78], [0.02, 0.2])
  piece(m, [x, y - 0.045, d], [X, y - 0.045, d], [0, 0.045, 0], [0.2, 0.78], [0.1, 0.12])
  piece(m, [x, y - 0.045, 0], [X, y - 0.045, 0], [0, 0, d], [0.2, 0.78], [0.02, 0.2])
  piece(m, [x, y - 0.045, 0], [x, y - 0.045, d], [0, 0.045, 0], [0.2, 0.36], [0.1, 0.12])
  piece(m, [X, y - 0.045, d], [X, y - 0.045, 0], [0, 0.045, 0], [0.2, 0.36], [0.1, 0.12])
  put('bath hand mirror', () =>
    named(
      'glazed lacquer',
      fuse(
        painted(
          new T.CylinderGeometry(0.2, 0.2, 0.014, 64)
            .rotateX(Math.PI / 2 - 0.05)
            .translate(1.35, y + 0.225, 0.2),
          0x2e3234,
        ),
      ),
    ),
  )
  put('bath toilet silver', () =>
    named(
      'cast silver',
      fuse(
        painted(
          new T.TorusGeometry(0.2, 0.006, 8, 72).rotateX(-0.05).translate(1.35, y + 0.225, 0.202),
          steel,
        ),
        // Arched foot of the mirror and the little tray before it.
        ...both.map((s) =>
          sheet(
            12,
            1,
            (u, v) => [1.35 + s * (0.16 * u + 0.01), y + 0.03 * (1 - u) ** 2 + 0.004, 0.17 + 0.06 * v],
            steel,
            s > 0,
          ),
        ),
        slab(1.35, y, 0.3, 0.2, 0.008, 0.05, steel),
        ...[0.895, 1.89].map((x) =>
          turned(
            [
              [0.031, 0],
              [0.031, 0.006],
              [0.01, 0.075],
              [0.007, 0.085],
              [0.011, 0.092],
              [0.009, 0.108],
              [0, 0.112],
            ],
            28,
            steel,
          ).translate(x, y, 0.24),
        ),
        ...[0.745, 2.05].map((x) =>
          turned(
            [
              [0.018, 0],
              [0.008, 0.012],
              [0.008, 0.02],
              [0.022, 0.032],
              [0.02, 0.036],
              [0, 0.036],
            ],
            24,
            steel,
          ).translate(x, y, 0.22),
        ),
      ),
    ),
  )
  for (const [x, z, k] of [
    [1.04, 0.2, 0.9],
    [1.68, 0.2, 0.9],
  ])
    group(x, y, z, 0, () => bottle(k))
}
// Square-shouldered glass flask with a black stopper.
function bottle(k: number) {
  const key = 'bath flask ' + k
  put(key, () =>
    named(
      'glazed flask',
      turned(
        [
          [0.034, 0],
          [0.036, 0.004],
          [0.036, 0.062],
          [0.03, 0.078],
          [0.016, 0.086],
          [0.014, 0.1],
        ].map(([r, y]) => [r * k, y * k] as Point),
        28,
        0x8f938d,
      ),
    ),
  )
  put(key + ' stopper', () =>
    polished(
      turned(
        [
          [0.017, 0.098],
          [0.022, 0.102],
          [0.022, 0.114],
          [0.018, 0.12],
          [0, 0.121],
        ].map(([r, y]) => [r * k, y * k] as Point),
        24,
        dark,
      ),
    ),
  )
}

// ------------------------------------------------------------ mirror and basin
const round = { z: 1.92, y: 1.35, r: 0.415 }
const mirror = () =>
  named('glazed lacquer', painted(new T.CircleGeometry(round.r, 72).translate(0, 0, 0.02), 0x8e9594))
const bezel = () =>
  named(
    'cast silver',
    fuse(
      painted(new T.TorusGeometry(round.r + 0.006, 0.011, 10, 90).translate(0, 0, 0.018), steel),
      sheet(
        90,
        1,
        (u, v) => {
          const g = u * Math.PI * 2
          return [(round.r + 0.016) * Math.cos(g), (round.r + 0.016) * Math.sin(g), 0.018 * v]
        },
        steel,
        true,
      ),
    ),
  )
// Marble table with an oval belly and a small lobe on either side, seen from above:
// how far it stands off the wall at s along it.
const basin = { z: 1.97, y: 0.8, a: 0.33, b: 0.165, out: 0.235 }
const edge = (s: number) =>
  Math.max(
    Math.abs(s) < 0.43 ? 0.03 + 0.4 * Math.sqrt(1 - (s / 0.43) ** 2) : 0,
    0.05 + 0.13 * Math.sqrt(Math.max(0, 1 - ((Math.abs(s) - 0.44) / 0.18) ** 2)),
    0.02,
  )
// Local: +z off the wall, x along it.
function basinTop() {
  const { a, b, out, y } = basin
  const wide = 0.62,
    n = 160
  const ring = (g: number): [Point, Point] => {
    // Bowl's edge and, on the same ray, the table's.
    const c = Math.cos(g),
      s = Math.sin(g)
    let lo = 0,
      hi = 1.2
    const inside = (t: number) => {
      const x = c * t,
        z = out + s * t
      return Math.abs(x) < wide && z > 0 && z < edge(x)
    }
    for (let i = 0; i < 26; i++) {
      const m = (lo + hi) / 2
      if (inside(m)) lo = m
      else hi = m
    }
    return [
      [a * c, out + b * s],
      [c * lo, out + s * lo],
    ]
  }
  const points: number[] = [],
    uv: number[] = [],
    index: number[] = []
  // Top, then the rolled edge below it.
  for (let i = 0; i <= n; i++) {
    const [p, q] = ring((i / n) * Math.PI * 2)
    for (const [[x, z], h] of [
      [p, y],
      [q, y],
      [q, y - 0.036],
      [p, y - 0.036],
    ] as [Point, number][]) {
      points.push(x, h, z)
      uv.push(0.3 + x / 2.95, 0.5 + z / H + (y - h) * 0.4)
    }
    if (i < n)
      for (let k = 0; k < 3; k++) {
        const o = i * 4 + k
        index.push(o, o + 5, o + 1, o, o + 4, o + 5)
      }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setIndex(index)
  const loose = g.toNonIndexed()
  const flat = index.flatMap((i) => [uv[2 * i], uv[2 * i + 1]])
  paper(
    'house-paonazzo-west',
    [...(loose.attributes.position.array as Float32Array)],
    flat,
    index.map((_, i) => i),
    stone,
  )
}
// Beaten copper, gilded: every blow of the hammer left a small flat.
const bowl = () =>
  named(
    'cast gilt',
    fuse(
      ...[true, false].map((inside) =>
        sheet(
          90,
          16,
          (u, v) => {
            const g = u * Math.PI * 2,
              t = Math.sin((v * Math.PI) / 2),
              k = inside ? 0.985 : 1.02
            const blow = 0.0016 * cloud(Math.cos(g) * v * 40, Math.sin(g) * v * 40)
            const y = basin.y + 0.006 - 0.175 * k * Math.cos((v * Math.PI) / 2) + blow
            return [basin.a * t * k * Math.cos(g), y, basin.out + basin.b * t * k * Math.sin(g)]
          },
          (x, y, z) => shade(0x9c7a3e, 0.86 + 0.22 * cloud(x * 60, z * 60 + y * 20)),
          !inside,
        ),
      ),
      painted(
        new T.TorusGeometry(1, 0.012, 8, 90)
          .rotateX(Math.PI / 2)
          .scale(basin.a, 0.6, basin.b)
          .translate(0, basin.y + 0.005, basin.out),
        gilt,
      ),
    ),
  )
function pipes() {
  const bend = (points: V3[], r: number) => {
    const g = new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
      40,
      r,
      12,
    )
    return painted(g, 0x8f8a7c)
  }
  const y = basin.y - 0.17
  return named(
    'cast brass',
    fuse(
      turned(
        [
          [0.02, 0.012],
          [0.026, -0.01],
          [0.022, -0.03],
          [0.028, -0.045],
          [0.034, -0.075],
          [0.034, -0.105],
          [0.024, -0.135],
          [0, -0.142],
        ],
        24,
        0x6e6658,
      ).translate(0, y, basin.out),
      bend(
        [
          [0, y - 0.05, basin.out],
          [0.09, y - 0.045, 0.19],
          [0.15, y - 0.05, 0.09],
          [0.16, y - 0.1, 0.045],
          [0.16, 0.3, 0.04],
          [0.16, 0.01, 0.04],
        ],
        0.017,
      ),
      ...[0.02, 0.09].map((x) =>
        painted(new T.CylinderGeometry(0.009, 0.009, 0.74, 10).translate(x, 0.38, 0.03), 0x8f8a7c),
      ),
      ...[0.02, 0.09, 0.16].map((x) =>
        turned(
          [
            [0.03, 0],
            [0.03, 0.006],
            [0.018, 0.016],
          ],
          20,
          0x8f8a7c,
        ).translate(x, 0, x > 0.1 ? 0.04 : 0.03),
      ),
      // Two taps with four-lobed handles, their noses over the bowl.
      ...both.flatMap((s) => [
        bend(
          [
            [s * 0.07, basin.y + 0.03, 0.04],
            [s * 0.066, basin.y + 0.042, 0.09],
            [s * 0.06, basin.y + 0.038, 0.13],
            [s * 0.055, basin.y + 0.022, 0.15],
          ],
          0.011,
        ),
        turned(
          [
            [0.02, 0],
            [0.018, 0.03],
            [0.012, 0.045],
            [0.012, 0.055],
            [0.03, 0.06],
            [0.032, 0.068],
            [0.026, 0.076],
            [0, 0.078],
          ],
          24,
          (x, _y, z) => shade(0x8f8a7c, 0.85 + 0.2 * Math.abs(Math.cos(2 * Math.atan2(x, z)))),
        ).translate(s * 0.07, basin.y, 0.045),
      ]),
    ),
  )
}

// ------------------------------------------------------------------- the lamps
// Alabaster cut in flat facets, on a dark bracket. +z faces the room.
const cresset = () =>
  named(
    'lit alabaster',
    (() => {
      const plan: Point[] = [
        [-0.17, 0],
        [-0.13, 0.085],
        [-0.045, 0.13],
        [0.045, 0.13],
        [0.13, 0.085],
        [0.17, 0],
      ]
      const parts: T.BufferGeometry[] = []
      for (let i = 0; i < 5; i++) {
        const [p, q] = [plan[i], plan[i + 1]]
        const y: [number, number][] = [
          [0.03, 1],
          [-0.03, 0.9],
          [-0.075, 0.45],
        ]
        for (let k = 0; k < 2; k++)
          parts.push(
            sheet(
              3,
              3,
              (u, v) => {
                const [h, s] = y[k],
                  [H1, S] = y[k + 1]
                const t = s + (S - s) * (1 - v)
                return [
                  (p[0] + (q[0] - p[0]) * u) * t,
                  h + (H1 - h) * (1 - v),
                  (p[1] + (q[1] - p[1]) * u) * t + 0.012,
                ]
              },
              (x, h, z) => shade(0xc4b994, 0.68 + 0.05 * i + 0.16 * cloud(x * 16, h * 16 + z * 8)),
            ),
          )
      }
      parts.push(sheet(4, 1, (u, v) => [-0.0765 + 0.153 * u, -0.075, 0.012 + 0.058 * v], 0x8c8267, true))
      return fuse(...parts)
    })(),
  )
const bracket = () =>
  named(
    'cast bronze',
    fuse(
      slab(0, -0.1, 0.03, 0.13, 0.028, 0.06, 0x3f3a33),
      slab(0, -0.09, 0.006, 0.3, 0.1, 0.012, 0x3f3a33),
    ),
  )
// Broad dish on four twisted rods, with a cord down the middle.
const lamp = { x: W / 2, z: 1.95, y: 2.05, r: 0.33, rods: 0.215 }
const dish = () =>
  named(
    'lit alabaster',
    turned(
      [
        [0, -0.105],
        [0.07, -0.1],
        [0.14, -0.082],
        [0.2, -0.05],
        [0.235, -0.022],
        [0.25, -0.03],
        [0.3, -0.026],
        [0.33, 0],
        [0.33, 0.03],
        [0.3, 0.05],
        [0.26, 0.05],
        [0.22, 0.03],
        [0, 0.02],
      ],
      72,
      (x, y, z) =>
        shade(
          0xc4b994,
          0.5 + 0.34 * ease(0.27, 0.05, Math.hypot(x, z)) + 0.16 * cloud(x * 7 + y * 9, z * 9),
        ),
    ),
  )
function rods() {
  const parts: T.BufferGeometry[] = []
  const long = ceiling + cove.hollow.up - lamp.y
  for (const s of both)
    for (const t of both) {
      const x = s * lamp.rods,
        z = t * lamp.rods
      for (const phase of [0, Math.PI])
        parts.push(
          sheet(
            7,
            110,
            (u, v) => {
              const g = u * Math.PI * 2,
                w = phase + v * long * 70
              return [
                x + 0.005 * Math.cos(w) + 0.0062 * Math.cos(g),
                0.05 + (long - 0.05) * v,
                z + 0.005 * Math.sin(w) + 0.0062 * Math.sin(g),
              ]
            },
            0x6d675a,
            true,
          ),
        )
      parts.push(
        ...[
          [long, -1],
          [0.05, 1],
        ].map(([y, up]) =>
          turned(
            [
              [0.026, 0],
              [0.026, 0.01],
              [0.017, 0.02],
              [0.02, 0.035],
              [0.012, 0.06],
            ],
            18,
            0x5a5449,
          )
            .scale(1, up, 1)
            .translate(x, y, z),
        ),
        painted(new T.SphereGeometry(0.02, 14, 10).scale(1, 0.8, 1).translate(x, -0.036, z), 0x5a5449),
      )
    }
  parts.push(
    painted(new T.CylinderGeometry(0.0035, 0.0035, long, 6).translate(0, long / 2, 0), 0x3b3832),
    painted(new T.CylinderGeometry(0.02, 0.02, 0.012, 16).translate(0, long - 0.006, 0), 0x5a5449),
  )
  return named('cast bronze', fuse(...parts))
}

// ------------------------------------------------------------------- furniture
// Heavy dark curtain over the side room.
const drape = () => {
  const l = curtain.Z - curtain.z
  return indoors(
    sheet(
      150,
      12,
      (u, v) => {
        const s = u * l
        const f = Math.sin(s * 46 + 2.2 * cloud(s * 5, v * 0.7)) * (0.75 + 0.5 * cloud(s * 8, 3))
        return [0.03 + 0.024 * f, 0.012 + (soffit - 0.02) * v, curtain.z + l * (1 - u)]
      },
      (x, y, z) => shade(0x2f2b2c, 0.55 + 14 * (x - 0.005) + 0.2 * cloud(z * 40, y * 4)),
      true,
    ),
  )
}
// Tub chair at the shelf: dark outside, one low arm line, four turned legs. +z forward.
function tub() {
  const R = 0.265,
    reach = 1.72
  const rim = (g: number) => 0.68 + 0.24 * ease(1.05, 0.25, Math.abs(g))
  const place = (g: number, y: number, off: number): V3 => {
    const lean = 0.07 * clamp((y - 0.42) / 0.5) * Math.cos(g)
    // Straight sides that close in a half round behind.
    const straight = Math.max(0, Math.abs(g) - Math.PI / 2)
    const r = R + off,
      a = Math.min(Math.abs(g), Math.PI / 2) * Math.sign(g)
    return [r * Math.sin(a), y, -r * Math.cos(a) - lean + straight * 1.75]
  }
  const hide: Paint = (x, y, z) => shade(0x33241c, 0.86 + 0.3 * cloud((x + z) * 14, y * 11))
  put('bath chair', () =>
    named(
      'glazed leather',
      fuse(
        sheet(
          60,
          12,
          (u, v) => {
            const g = (u - 0.5) * 2 * reach
            return place(-g, 0.33 + (rim(g) - 0.33) * v, 0.02)
          },
          hide,
        ),
        sheet(
          60,
          12,
          (u, v) => {
            const g = (u - 0.5) * 2 * reach
            return place(g, 0.4 + (rim(g) - 0.4) * v, -0.022)
          },
          hide,
        ),
        sheet(
          60,
          5,
          (u, v) => {
            const g = (u - 0.5) * 2 * reach
            return place(-g, rim(g) + 0.014 * Math.sin(v * Math.PI), 0.021 * Math.cos(v * Math.PI))
          },
          (x, y, z) => shade(hide(x, y, z), 1.12),
        ),
        ...both.map((s) => {
          const [x, , z] = place(s * reach, 0.5, 0)
          return slab(x, 0.33, z + 0.004, 0.046, 0.355, 0.012, hide(x, 0.5, z))
        }),
        slab(0, 0.33, 0.05, 2 * R - 0.02, 0.07, 2 * R + 0.02, hide(0, 0.3, 0)),
      ),
    ),
  )
  put('bath chair seat', () =>
    indoors(
      sheet(
        40,
        40,
        (u, v) => {
          const [p, q] = [2 * u - 1, 2 * v - 1]
          const edge = Math.max(Math.abs(p), Math.abs(q))
          return [
            p * (R - 0.03),
            0.4 + 0.075 * (1 - ease(0.86, 1, edge) * 0.8) + 0.02 * (1 - p * p) * (1 - q * q),
            0.045 - q * (R + 0.0),
          ]
        },
        (x, _y, z) => {
          // Woven lozenges, only their size is plain in the plate.
          const k = Math.abs(Math.sin((x + z) * 60)) * Math.abs(Math.sin((x - z) * 60))
          return mix(0x8e8778, 0xc2bbaa, 0.25 + 0.7 * k)
        },
      ),
    ),
  )
  put('bath chair legs', () =>
    polished(
      ...both.flatMap((s) =>
        both.map((t) =>
          turned(
            [
              [0.011, 0],
              [0.017, 0.12],
              [0.023, 0.34],
            ],
            14,
            wenge,
          )
            .applyMatrix4(new T.Matrix4().makeShear(0, 0, (-s * 0.0) / 1, t > 0 ? -0.04 : 0.22, 0, 0))
            .translate(s * 0.2, 0, t > 0 ? 0.24 : -0.27),
        ),
      ),
    ),
  )
}
// Low armchair of bent wood with a striped fur slung in it. +z forward.
function lounge() {
  const half = 0.3
  put('bath lounge', () =>
    polished(
      ...both.map((s) => {
        // One flat length of wood: up from the front foot, along the arm, down behind.
        const line = new T.CatmullRomCurve3(
          (
            [
              [0, 0.36],
              [0.3, 0.36],
              [0.47, 0.345],
              [0.565, 0.28],
              [0.6, 0.16],
              [0.605, 0.0],
              [0.6, -0.18],
              [0.565, -0.32],
              [0.46, -0.41],
              [0.3, -0.44],
              [0, -0.45],
            ] as Point[]
          ).map(([y, z]) => new T.Vector3(s * half, y, z)),
        )
        return sheet(
          90,
          4,
          (u, v) => {
            const p = line.getPointAt(u),
              t = line.getTangentAt(u)
            const [a, b] = (
              [
                [-1, -1],
                [1, -1],
                [1, 1],
                [-1, 1],
                [-1, -1],
              ] as Point[]
            )[Math.round(v * 4)]
            return [p.x + a * 0.027, p.y + b * 0.017 * t.z * -1, p.z + b * 0.017 * t.y]
          },
          wenge,
        )
      }),
      plank(0, 0.3, 0.33, 2 * half, 0.045, 0.03, wenge),
      plank(0, 0.3, -0.4, 2 * half, 0.045, 0.03, wenge),
      ...both.map((s) => plank(s * half, 0.3, -0.04, 0.03, 0.045, 0.74, wenge)),
    ),
  )
  put('bath fur sling', () => {
    const hang = (t: number): Point => {
      // From the front rail down into the seat, up over the back and down behind it.
      const p: Point[] = [
        [0.36, 0.33],
        [0.2, 0.31],
        [0.02, 0.27],
        [-0.16, 0.29],
        [-0.3, 0.42],
        [-0.4, 0.58],
        [-0.46, 0.62],
        [-0.5, 0.52],
        [-0.51, 0.3],
      ]
      const k = clamp(t) * (p.length - 1),
        i = Math.min(p.length - 2, Math.floor(k)),
        f = ease(0, 1, k - i) * 0.35 + (k - i) * 0.65
      return [p[i][0] + (p[i + 1][0] - p[i][0]) * f, p[i][1] + (p[i + 1][1] - p[i][1]) * f]
    }
    const stripes: Paint = (x, y, z) => {
      const q = x + 0.012 * cloud(z * 9, y * 9)
      const wave = Math.cos((q / 0.047) * Math.PI * 2)
      return mix(
        0x2a211b,
        wave > 0.86 ? 0xb9ad98 : 0x5e4d3e,
        0.35 + 0.3 * wave + 0.45 * cloud(x * 90, z * 26 + y * 26),
      )
    }
    return indoors(
      sheet(
        100,
        80,
        (u, v) => {
          const [z, y] = hang(v),
            x = (u - 0.5) * 0.53
          return [x, y - 0.03 * (1 - (2 * u - 1) ** 2) + 0.008 * cloud(x * 70, v * 60), z]
        },
        stripes,
        true,
      ),
      sheet(
        20,
        40,
        (u, v) => {
          const [z, y] = hang(v),
            x = (u - 0.5) * 0.53
          return [x, y - 0.012 - 0.03 * (1 - (2 * u - 1) ** 2), z - 0.004]
        },
        0x8c8371,
        false,
      ),
    )
  })
}
// Bearskin, its outline read off the floor in plate 44: head and forelegs to the east.
const hideLine: Point[] = [
  [2.02, 0.23],
  [1.84, 0.22],
  [1.6, 0.3],
  [1.36, 0.29],
  [1.12, 0.27],
  [1.06, 0.4],
  [0.84, 0.37],
  [0.64, 0.24],
  [0.48, 0.21],
  [0.47, 0.35],
  [0.59, 0.52],
  [0.71, 0.63],
  [0.8, 0.72],
  [0.64, 0.77],
  [0.45, 0.78],
  [0.32, 0.8],
  [0.24, 0.86],
  [0.24, 1.02],
  [0.31, 1.18],
  [0.4, 1.23],
  [0.49, 1.21],
  [0.63, 1.2],
  [0.74, 1.22],
  [0.7, 1.36],
  [0.61, 1.5],
  [0.5, 1.57],
  [0.44, 1.64],
  [0.44, 1.72],
  [0.5, 1.76],
  [0.58, 1.71],
  [0.65, 1.62],
  [0.79, 1.55],
  [0.96, 1.49],
  [1.14, 1.48],
  [1.35, 1.49],
  [1.57, 1.52],
  [1.8, 1.47],
  [2.0, 1.42],
  [2.14, 1.38],
  [2.2, 1.24],
  [2.15, 1.02],
  [2.06, 0.88],
  [2.0, 0.63],
  [1.98, 0.42],
]
const pelt: Paint = (x, y, z) =>
  mix(0x0f0c0a, 0x3d3128, clamp(0.12 + 6 * (y - 0.02) + 0.55 * (cloud(x * 60, z * 60) - 0.3)))
const within = (x: number, z: number) => {
  let inside = false,
    near = 9
  for (let i = 0, j = hideLine.length - 1; i < hideLine.length; j = i++) {
    const [a, b] = hideLine[i],
      [c, d] = hideLine[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) inside = !inside
    const t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))
    near = Math.min(near, Math.hypot(x - a - t * (c - a), z - b - t * (d - b)))
  }
  return inside ? near : -near
}
function bear() {
  const roll = dice(44)
  const shape = new T.Shape(hideLine.map(([x, z]) => new T.Vector2(x, -z)))
  const ground = new T.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, 0.012, 0)
  ground.deleteAttribute('uv')
  // Tufts lie toward the tail and stand up in drifts.
  const tuft = new T.BufferGeometry()
  tuft.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [-0.006, 0, 0, 0.006, 0, 0, 0.003, 0.02, 0.022, -0.003, 0.02, 0.022, 0, 0.022, 0.06],
      3,
    ),
  )
  tuft.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4, 2, 1, 0, 3, 2, 0, 4, 2, 3])
  tuft.computeVertexNormals()
  const n = tuft.attributes.normal
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0.94, 0.34)
  const frames: T.Matrix4[] = []
  const m = new T.Matrix4(),
    turn = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0)
  while (frames.length < 9000) {
    const x = 0.2 + 2.05 * roll(),
      z = 0.17 + 1.63 * roll(),
      deep = within(x, z)
    if (deep < 0.004) continue
    const lie = Math.PI / 2 + 1.5 * (cloud(x * 3.2, z * 3.2) - 0.5) + 0.7 * (roll() - 0.5)
    const size = 0.75 + 0.6 * roll()
    m.compose(
      new T.Vector3(x, 0.01 + 0.022 * ease(0, 0.12, deep) * (0.6 + 0.8 * cloud(x * 9, z * 9)), z),
      turn.setFromAxisAngle(up, lie),
      new T.Vector3(size, size * (0.7 + 0.5 * ease(0, 0.1, deep)), size),
    )
    frames.push(m.clone())
  }
  return indoors(
    painted(ground, 0x120e0c),
    sown(tuft, frames, (x, y, z) => pelt(x, y, z)),
  )
}

export function bathRoom() {
  walls()
  overhead()
  sunken()
  put('bath floor', floor)
  put('bath window frame', frame)
  put('bath net', net)
  put('bath rod', rod)
  vanity()
  group(W, round.y, round.z, 90, () => {
    put('bath mirror', mirror)
    put('bath mirror rim', bezel)
  })
  group(W, 0, basin.z, 90, () => {
    basinTop()
    put('bath bowl', bowl)
    put('bath pipes', pipes)
    for (const [x, z] of [
      [-0.46, 0.1],
      [0.47, 0.1],
      [0.36, 0.07],
      [-0.33, 0.07],
    ])
      group(x, basin.y, z, 0, () => bottle(1.05))
  })
  for (const s of both)
    for (const z of [0.3, bath.pier - 0.28])
      group(s > 0 ? W - (z < 1 ? 0.045 : 0) : z < 1 ? 0.045 : 0, 2.06, z, s > 0 ? 90 : -90, () => {
        put('bath cresset', cresset)
        put('bath cresset bracket', bracket)
      })
  group(lamp.x, lamp.y, lamp.z, 0, () => {
    put('bath dish', dish)
    put('bath rods', rods)
  })
  put('bath curtain', drape)
  group(2.03, 0, 0.66, 100, tub)
  group(0.52, 0, 2.3, -62, lounge)
  put('bath bear', bear)
}
