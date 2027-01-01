// The two halls of Sèvres and the court between them, in metres. The plan is
// read from the vertical air photograph of 24 May 1925. The heights and the
// corners of the south faces come from A45501S, A45520S and A45583S solved
// together. They agree with the plan within half a metre.
import { windBearing } from '../../kit/flags/index.ts'
import { mast } from '../../kit/flags/mast.ts'
import * as T from 'three'
import { backedPane, beam, both, box, finish, group, relief } from '../../kit/kit.ts'
import { inscription } from '../../kit/lettering.ts'
import {
  blooms,
  ease,
  fuse,
  hedge,
  jointed,
  painted,
  planting,
  sheet,
  slab,
  turned,
  type V3,
} from '../../kit/southKit.ts'
import { fit, garden, hall, piers } from './sevresSites.ts'
import { mix, noise, white } from './faience.ts'
import { sevresGarden } from './sevresGarden.ts'
import { blondat, cutout, oval } from './blondat.ts'
import { figureTone } from './sevresOval.ts'

const wide = hall.long / 2,
  half = hall.deep / 2
const lip = 4.4,
  top = 5.6,
  dado = 2.7,
  brim = 0.2
const bronze = 0x4a3f30
type P2 = [x: number, z: number]
// Eight sides, the two ends bowed. South face first, then round by the east.
function outline(out = 0): P2[] {
  const w = wide + out,
    d = half + out,
    [cx, cz] = hall.cut
  const end = (s: number): P2[] =>
    Array.from({ length: 13 }, (_, i) => {
      const t = (i / 12) * 2 - 1
      return [s * (w + 0.42 * (1 - t * t)), -s * t * (d - cz)]
    })
  return [[cx - w, d], [w - cx, d], ...end(1), [w - cx, -d], [cx - w, -d], ...end(-1), [cx - w, d]]
}
const run = (path: P2[]) => {
  const at = [0]
  for (let i = 1; i < path.length; i++)
    at.push(at[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]))
  return at
}
// A fresh coat of lime takes hardly any stain: paint without alpha, see paintedStone.ts. The
// plates show one even wall here, and the usual stains veined it like marble (A47976).
function limed(g: T.BufferGeometry) {
  const c = g.attributes.color
  for (let i = 0; i < c.count; i++) c.setW(i, 0)
  return g
}
// Lime wash over staff, a little darker where rain runs off the ledge and at the foot.
function wash(s: number, y: number, ledge: number) {
  const below = ledge - y
  const run = below > 0 ? 0.08 * noise(s * 3.1, 3) * Math.exp(-below * 1.6) : 0
  return mix(
    0xeeece7,
    0x8f887a,
    run + 0.03 * noise(s * 0.6, y * 0.9) + 0.14 * Math.exp(-Math.max(0, y) * 5),
  )
}
// A wall that follows `path`. `piece` is the length between two joints, nothing for none.
function along(
  path: P2[],
  y0: number,
  y1: number,
  ledge: number,
  piece = 1.02,
  skip?: (x: number, z: number) => boolean,
) {
  const at = run(path),
    parts: T.BufferGeometry[] = []
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]],
      l = at[i] - at[i - 1]
    if (l < 1e-6 || skip?.((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue
    // Joints between the cast pieces (A45501S).
    const pieces = Math.max(1, Math.round(l / (piece || 1)))
    parts.push(
      jointed(
        sheet(
          Math.max(1, Math.round(l / 0.25)),
          6,
          (u, v) => [a[0] + (b[0] - a[0]) * u, y0 + (y1 - y0) * v, a[1] + (b[1] - a[1]) * u],
          (x, y, z) => wash(at[i - 1] + Math.hypot(x - a[0], z - a[1]), y, ledge),
        ),
        ([x, , z]) =>
          piece ? [(Math.hypot(x - a[0], z - a[1]) / l) * pieces, l / pieces, 0.5, 9] : [0.5, 9, 0.5, 9],
      ),
    )
  }
  return fuse(...parts)
}
function plate(path: P2[], y: number, paint: number, down = false) {
  const g = new T.ShapeGeometry(new T.Shape(path.map(([x, z]) => new T.Vector2(x, -z)))).rotateX(
    -Math.PI / 2,
  )
  if (down) g.scale(1, -1, 1).index!.array.reverse()
  return painted(g.translate(0, y, 0), paint)
}
// Narrow upright tiles between thin pale fillets that stand out from them. Laid flat, A47088S
// shows their level joints too: 26 cm apart, in every other strip 5.5 cm lower, and not half as
// strong as the upright ones. `at` gives
// the place for a distance along the wall, a height and how far out it stands.
function bond(
  at: (q: number, y: number, out: number) => [number, number, number],
  count: number,
  pitch: number,
  high: number,
  back = false,
  course = { tall: 0.26, step: 0.055, from: 0.08 },
) {
  const fillet = 0.015,
    proud = 0.007,
    pale = 0xf4f1ec,
    parts: T.BufferGeometry[] = []
  const patch = (
    [q0, o0]: [number, number],
    [q1, o1]: [number, number],
    tone: (y: number) => number,
    rows: number[],
  ) => {
    const [a, b] = back
      ? [
          [q1, o1],
          [q0, o0],
        ]
      : [
          [q0, o0],
          [q1, o1],
        ]
    for (let r = 1; r < rows.length; r++)
      parts.push(
        sheet(
          1,
          1,
          (u, v) => at(u ? b[0] : a[0], v ? rows[r] : rows[r - 1], u ? b[1] : a[1]),
          (_x, y) => tone(y),
        ),
      )
  }
  const rows = [0, 0.5, high].filter((y) => y <= high)
  for (let i = 0; i < count; i++) {
    const q = i * pitch
    const own = mix(0xdcd8cf, 0xd5d0c7, noise(i * 5.3, 2.2))
    patch([q + fillet, 0], [q + pitch, 0], (y) => mix(own, 0x8f887b, 0.25 * ease(0.5, 0, y)), rows)
    for (const [a, b] of [
      [0, 0.003],
      [0.003, fillet - 0.003],
      [fillet - 0.003, fillet],
    ])
      patch([q + a, a ? proud : 0], [q + b, b < fillet ? proud : 0], () => pale, [0, high])
    for (let y = high - course.from - (i % 2) * course.step; y > 0.05; y -= course.tall)
      patch([q + fillet, 0.003], [q + pitch, 0.003], () => mix(own, pale, 0.65), [y - 0.006, y + 0.006])
  }
  return fuse(...parts)
}
// The corners towards the garden, and the long sides, are tiled to `dado`. There and at
// 1.82 m every second tile stands out a little and catches the light (A47066, A47088S).
function tiledWalls(path: P2[], skip: (x: number, z: number) => boolean, high = dado) {
  const parts: T.BufferGeometry[] = []
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (l < 1e-6 || skip((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue
    const count = Math.round(l / 0.083),
      pitch = l / count
    const [tx, tz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
    parts.push(
      bond(
        (q, y, out) => [a[0] + tx * q - tz * out, y, a[1] + tz * q + tx * out],
        count,
        pitch,
        high,
        false,
        // Here each joint lies half a tile beside its neighbours (A47088S, at the left edge).
        { tall: 0.34, step: 0.17, from: 0.17 },
      ),
    )
    // On the street one straight edge ends them, without the little ledges (A47976).
    if (high < dado)
      parts.push(
        slab(0, 0, 0, l, 0.03, 0.04, 0xeeece7)
          .rotateY(Math.atan2(-tz, tx))
          .translate((a[0] + b[0]) / 2, high - 0.01, (a[1] + b[1]) / 2),
      )
    else
      for (const y of [1.82, high])
        for (let k = 0; k < count; k += 2) {
          const q = (k + 0.54) * pitch
          parts.push(
            slab(0, 0, 0, pitch * 0.92, 0.035, 0.05, 0xf4f1ec)
              .rotateY(Math.atan2(-tz, tx))
              .translate(a[0] + tx * q, y - 0.02, a[1] + tz * q),
          )
        }
  }
  return fuse(...parts)
}
// Both halls open to the garden through a mouth as high as the wall, between two
// reeded fields that turn round into it. Beyond them the wall is smooth and holds a
// round relief. A47066 shows the east front square on, A47088S the west one.
const mouth = { half: 1.52, turn: 0.3, field: 1.82, relief: 4.22, up: 2.75 }
// The bowed line of a front, out from the middle of the hall.
const bow = (z: number) => wide + 0.42 * (1 - Math.min(1, (z / (half - hall.cut[1])) ** 2))
function shell(side: number) {
  // The bowed fronts are made apart. On the street the tiles of the cut corners end a little lower,
  // under the thin line that A47976 shows there.
  const front = (x: number, _z: number) => Math.abs(x) > wide - 0.02
  const long = (x: number, z: number) => front(x, z) || Math.abs(z) > half - 0.02
  const street = (x: number, z: number) => front(x, z) || (!long(x, z) && x > 0)
  const tiled = (x: number, z: number) => long(x, z) || x < 0
  const low = 2.48
  const face = outline(),
    edge = outline(0.36),
    inner = outline(-0.24)
  const g = fuse(
    tiledWalls(face, street),
    along(face, dado, lip, lip, 0, street),
    tiledWalls(face, tiled, low),
    along(face, low, lip, lip, 0, tiled),
    // The ledge throws the shadow line; the fascia stands flush with the wall.
    along(edge, lip, lip + brim, lip + brim, 0),
    openFront(true),
    openFront(false).rotateY(Math.PI),
    plate(edge, lip, 0xcfc8b9, true),
    plate(edge, lip + brim, 0xe3e0db),
    // Neither plate of the garden shows a joint in the fascia.
    along(outline(0.02), lip + brim, top, top, 0),
    along([...inner].reverse(), top - 0.42, top, top),
    plate(inner, top - 0.42, 0x8d897f),
  )
  // Coping of the fascia, a strip that follows the plan.
  const rim = outline(0.05)
  const cap = sheet(
    rim.length - 1,
    1,
    (u, v) => {
      const i = Math.round(u * (rim.length - 1)),
        q = v > 0.5 ? inner[i] : rim[i]
      return [q[0], top, q[1]]
    },
    0xe6e4df,
  )
  const whole = limed(fuse(g, cap))
  whole.name = 'jointed shell'
  return whole
}
// A bowed front with its mouth, and toward the garden the holes for the two reliefs.
// A47976 shows the street front of the west hall as its twin.
function openFront(court: boolean) {
  const end = half - hall.cut[1]
  const free = (z: number, y: number) => {
    const off = Math.abs(z)
    let d = off - mouth.half - mouth.field + 0.01
    for (const s of court ? both : []) {
      const q = Math.hypot((z - s * mouth.relief) / oval.w, (y - mouth.up) / oval.h)
      // The thin line round each relief is the edge of its hole.
      d = Math.min(d, (q - 1) * oval.w)
    }
    return d
  }
  const front = cutout(
    [-end, end, 0, lip],
    0.1,
    free,
    // Seen from the garden, z grows to the right.
    (z, y) => [-bow(z), y, z],
    (z, y) => mix(wash(z + 20, y, lip), 0xf1efeb, 0.35),
  )
  const parts = [front]
  // Upright strips between raised fillets. A47066 counts 24 of them across a field, with
  // three swells of eight strips each. In A47088S the last strips of a swell look half as wide as the
  // first, so its ends turn 17 degrees away: it stands out 4.5 cm.
  const arc = mouth.field - mouth.turn + (mouth.turn * Math.PI) / 2
  const n = Math.round(arc / 0.083),
    pitch = arc / n
  for (const s of both) {
    const long = n * pitch,
      flat = long - (mouth.turn * Math.PI) / 2
    const from = mouth.half + mouth.turn + flat
    // Along the wall toward the mouth, round the corner, then 60 cm inside.
    const path = (q: number): { p: P2; n: P2 } => {
      if (q < flat) {
        const z = s * (from - q)
        return { p: [-bow(z), z], n: [-1, 0] }
      }
      const a = Math.min((q - flat) / mouth.turn, Math.PI / 2),
        x0 = -bow(s * (mouth.half + mouth.turn))
      const rest = Math.max(0, q - long)
      return {
        p: [
          x0 + mouth.turn * (1 - Math.cos(a)) + rest,
          s * (mouth.half + mouth.turn * (1 - Math.sin(a))),
        ],
        n: [-Math.cos(a), -s * Math.sin(a)],
      }
    }
    const total = n + 7
    const at = (q: number, y: number, proud: number): [number, number, number] => {
      const { p, n: out } = path(q)
      const t = ((q / pitch) % 8) / 8
      const lift = proud + (q < long ? 0.006 + 0.045 * (1 - (2 * t - 1) ** 2) : 0.006)
      return [p[0] + out[0] * lift, y, p[1] + out[1] * lift]
    }
    parts.push(bond(at, total, pitch, lip, s > 0))
  }
  return fuse(...parts)
}
const names: Record<string, [string, string]> = { '1': ['fire', 'water'], '-1': ['air', 'earth'] }
function openPorch(side: number) {
  const y = garden.floor * fit.scale,
    w = mouth.half,
    deep = 4.6
  // The room behind is dark in the plates. Its walls and lamps are inferred.
  const wall = 0x2e2a25,
    x = -wide + 0.3 + deep / 2
  // A finger's breadth over the paving of the garden, which runs on under the hall. Level
  // with it, the two showed through each other in blocks. The sill hides the edge.
  box(x - 0.2, 0, 0, deep + 1, y + 0.012, 2 * w + 0.6, 0xb9b1a2)
  box(-wide - 0.36, y, 0, 0.36, 0.05, 2 * w, 0xd8d2c5)
  box(-wide + 0.3 + deep, y, 0, 0.2, lip - y, 2 * w + 1.6, wall)
  for (const s of both) {
    box(x + 0.15, y, s * (w + 0.1), deep + 0.3, lip - y, 0.2, wall)
    // A core that nobody sees. Hollow, the wall let a line of sun through along its foot.
    box(x + 0.15, y - 0.1, s * (w + 0.13), deep + 0.2, lip - y, 0.05, wall)
  }
  box(x, lip - 0.1, 0, deep + 0.9, 0.1, 2 * w + 0.6, 0x6a6255)
  for (const s of both) {
    // The wall is bowed, so each relief turns a little outward with it.
    const z = s * mouth.relief,
      slope = (0.84 * z) / (half - hall.cut[1]) ** 2
    const name = names[side][s < 0 ? 0 : 1]
    // The boy of the air is a cast, in sculptureSites.ts.
    if (name !== 'air')
      relief(
        'sevres-blondat ' + name,
        () => blondat(name),
        -bow(z) - 0.008,
        mouth.up,
        z,
        1,
        1,
        1,
        0xffffff,
        90 - (Math.atan(slope) * 180) / Math.PI,
      )
    vase(-wide - 0.6, z)
    // Pendant like a small balloon with a tassel.
    box(-wide + 1.4, 4.3, s * 0.62, 0.016, lip - 4.3, 0.016, bronze)
    relief(
      'sevres-lamp',
      () => {
        const g = turned(
          [
            [0, -0.36],
            [0.018, -0.34],
            [0.016, -0.24],
            [0.03, -0.2],
            [0.1, -0.12],
            [0.165, 0.02],
            [0.175, 0.1],
            [0.14, 0.19],
            [0.05, 0.24],
            [0, 0.245],
          ],
          28,
          (_x, h) => (h < -0.2 ? 0x8b7f68 : 0xeeeae0),
        )
        g.name = 'glazed-lamp'
        return g
      },
      -wide + 1.4,
      4.07,
      s * 0.62,
      1,
      1,
      1,
      0xffffff,
    )
    // Evergreen between the wall and the pool, let grow a little.
    const from = s * (mouth.half + 0.55),
      to = s * 6.35
    hedge(-wide - 0.3, y, (from + to) / 2, 0.42, 0.9, Math.abs(to - from))
  }
  // The name over the mouth, in low letters.
  for (const [text, h, w2, tall] of [
    ['MANUFACTURE NATIONALE', 5.6, 2.3, 0.115],
    ['SEVRES', 5.38, 0.62, 0.105],
  ] as const)
    relief(
      'sevres-name-' + text,
      () => painted(inscription(text), 0xf3f1ed),
      -bow(0) - 0.0225,
      h,
      0,
      w2,
      tall,
      0.014,
      0xffffff,
      90,
    )
}
// The street side. A47976 shows the northern half of the west hall's: four steps up to
// a dark opening, and beside it an oval over a white post without a vase. The drawing
// in the oval is only a tone there, a curled figure, and it is copied as that. The other
// half and the east hall repeat it. No plate shows a room behind, so the doors are shut.
const streetOval = { w: 0.84, h: 1.14 }
function streetSide() {
  const y = garden.floor * fit.scale,
    w = mouth.half,
    face = bow(0)
  for (let i = 0; i < 4; i++) {
    const out = 0.35 * (i + 1),
      x0 = face - 0.7
    box((x0 + face + out) / 2, 0, 0, face + out - x0, y * (1 - i / 4), 2 * (w + 0.3 + 0.5 * i), 0xd3d0ca)
  }
  const x = face - 0.62,
    leaf = w / 2
  box(x - 0.06, y, 0, 0.05, lip - y, 2 * w + 0.7, 0x1b1c1c)
  box(x, lip - 0.09, 0, 0.09, 0.1, 2 * w, bronze)
  box(x, 3.2, 0, 0.08, 0.08, 2 * w, bronze)
  for (let i = -2; i < 2; i++) {
    const z = (i + 0.5) * leaf
    backedPane(x - 0.02, y + 0.75, z, 0.02, lip - y - 0.8, leaf - 0.05, 0x262b2a)
    box(x, y, z, 0.05, 0.75, leaf - 0.02, bronze)
    for (const s of both) box(x, y, z + s * (leaf / 2 - 0.03), 0.07, lip - y, 0.055, bronze)
  }
  for (const s of both) {
    const z = s * mouth.relief,
      slope = (0.84 * z) / (half - hall.cut[1]) ** 2
    relief(
      'sevres-oval',
      () =>
        limed(
          sheet(
            96,
            40,
            (u, v) => {
              const a = u * 2 * Math.PI,
                groove = Math.exp(-(((v - 0.93) / 0.012) ** 2))
              return [
                -streetOval.w * v * Math.cos(a),
                streetOval.h * v * Math.sin(a),
                0.012 * Math.min(1, (1 - v) * 30) - 0.012 * groove,
              ]
            },
            (px, py) => {
              const light = figureTone(px / streetOval.w, py / streetOval.h)
              return mix(
                mix(wash(px + 3, py + 2, 9), 0xf1efeb, 0.35),
                light < 1 ? 0x000000 : 0xffffff,
                Math.abs(light - 1),
              )
            },
          ),
        ),
      bow(z) - 0.004,
      mouth.up,
      z,
      1,
      1,
      1,
      0xffffff,
      -90 + (Math.atan(slope) * 180) / Math.PI,
    )
    relief('sevres-post', post, bow(z) + 0.32, 0, z, 1.08, 1.6 / 1.08, 1.08, 0xffffff)
  }
}
// The roof light stands on a course of its own, and its sides lean in. A47976 gives its
// heights from the street, and A47065X shows the same block from the garden.
function attic() {
  const x = 0.35
  box(x, top - 0.42, 0, 8.54, 1.02, 8.54, 0xe1dfda)
  relief(
    'sevres-attic',
    () => {
      const [a, b, h] = [3.75, 3.23, 1]
      const side = sheet(
        12,
        4,
        (u, v) => {
          const r = a + (b - a) * v
          return [(2 * u - 1) * r, h * v, r]
        },
        (px, py) => wash(px + 5, py, h),
      )
      return limed(fuse(...[0, 1, 2, 3].map((i) => side.clone().rotateY((i * Math.PI) / 2))))
    },
    x,
    top + 0.6,
    0,
    1,
    1,
    1,
    0xffffff,
  )
  backedPane(x, top + 1.52, 0, 6.4, 0.05, 6.4, 0xaab4b1)
  for (let i = -4; i <= 4; i++) box(x + i * 0.79, top + 1.54, 0, 0.05, 0.07, 6.4, 0xd6d4cf)
}
// A turned profile without the corners between its points.
function round(p: P2[]) {
  const line = new T.SplineCurve(p.map(([r, y]) => new T.Vector2(r, y)))
  return line.getPoints(p.length * 4).map((q): P2 => [Math.max(0, q.x), q.y])
}
function post() {
  return limed(
    fuse(
      slab(0, 0, 0, 0.4, 1.06, 0.4, (a, b, c) =>
        mix(0xe9e7e2, 0xc9c2b3, 0.4 * noise(a * 5 + c * 4, b * 4) + 0.3 * ease(0.2, 0, b)),
      ),
      slab(0, 1.05, 0, 0.42, 0.03, 0.42, 0xe9e7e2),
    ),
  )
}
// A blue stoneware vase on a square post at the edge of the pool, before each relief.
function vase(x: number, z: number) {
  const y = garden.floor * fit.scale
  relief('sevres-post', post, x, y, z, 1, 1, 1, 0xffffff)
  relief(
    'sevres-vase',
    () => {
      // Pale at the shoulder and deep blue at the foot, as the glaze ran.
      const g = turned(
        round([
          [0, 0],
          [0.115, 0],
          [0.12, 0.02],
          [0.165, 0.12],
          [0.212, 0.24],
          [0.222, 0.32],
          [0.208, 0.4],
          [0.16, 0.465],
          [0.105, 0.49],
          [0.095, 0.5],
          [0.1, 0.53],
          [0.108, 0.54],
          [0.09, 0.545],
          [0.08, 0.56],
          [0.03, 0.575],
          [0, 0.578],
        ]),
        48,
        (a, h, c) => {
          const run = h + 0.07 * (noise(Math.atan2(a, c) * 5 + 9, h * 4) - 0.5)
          const base = mix(0x3b5c96, 0x6f93c0, ease(0.03, 0.27, run))
          return mix(
            mix(base, 0xa6bfd4, 0.75 * ease(0.24, 0.47, run)),
            0x35568c,
            0.25 * noise(a * 40, h * 30 + c * 40),
          )
        },
      )
      g.name = 'glazed-vase'
      return g
    },
    x,
    y + 1.08,
    z,
    1,
    1,
    1,
    0xffffff,
  )
}
function skylight(x: number, z: number, w: number, d: number, turn = 0) {
  const y = top - 0.42
  group(x, 0, z, turn, () => {
    box(0, y, 0, w, 0.34, d, 0xe1dfda)
    backedPane(0, y + 0.34, 0, w - 0.2, 0.05, d - 0.2, 0xaab4b1)
    const n = Math.max(2, Math.round(w / 0.7))
    for (let i = 0; i <= n; i++)
      box((i / n - 0.5) * (w - 0.2), y + 0.34, 0, 0.05, 0.09, d - 0.1, 0xd6d4cf)
  })
}
export function sevresHall(side: number) {
  group(0, 0, 0, side > 0 ? 0 : 180, () => {
    finish('cast', () => relief('sevres-shell' + side, () => shell(side), 0, 0, 0, 1, 1, 1, 0xffffff))
    openPorch(side)
    streetSide()
    // Roof lights of the air photograph. None shows above the fascia from the
    // ground, but for the large one of the west hall.
    if (side > 0) {
      skylight(-2.35, -0.3, 7.2, 3.1)
      skylight(-2.3, 4.6, 5.8, 3.2)
      skylight(-2.3, -5.2, 5.8, 4.2)
      for (const z of [-4.4, 4.7]) skylight(5.4, z, 3.5, 2.8)
      skylight(-7.3, -3.9, 2, 2)
    } else {
      attic()
      for (const u of both) for (const v of both) skylight(0.35 + u * 6.4, v * 5, 2.4, 2.3, 45)
      for (const v of both) skylight(0.35, v * 5.75, 4.6, 2.1)
    }
  })
}

// Stud-link chain from one iron plate to the next, 1.4 m apart. A45505.
const span = piers.x[1] - piers.x[0] - 0.66
function swag() {
  const sag = 0.33,
    pitch = 0.115
  const y = (t: number) => -4 * sag * t * (1 - t)
  const link = fuse(
    painted(new T.TorusGeometry(0.045, 0.012, 7, 16).scale(1.75, 1, 1), 0x2a2927),
    painted(new T.CylinderGeometry(0.008, 0.01, 0.08, 6), 0x2a2927),
  )
  const parts: T.BufferGeometry[] = [],
    m = new T.Matrix4(),
    turn = new T.Quaternion(),
    one = new T.Vector3(1, 1, 1)
  for (let t = 0.03, i = 0; t < 0.985; i++) {
    const lean = Math.atan2(y(t + 0.001) - y(t - 0.001), 0.002 * span)
    turn.setFromEuler(
      new T.Euler(0.35 + (i % 2) * (Math.PI / 2) + 0.12 * Math.sin(i * 5), 0, lean, 'ZYX'),
    )
    parts.push(link.clone().applyMatrix4(m.compose(new T.Vector3((t - 0.5) * span, y(t), 0), turn, one)))
    t += (pitch * Math.cos(lean)) / span
  }
  return fuse(...parts)
}
// The board of A45583S, before the middle opening to the south.
function board(z: number) {
  const y = garden.floor * fit.scale
  box(0, y, z, 1.5, 0.95, 0.09, 0xe5e2dc)
  // One shape for the whole text: single words are too small to be drawn from
  // the far side of the lily pool, where A45520S reads them.
  const text = () => {
    const words = (
      [
        ['MANUFACTURE NATIONALE', 0.8, 1.16, 0.065],
        ['DE', 0.7, 0.08, 0.05],
        ['SEVRES', 0.57, 0.36, 0.07],
        ['ENTREE', 0.4, 0.5, 0.1],
        ['PAR', 0.28, 0.13, 0.05],
        ['LE PAVILLON DE DROITE', 0.14, 1.12, 0.065],
      ] as const
    ).map(([word, line, w, h]) => inscription(word).scale(w, h, 0.012).translate(0, line, 0))
    // Accents of SÈVRES and ENTRÉE.
    const accent = (x: number, line: number, w: number, lean: number) =>
      new T.BoxGeometry(w, 0.012, 0.01).rotateZ(lean).translate(x, line, 0)
    return fuse(
      ...[...words, accent(-0.1, 0.615, 0.03, -0.5), accent(0.12, 0.462, 0.04, 0.5)].map((g) =>
        painted(g, 0x3d3a35),
      ),
    )
  }
  relief('sevres-board-text', text, 0, y, z + 0.047, 1, 1, 1, 0xffffff)
}
// The two rows of piers. Their fronts end in a fine saw edge that stands out
// past the cheeks, as the sunlit corners of A45505 show. The cheeks are smooth.
function pier() {
  const w = 0.55,
    h = 1.9,
    teeth = 36,
    out = 0.015,
    lip = 0.022
  const tone = (q: number, y: number) => wash(q + 1, y, h)
  // Each tooth slants out going up and drops back at its head.
  const saw = (v: number) => {
    const t = (v * teeth) % 1
    return out * (t < 0.7 ? t / 0.7 : (1 - t) / 0.3)
  }
  const rows = teeth * 10
  const front = sheet(6, rows, (u, v) => [(u - 0.5) * (w + 2 * saw(v)), h * v, w / 2], tone)
  // From the edge of the front back to the cheek.
  const edge = (i: number) =>
    sheet(
      1,
      rows,
      (u, v) => {
        const k = i > 0 ? 1 - u : u
        return [i * (w / 2 + k * saw(v)), h * v, w / 2 - lip * (1 - k)]
      },
      tone,
    )
  const face = fuse(front, edge(1), edge(-1))
  const cheek = sheet(
    1,
    12,
    (u, v) => [(u - 0.5) * w, h * v, w / 2],
    (q, y) => wash(q + 5, y, h),
  )
  return fuse(
    face,
    face.clone().rotateY(Math.PI),
    cheek.clone().rotateY(Math.PI / 2),
    cheek.rotateY(-Math.PI / 2),
    slab(0, h - 0.006, 0, w + 0.01, 0.014, w, 0xe6e4df),
  )
}
// Everything on the raised floor. Its middle is the group's.
export function sevresTerrace() {
  const y = garden.floor * fit.scale
  for (const s of both) {
    const z = s * piers.z
    for (const x of piers.x) {
      relief('sevres-pier', pier, x, y, z, 1, 1, 1, 0xffffff)
      // Iron plates that hold the chains, and a thin cord that hangs from each.
      for (const e of both) {
        box(x + e * 0.3, y + 0.92, z + s * 0.06, 0.03, 0.27, 0.11, 0x24231f)
        box(x + e * 0.302, y + 0.6, z + s * 0.06, 0.008, 0.33, 0.008, 0xb9b2a0)
      }
    }
    piers.x.slice(1).forEach((x, i) => {
      const mid = (piers.x[i] + x) / 2
      // The middle of the north side is left open: the only way in on foot
      // until the halls can be entered.
      if (s > 0 || Math.abs(mid) > 0.5)
        relief('sevres-chain', swag, mid, y + 1.06, z + s * 0.06, 1, 1, 1, 0xffffff)
    })
  }
  board(piers.z - 0.1)
  sevresGarden()
}

// The foot of a white pole, tiled to a little above head height. Read from
// A46215S; it is hidden in the others.
function tiledFoot() {
  const tiles = [0x9a7f5a, 0x7d8a74, 0xa8553c, 0x5c6f80, 0xc3a878, 0x8c4a38]
  const parts: T.BufferGeometry[] = [
    turned(
      [
        [0.13, 0],
        [0.13, 3.1],
        [0.09, 3.14],
      ],
      20,
      (x, y, z) => {
        if (y > 3.11) return 0xe7e6e2
        const row = Math.floor(y / 0.12),
          col = Math.floor((Math.atan2(x, z) / Math.PI + 1) * 4)
        return tiles[(row * 5 + col * 3 + ((row * col) % 4)) % 6]
      },
    ),
  ]
  for (let k = 0; k < 26; k++)
    parts.push(
      turned(
        [
          [0.1315, k * 0.12 - 0.004],
          [0.1315, k * 0.12 + 0.004],
        ],
        20,
        0xcfc6b3,
      ),
    )
  return fuse(...parts)
}
// Long tricolours, slack on their poles. The first pole is solved from A45520S,
// A45583S and A47087S, whose lines meet within a centimetre. A47087S shows its bare
// varnished wood, painted white to the hip. The second lies on its line of sight in A46215S where the
// air photograph has a mast before the wine tower. That distance makes it 15 m
// high, and its three bands 2.5, 3 and 2.9 m long. The hoists are inferred: the
// cloth never opens in a photograph.
export function sevresFlags() {
  for (const [x, z, height, drop, size, begin, bearing] of [
    [9.75, 260.26, 10.45, 0.55, 0.57, 18.8, windBearing],
    // The tower turns the air: in A46215S this one hangs to the south.
    [29.2, 296.3, 15, 0.95, 1, 4, 40],
  ]) {
    const tiled = height > 12
    if (tiled) relief('sevres-flag-foot', tiledFoot, x - fit.x, 0, z - fit.z, 1, 1, 1, 0xffffff)
    mast(
      {
        height,
        foot: 0.092,
        tip: 0.05,
        colour: 0xe7e6e2,
        bands: tiled ? undefined : { first: 0.95, high: height, colour: 0xd2bd92 },
        end: 'cap',
        endColour: 0xd6d4cf,
        cleat: tiled ? 3.5 : 1.5,
      },
      x - fit.x,
      0,
      z - fit.z,
      { kind: 'streamer', design: 'france', drop, size, begin, bearing },
    )
  }
}
