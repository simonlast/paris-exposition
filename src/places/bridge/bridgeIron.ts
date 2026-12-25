import { registerRigid } from '../../renderer/staticBatches.ts'
import { selectFaces, type Selection } from '../../geometry/casting.ts'
import access from '../../baked/ironAccess.json' with { type: 'json' }
import { archSoffit, halfSpan, ribDepth, ribTop } from './bridgeProfile.ts'
export { archSoffit } from './bridgeProfile.ts'
import { smooth } from '../../geometry/normals.ts'
import * as T from 'three'
import {
  bridgePoint,
  railOffset,
  railWalk,
  station,
  surveyPitch,
  transverse,
} from '../../archive/surveys/bridgeSurvey.ts'
import { closeCity, reflectedCity } from '../../kit/kit.ts'

// Count from the centre cartouche in A73764X. On the west face the seven
// lamps occupy alternate supports, beginning one and a half bays out.
// Use the same rhythm on the east face pending a similarly clear plate.
export const ironPitch = surveyPitch
export const lampCentres = Array.from({ length: 7 }, (_, i) => (i * 2 + 1.5) * ironPitch)

// Build both halves in one casting frame. Its longitudinal coordinate is
// station b. The existing moulding templates use an origin 255 mm below
// the pavement, giving a 1.015 m rail head and a 1.165 m lamp seat.
export const railLimit = 55.8
export const ironDatum = (b: number) => railWalk(b) - 0.255
export const lampSeat = (b: number) => ironDatum(b) + 1.42
const road = ironDatum
const terminalStation = 54.97
const edge = 19.78
export const castingScale = railOffset / edge
const brass = 0xe1c689,
  porcelain = 0x7f807c
const iron = 0x7a7c7b,
  lip = 0x939593,
  shadow = 0x373b3a,
  bronze = 0xe1c689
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
  // Each profile edge has its own vertices. Skip buried walls at the
  // source, retaining the original end caps and every surviving normal.
  function strip(rows: Point[][], c: number, closed = true, caps = false, omit?: number[]) {
    const n = rows[0].length
    for (let j = 0; j < (closed ? n : n - 1); j++) {
      if (omit?.includes(j)) continue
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
      // Concave stepped mouldings have an XY profile. A fan rooted
      // at the lower corner overlaps its own undercuts. Reuse one
      // triangulation for the two ends. The shorter caps are convex.
      if (n >= 8) {
        const outline = rows[0].map(([x, y]) => new T.Vector2(x, y))
        for (const [i, j, k] of T.ShapeUtils.triangulateShape(outline, []))
          faces(a + i, a + k, a + j, a + n + i, a + n + j, a + n + k)
      } else for (let i = 2; i < n; i++) faces(a, a + i, a + i - 1, a + n, a + n + i - 1, a + n + i)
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
    omit?: number[],
  ) {
    strip(
      Array.from({ length: steps + 1 }, (_, i) => {
        const z = a + ((b - a) * i) / steps
        return profile.map(([x, h]): Point => [x, y(z) + h, z])
      }),
      c,
      closed,
      caps,
      omit,
    )
  }
  function block(x: number, y: number, z: number, w: number, h: number, d: number, c: number) {
    sweep(rect(x, y, w, h), z - d / 2, z + d / 2, 1, () => 0, c, true, true)
  }
  // One continuous mitred frame on each face of the square die.
  // The back enters the post and the lower edge of the field enters
  // the raised rim. Neither surface needs a hidden wall.
  function panel(x: number, h: number, z: number, side: number, d: number) {
    function ring(depth: number, low: number, high: number, inset: number): Point[] {
      const u = x + side * depth,
        r = side * (d / 2 - inset)
      return [
        [u, h + low, z + r],
        [u, h + low, z - r],
        [u, h + high, z - r],
        [u, h + high, z + r],
      ]
    }
    function face(row: Point[], c: number) {
      const a = used / 3
      for (const v of row) vertex(v, c)
      quad(a, a + 1, a + 2, a + 3)
    }
    const back = ring(0.014, 0.37, 1.0795, 0.0455)
    strip([ring(-0.006, 0.37, 1.0795, 0.0455), back], shadow)
    const reveal = ring(0.014, 0.3745, 1.0795, 0.0455)
    face([back[0], back[1], reveal[1], reveal[0]], shadow)
    const outer = ring(0.056, 0.3745, 1.0795, 0.0455)
    const inner = ring(0.056, 0.4175, 1.0365, 0.0865)
    const bed = ring(0.0235, 0.4175, 1.0365, 0.0865)
    strip([reveal, outer], lip)
    strip([outer, inner], lip)
    strip([inner, bed], lip)
    face(ring(0.0235, 0.3745, 1.076, 0.049), shadow)
    const field = ring(0.033, 0.406, 1.032, 0.088)
    const seat = ring(0.021, 0.406, 1.032, 0.088)
    strip(
      [seat, field].map(([a, b, c, d]) => [b, c, d, a]),
      iron,
      false,
    )
    face(field, iron)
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
  // Rol x5216–6531 and Léon x1307–1603. Three curls per surveyed
  // station. The relief turns away from the centre on both halves.
  function scrolls() {
    const pitch = ironPitch / 3
    // Abscissa from the large gilded eye, low edge, upper crest and
    // engraved flute. All follow the varying slope of the girder.
    const profiles = [
      [-0.33, -0.135, 0.165, 0.052],
      [-0.237, -0.17, 0.18, 0.044],
      [-0.135, -0.187, 0.15, -0.025],
      [-0.055, -0.188, 0.163, 0.003],
      [0.047, -0.172, 0.194, 0.081],
      [0.145, -0.13, 0.209, 0.12],
      [0.253, -0.089, 0.203, 0.125],
      [0.326, -0.092, 0.194, 0.108],
      [0.396, -0.106, 0.175, 0.091],
      [0.466, -0.09, 0.16, 0.078],
      [0.53, -0.087, 0.167, 0.071],
      [0.595, -0.092, 0.188, 0.06],
      [0.67, -0.135, 0.165, 0.052],
    ]
    for (const side of [-1, 1]) {
      const posAt = (t: number, h: number, relief: number): Point => {
        const b = side * pitch * (t + 0.14)
        return [19.87 + relief, archSoffit(b) + ribDepth(b) * 0.52 + h * pitch, b]
      }
      function row(start: number, n: number) {
        const k = used / 3 - n
        if (k === start) return
        for (let i = k - n; i < k - 1; i++) {
          if (side > 0) quad(i, i + 1, i + n + 1, i + n)
          else quad(i, i + n, i + n + 1, i + 1)
        }
      }
      const first = used / 3
      for (let i = 1; i <= 42; i++) {
        for (let j = i === 1 ? 0 : 1; j < profiles.length; j++) {
          const [u, lo, hi, flute] = profiles[j]
          const end = (i === 1 && j === 0) || (i === 42 && j === profiles.length - 1)
          for (const [y, depth, shade] of [
            [lo, -0.012, 0.42],
            [lo + 0.017, 0.083, 0.82],
            [lo + 0.046, 0.092, 1.12],
            [flute, 0.029, 0.75],
            [flute * 0.5 + hi * 0.5, 0.077, 1.02],
            [hi, -0.012, 0.6],
          ])
            vertex(posAt(i + u, y, end ? -0.009 : depth), lip, shade)
          row(first, 6)
        }
      }
      for (let i = 1; i <= 42; i++) {
        // The broad gold turn, the small gilt return below it, then the
        // inward pale curl. Both edges of each turn go into the backing.
        // Preserve edge curves without extra triangles in the hidden
        // backing. Use cubic midpoints on the crest, two crest intervals
        // for every interval of the edges sunk into the plate.
        function turn(path: number[][], c: number) {
          const point = (j: number) => path[Math.max(0, Math.min(j, path.length - 1))]
          const tri = (a: number, b: number, c: number) => {
            index[written++] = a
            index[written++] = side > 0 ? b : c
            index[written++] = side > 0 ? c : b
          }
          let last = used / 3
          for (let j = 0; j < path.length; j++) {
            const [u, v, r, d] = path[j]
            const tip = j === 0 || j === path.length - 1
            const a = point(j - 1),
              b = point(j + 1)
            if (j > 0) {
              const prev = point(j - 2)
              const mid = (k: number) => (9 * (a[k] + path[j][k]) - b[k] - prev[k]) / 16
              vertex(posAt(i + mid(0), mid(1), mid(3)), c)
            }
            const k = used / 3
            vertex(posAt(i + u, v, d), c)
            if (!tip) {
              const du = b[0] - a[0],
                dv = b[1] - a[1],
                w = r / Math.hypot(du, dv)
              vertex(posAt(i + u + dv * w, v - du * w, -0.012), c)
              vertex(posAt(i + u - dv * w, v + du * w, -0.012), c)
            }
            if (j > 0) {
              const m = k - 1
              const l = j === 1 ? k : last
              const q = tip ? last : k
              tri(last, m, l + 1)
              tri(last, l + 2, m)
              if (j > 1 && !tip) {
                tri(m, k + 1, last + 1)
                tri(last + 2, k + 2, m)
              }
              tri(m, k, q + 1)
              tri(m, q + 2, k)
            }
            last = k
          }
        }
        turn(
          [
            [0.05, 0.18, 0, -0.008],
            [-0.028, 0.138, 0.032, 0.101],
            [-0.077, 0.067, 0.039, 0.112],
            [-0.082, -0.002, 0.041, 0.117],
            [-0.054, -0.049, 0.041, 0.118],
            [0.0, -0.06, 0.029, 0.114],
            [0.04, -0.036, 0.025, 0.089],
            [0.042, 0.035, 0, -0.008],
          ],
          0xffdf99,
        )
        const base = used / 3
        for (let j = 0; j < 13; j++) {
          const theta = ((Math.PI * 2) / 13) * j
          const r = Math.cos(theta),
            s = Math.sin(theta)
          vertex(posAt(i + 0.007 + 0.063 * r, 0.071 * s, -0.008), 0xffdf99)
          vertex(posAt(i + 0.008 + 0.048 * r, 0.045 * s, 0.125), 0xffdf99)
        }
        vertex(posAt(i + 0.016, 0.011, 0.149), 0xffdf99)
        for (let j = 0; j < 13; j++) {
          const a = base + j * 2,
            b = base + ((j + 1) % 13) * 2
          if (side > 0) quad(a, a + 1, b + 1, b)
          else quad(a, b, b + 1, a + 1)
          index[written++] = a + 1
          index[written++] = side > 0 ? base + 26 : b + 1
          index[written++] = side > 0 ? b + 1 : base + 26
        }
        turn(
          [
            [0.397, -0.038, 0, -0.008],
            [0.372, -0.099, 0.015, 0.038],
            [0.35, -0.125, 0.018, 0.073],
            [0.322, -0.13, 0.017, 0.084],
            [0.307, -0.105, 0.021, 0.097],
            [0.32, -0.056, 0, -0.008],
          ],
          0xffdf99,
        )
        turn(
          [
            [-0.141, -0.032, 0, -0.008],
            [-0.215, 0.035, 0.038, 0.091],
            [-0.245, 0.119, 0.039, 0.104],
            [-0.221, 0.164, 0.033, 0.111],
            [-0.166, 0.178, 0.036, 0.113],
            [-0.134, 0.144, 0.029, 0.097],
            [-0.154, 0.105, 0.028, 0.094],
            [-0.215, 0.083, 0, -0.008],
          ],
          lip,
        )
      }
    }
  }
  // Rol 7492 x1300–2150 y580–1040 resolves the six curled tips and
  // fluted raised centre. W29 gives the position on the west face.
  function ribEnd(sign: number) {
    const first = used / 3
    const n = 48
    const z = 53.774 * sign
    const h = -6.168
    // A continuous scalloped rim turns up between the tips, then
    // folds into the dark annular groove around the smaller flutes.
    for (let row = 0; row < 7; row++) {
      for (let i = 0; i < n; i++) {
        const k = (n + sign * i) % 8
        const tip = [1, 0.58, 0.143, 0.022, 0, 0.028, 0.211, 0.717][k]
        const rim = Math.sin((k * Math.PI) / 8)
        const channel = k === 1 || k === 7 ? 0.047 : 0
        const ridge = i % 2
        const [x, r, twist, light] = [
          [19.812, 0.167, 0.13, 0.55],
          [20.108 + 0.082 * tip, 0.296 + 0.231 * tip, 0.131, 0.84],
          [20.189 + 0.096 * tip - channel, 0.269 + 0.153 * tip, 0.084, 1],
          [20.199 + 0.087 * rim, 0.21 + 0.037 * rim, 0.119, 1],
          [20.121, 0.192, 0.141, 0.58],
          [20.222 + 0.039 * ridge, 0.154 + 0.018 * ridge, 0.101, 0.716 + 0.29 * ridge],
          [20.32 + 0.011 * ridge, 0.037, 0.069, 0.68 + 0.3 * ridge],
        ][row]
        const a = (2 * Math.PI * i) / n + sign * twist
        vertex([x, h + r * Math.cos(a), z + r * Math.sin(a)], brass, light)
      }
    }
    const centre = used / 3
    vertex([20.351, h, z], brass)
    for (let i = 0; i < n; i++) {
      const a = first + i,
        b = first + ((i + 1) % n)
      for (let j = 0; j < 6 * n; j += n) quad(j + a, j + b, j + b + n, j + a + n)
      index[written++] = a + 6 * n
      index[written++] = b + 6 * n
      index[written++] = centre
    }
    function stitch(start: number, width: number) {
      const j = used / 3 - width * 2
      if (j < start) return
      for (let a = j; a < j + width - 1; a++) {
        if (sign > 0) quad(a, a + width, a + width + 1, a + 1)
        else quad(a, a + 1, a + width + 1, a + width)
      }
    }
    // The last scroll on the rib winds inwards through a turn and a half.
    // Wind a raised band into the plate with a corrugated inner shoulder.
    const base = used / 3
    for (let i = 0; i <= 42; i++) {
      const t = i / 42,
        a = -1.39 - 9.37 * t
      const radius = 0.238 - 0.218 * t
      const fold = i % 2
      for (const [k, depth] of [
        [-1, 0],
        [-0.63, 0.248],
        [0.18, 0.368 - 0.056 * fold],
        [0.82, 0.245 - 0.019 * fold],
        [1, 0],
      ]) {
        const r = radius + k * (0.012 + 0.09 * (1 - t))
        const x = 19.843 + (i === 0 || i === 42 ? 0 : depth * (1 - 0.154 * t))
        vertex([x, -5.953 + r * Math.cos(a), sign * (52.837 + r * Math.sin(a))], brass)
      }
      stitch(base, 5)
    }
    // Fluted leaves taper into the rib at their edges, folding over
    // one another as they rise from the root of the spiral.
    for (const [b, top, rise, width] of [
      [51.806, -6.071, -0.118, 0.096],
      [51.681, -5.951, -0.041, 0.128],
      [51.692, -5.804, 0.016, 0.117],
      [51.912, -5.6, 0.009, 0.093],
      [52.019, -5.426, 0.096, 0.132],
      [52.398, -5.483, 0.087, 0.081],
    ]) {
      const start = used / 3
      for (const t of [0, 0.18, 0.39, 0.58, 0.728, 0.91, 1]) {
        const curve = 4 * t * (1 - t)
        const roll = Math.sin(t * 11.1 + 7 * top)
        for (const [k, d] of [
          [-1, 0],
          [-0.73, 0.268],
          [-0.46, 0.225],
          [0, 0.343],
          [0.43, 0.19],
          [0.73, 0.251],
          [1, 0],
        ]) {
          const y = T.MathUtils.lerp(-5.94 + width * 0.32, top, t) + curve * (rise + 0.032 * roll)
          const lobe = k * width * (0.061 + curve * (1 + k * 0.185 * roll))
          const height = d * Math.sqrt(curve) * (1 + roll * k * 0.21)
          vertex([19.837 + height, y + lobe, sign * T.MathUtils.lerp(52.73 + rise * 0.2, b, t)], brass)
        }
        stitch(start, 7)
      }
    }
  }

  function geometry(selection?: Selection) {
    if (used > pos.length || written > index.length)
      throw Error('Bridge casting exceeded geometry budget')
    if (selection)
      ({ used, written } = selectFaces(selection, used, pos, colour, index.subarray(0, written)))
    const g = new T.BufferGeometry()
    const points = pos.subarray(0, used),
      triangles = index.subarray(0, written)
    g.setAttribute('position', new T.BufferAttribute(points, 3))
    g.setAttribute('color', new T.BufferAttribute(colour.subarray(0, used), 3))
    g.setIndex(new T.BufferAttribute(triangles, 1))
    // Preserve the area-weighted accumulation in float. Only the final
    // unit vector is bounded, so signed normalized shorts are sufficient.
    const normals = smooth(points, triangles)
    const packed = new Int16Array(normals.length)
    for (let i = 0; i < normals.length; i++) packed[i] = Math.round(normals[i] * 32767)
    g.setAttribute('normal', new T.BufferAttribute(packed, 3, true))
    return g
  }
  function shoe(base: number, z: number, terminal: boolean) {
    // The splayed foot intersects the sloping rib on both edges. Thin
    // overhang and an undercut below the shaft, Rol x6226–6400 y3950–4060.
    strip(
      [
        [-0.043, 0.286, 0.289],
        [0.108, 0.286, 0.289],
        [0.201, 0.25, 0.245],
        [0.259, 0.25, 0.245],
        [0.281, 0.29, 0.281],
        [0.345, 0.29, 0.281],
      ].map(([t, r, w]) => {
        // A horizontal bottom at this depth appeared through the underside
        // of the rolled edge. Follow the slope at each end of the seat.
        const y = (b: number) => (t < 0 ? (terminal ? -5.85 : ribTop(b) - 0.036) : base + t)
        return [
          [19.68 - r, y(z + w), z + w],
          [19.68 + r, y(z + w), z + w],
          [19.68 + r, y(z - w), z - w],
          [19.68 - r, y(z - w), z - w],
        ] as Point[]
      }),
      lip,
      true,
      true,
    )
    if (terminal) return
    // The later upstream and downstream views both show the ornament
    // turning out towards the rib. Sink all four borders in the plinth.
    const start = used / 3
    for (let i = 0; i <= 12; i++) {
      const u = i / 6 - 1,
        s = u * u,
        groove = i % 2,
        seat = 0.054 + ribTop(z + 0.256 * u) - base - 0.04
      for (const [x, y, w] of [
        [19.921, seat, 0.256],
        [20.107 - 0.035 * groove, seat + 0.029 + 0.026 * groove, 0.256],
        [20.02 - 0.026 * groove, 0.227 - 0.034 * s, 0.179],
        [19.917, 0.309 - 0.019 * s, 0.153],
      ]) {
        vertex([Math.abs(u) === 1 ? 19.91 : x, base + y, z + w * u], 0xffdf99)
      }
      if (i) {
        const k = start + 4 * i
        for (let j = k; j < k + 3; j++) quad(j - 4, j - 3, j + 1, j)
      }
    }
  }
  function shell(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    c: number,
    count = w < 0.23 ? 6 : w < 0.34 ? 12 : 16,
  ) {
    const start = used / 3
    for (let i = 0; i <= count; i++) {
      const a = (i * 2) / count - 1,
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
      // The fine outer sprigs don't need the final shoulder sample.
      if (w < 0.057 && t === 0.85) continue
      for (const k of [-1, 0, 1]) {
        const side = ((k * b + 0.33 * Math.sin(t * Math.PI)) * w) / r
        vertex(
          [x + (d + (k === 0 ? 0.37 : 0)) * w, y + t * dh - side * dz, z + t * dz + side * dh],
          c,
          (0.27 + 0.87 * t) * (k === 0 ? 1.33 : 0.87),
        )
      }
    }
    for (let i = start; i < used / 3 - 3; i += 3)
      for (let j = i; j <= i + 1; j++) quad(j, j + 3, j + 4, j + 1)
  }
  // Turn the concentric ribs of the shell about its projecting axis.
  // The inner lobe leans towards the lip of the fan in the 751 profile.
  function rosette(x: number, y: number, z: number, r: number, c: number, fluted = false) {
    const n = fluted ? 14 : r > 0.093 ? 8 : r < 0.08 ? 5 : 6
    const start = used / 3
    for (const [t, radius] of fluted
      ? [
          [0, 0.85],
          [0.29, 1],
          [0.63, 0.71],
          [0.69, 0.49],
          [0.95, 0.38],
          [0.999, 0.164],
          [1.08, 0.001],
        ]
      : [
          [0, 1],
          [0.34, 0.95],
          [0.51, 0.58],
          [0.81, 0.46],
          [1, 0.026],
        ]) {
      for (let i = 0; i < n; i++) {
        const a = (2 * Math.PI * i) / n + t * 0.26
        const d = fluted && i % 2 ? 0.929 : 1
        const radiusAt = radius * r * d * (1 + 0.09 * Math.sin(a + 2 * t))
        vertex(
          [
            x + t * r,
            y + radiusAt * Math.cos(a) - 0.12 * t * r,
            z + radiusAt * Math.sin(a) + 0.38 * t * r,
          ],
          c,
          d * (0.275 + 0.925 * t),
        )
      }
    }
    for (let j = start; j < used / 3 - n; j += n)
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n
        quad(j + i, j + k, j + k + n, j + i + n)
      }
  }
  // Hollow half sections roll the locks in front of the dark capital.
  function tendril(x: number, y: number, z: number, side: number, path: Point[], c: number) {
    const start = used / 3
    for (let i = 0; i < path.length; i++) {
      const [dy, dz, w] = path[i]
      const [a, b] = path[Math.max(i - 1, 0)]
      const [u, v] = path[Math.min(i + 1, path.length - 1)]
      const r = ((c === brass ? 0.69 : 0.93) * w) / Math.hypot(u - a, v - b)
      for (const k of [-1, -0.38, 0.38, 1]) {
        const s = k * r
        const depth = (c === brass ? 0.36 : 0.65) - (c === brass ? 1.51 : 1) * k * k
        vertex(
          [x + w * depth, y + dy - (v - b) * s * side, z + dz * side + (u - a) * s],
          c,
          0.78 + depth * 0.33,
        )
      }
    }
    for (let j = start; j < used / 3 - 4; j += 4)
      for (let i = j; i < j + 3; i++) quad(i, i + 4, i + 5, i + 1)
  }
  // Profile from Rol 100132. The 2012 frontal detail separates the
  // eyebrows, eyelids, lips, parted locks and wreath under the shell.
  function mask(y: number, z: number) {
    const start = used / 3
    // Each row describes the centre through to the temple. Closer
    // sampling along the midline isolates the nose and lips.
    const rows = [
      [-1.269, 0.055, 0.117, 0.115, 0.112, 0.103, 0.082, 0.059, 0.026, 0, 0.44],
      [-1.256, 0.081, 0.18, 0.178, 0.175, 0.159, 0.136, 0.116, 0.065, 0.007, 0.74],
      [-1.239, 0.104, 0.207, 0.206, 0.197, 0.178, 0.148, 0.123, 0.077, 0.008, 0.82],
      [-1.209, 0.137, 0.214, 0.213, 0.206, 0.189, 0.169, 0.144, 0.087, 0.007, 0.95],
      [-1.173, 0.147, 0.206, 0.203, 0.191, 0.18, 0.167, 0.144, 0.101, 0.012, 0.73],
      [-1.154, 0.161, 0.221, 0.218, 0.211, 0.186, 0.172, 0.153, 0.103, 0.018, 1],
      [-1.138, 0.171, 0.195, 0.192, 0.192, 0.178, 0.172, 0.153, 0.112, 0.026, 0.62],
      [-1.126, 0.178, 0.216, 0.224, 0.211, 0.185, 0.172, 0.154, 0.116, 0.031, 1],
      [-1.109, 0.185, 0.201, 0.207, 0.194, 0.19, 0.182, 0.165, 0.121, 0.039, 0.81],
      [-1.094, 0.191, 0.224, 0.222, 0.208, 0.187, 0.184, 0.172, 0.13, 0.044, 0.73],
      [-1.069, 0.198, 0.277, 0.26, 0.222, 0.194, 0.19, 0.178, 0.142, 0.048, 0.94],
      [-1.043, 0.204, 0.276, 0.252, 0.209, 0.193, 0.194, 0.187, 0.163, 0.061, 1],
      [-1.007, 0.21, 0.248, 0.207, 0.192, 0.19, 0.184, 0.187, 0.17, 0.064, 0.79],
      [-0.977, 0.211, 0.228, 0.207, 0.187, 0.181, 0.178, 0.178, 0.161, 0.063, 0.69],
      [-0.958, 0.214, 0.221, 0.202, 0.18, 0.171, 0.181, 0.171, 0.154, 0.061, 0.76],
      [-0.936, 0.216, 0.219, 0.194, 0.178, 0.178, 0.175, 0.17, 0.151, 0.062, 0.96],
      [-0.917, 0.218, 0.213, 0.196, 0.169, 0.163, 0.167, 0.166, 0.151, 0.064, 0.68],
      [-0.899, 0.222, 0.211, 0.201, 0.187, 0.19, 0.207, 0.181, 0.164, 0.066, 0.54],
      [-0.874, 0.224, 0.214, 0.211, 0.208, 0.212, 0.216, 0.204, 0.164, 0.065, 0.97],
      [-0.842, 0.221, 0.202, 0.201, 0.199, 0.197, 0.19, 0.181, 0.156, 0.061, 1],
      [-0.785, 0.21, 0.191, 0.19, 0.19, 0.187, 0.179, 0.161, 0.133, 0.057, 0.87],
      [-0.686, 0.189, 0.151, 0.152, 0.145, 0.14, 0.137, 0.13, 0.113, 0.038, 0.68],
    ]
    const half = [0, 0.087, 0.174, 0.296, 0.452, 0.62, 0.835, 1]
    for (const row of rows)
      for (let i = -7; i <= 7; i++) {
        const j = Math.abs(i)
        const brow = row[0] > -0.98 && row[0] < -0.86
        const arch = brow ? 0.007 * Math.sin((j - 2) * 0.94) - 0.004 : 0
        const mouth = row[0] < -1.103 && row[0] > -1.171
        let shade = (j > 2 && j < 6 && brow) || (!brow && j < 4) ? row[10] : 0.94
        if (row[0] === -1.138 && j < 4) shade = 0.27
        if (row[0] === -0.936 && j === 4) shade = 0.025
        if (row[0] === -0.917 && j > 2 && j < 6) shade = 0.277
        if (row[0] === -1.094 && j === 2) shade = 0.33
        const smile = mouth ? 0.0019 * (j === 1 ? 1 : j === 3 ? 1.9 : 0) : 0
        vertex(
          [
            20.24 + row[j + 2] + 0.149 * (row[0] + 1.0),
            y + row[0] + arch + smile + 0.043 - 0.058 * (row[0] + 1),
            z + Math.sign(i) * row[1] * half[j],
          ],
          porcelain,
          shade,
        )
      }
    for (let i = start; i < used / 3 - 15; i += 15)
      for (let k = i; k < i + 14; k++) quad(k, k + 15, k + 16, k + 1)
    tendril(
      20.409,
      y,
      z,
      1,
      [
        [-0.744, -0.155, 0.044],
        [-0.706, -0.072, 0.071],
        [-0.681, 0, 0.093],
        [-0.706, 0.072, 0.071],
        [-0.744, 0.155, 0.044],
      ],
      porcelain,
    )
    for (const s of [-1, 1]) {
      tendril(
        20.392,
        y,
        z,
        s,
        [
          [-0.883, 0.212, 0.031],
          [-0.907, 0.262, 0.042],
          [-0.968, 0.262, 0.029],
          [-0.994, 0.236, 0.021],
          [-1.038, 0.218, 0.038],
          [-1.076, 0.232, 0.041],
          [-1.12, 0.306, 0.028],
          [-1.159, 0.335, 0.008],
        ],
        porcelain,
      )
      tendril(
        20.418,
        y + 0.028,
        z,
        s,
        [
          [-0.932, 0.051, 0.006],
          [-0.924, 0.076, 0.011],
          [-0.921, 0.099, 0.012],
          [-0.922, 0.128, 0.009],
          [-0.93, 0.149, 0.004],
        ],
        porcelain,
      )
      tendril(
        20.43,
        y,
        z,
        s,
        [
          [-0.736, 0.003, 0.011],
          [-0.765, 0.032, 0.048],
          [-0.804, 0.096, 0.054],
          [-0.815, 0.155, 0.04],
          [-0.807, 0.206, 0.014],
        ],
        porcelain,
      )
      tendril(
        20.426,
        y,
        z,
        s,
        [
          [-0.718, 0.028, 0.021],
          [-0.745, 0.098, 0.052],
          [-0.761, 0.166, 0.047],
          [-0.749, 0.221, 0.012],
        ],
        porcelain,
      )
      tendril(
        20.356,
        y,
        z,
        s,
        [
          [-0.785, 0.193, 0.06],
          [-0.861, 0.269, 0.084],
          [-0.936, 0.255, 0.058],
          [-0.99, 0.217, 0.053],
          [-1.051, 0.225, 0.057],
          [-1.08, 0.275, 0.049],
          [-1.069, 0.321, 0.016],
        ],
        porcelain,
      )
      tendril(
        20.344,
        y,
        z,
        s,
        [
          [-0.97, 0.284, 0.066],
          [-1.076, 0.293, 0.074],
          [-1.159, 0.257, 0.064],
          [-1.18, 0.194, 0.07],
          [-1.245, 0.175, 0.055],
          [-1.282, 0.228, 0.022],
        ],
        porcelain,
      )
      tendril(
        20.332,
        y,
        z,
        s,
        [
          [-1.165, 0.223, 0.05],
          [-1.229, 0.168, 0.074],
          [-1.288, 0.112, 0.059],
          [-1.313, 0.059, 0.028],
          [-1.319, 0.037, 0.013],
        ],
        porcelain,
      )
      tendril(
        20.357,
        y,
        z,
        s,
        [
          [-1.117, 0.233, 0.021],
          [-1.193, 0.181, 0.059],
          [-1.202, 0.133, 0.054],
          [-1.253, 0.063, 0.047],
          [-1.273, 0.059, 0.047],
          [-1.282, 0.092, 0.033],
          [-1.262, 0.137, 0.012],
        ],
        porcelain,
      )
      tendril(
        20.304,
        y,
        z,
        s,
        [
          [-0.808, 0.254, 0.04],
          [-0.855, 0.316, 0.046],
          [-0.923, 0.316, 0.054],
          [-0.948, 0.287, 0.045],
          [-1.008, 0.287, 0.044],
          [-1.04, 0.341, 0.032],
          [-1.043, 0.389, 0.007],
        ],
        porcelain,
      )
      rosette(20.337, y - 0.815, z + s * 0.277, 0.069, porcelain)
      for (let k = 0; k < 3; k++)
        leaf(
          20.431,
          y - 0.776 + 0.027 * k,
          z + s * (0.264 - 0.053 * k),
          0.151,
          s * -0.127,
          0.051,
          porcelain,
        )
    }
  }
  // The ribbon returns across itself twice under the white spray.
  function ribbon(y: number, z: number, s: number) {
    const start = used / 3
    for (const [dx, dy, dz] of [
      [0.206, -0.781, 0.312],
      [0.177, -0.849, 0.501],
      [0.173, -0.921, 0.579],
      [0.241, -0.956, 0.631],
      [0.27, -0.906, 0.601],
      [0.268, -0.883, 0.675],
      [0.218, -0.891, 0.721],
      [0.203, -0.914, 0.728],
      [0.273, -0.917, 0.747],
      [0.293, -0.869, 0.788],
      [0.247, -0.857, 0.846],
      [0.239, -0.884, 0.876],
    ]) {
      for (const u of [-1, 1, -1, 1])
        vertex([20.127 + dx + u * 0.012, y + dy - 0.039 * s * u - 0.035, z + dz * s], brass)
    }
    // The folded ribbon exposes both faces in oblique views.
    for (let k = start; k < used / 3 - 4; k += 4) {
      quad(k, k + 4, k + 5, k + 1)
      quad(k + 3, k + 7, k + 6, k + 2)
    }
  }
  // Half a fluted ring, following the gathered leaves under the brow.
  function clasp(y: number, z: number, s: number, k: number, face: boolean) {
    const start = used / 3
    const w = face ? 0.365 : 0.272 + 0.151 * k,
      h = face ? -0.795 : -0.791 - 0.167 * k
    for (let i = 0; i <= 6; i++) {
      const a = (i - 3) * 0.488
      const dx = 0.202 * Math.cos(a),
        r = 0.131 * Math.sin(a)
      for (const u of [-1, 0, 1]) {
        const t = u * 0.049
        vertex(
          [
            20.223 + dx + 0.009 * Math.abs(u),
            y + h + 0.684 * r * s - t * 0.731,
            z + s * (w + t * 0.684) + 0.731 * r,
          ],
          brass,
          i === 0 || i === 6 ? 0.61 : 1,
        )
      }
    }
    for (let j = start; j < used / 3 - 3; j += 3)
      for (let i = j; i <= j + 1; i++) quad(i, i + 3, i + 4, i + 1)
  }
  function drape(mid: number, half: number, path: (z: number) => number, side: number, compact = false) {
    const start = used / 3
    const shallow = !compact && Math.abs(mid) < 31
    const steps = compact || shallow ? 10 : 14,
      n = compact || shallow ? 6 : 8
    for (let i = 0; i <= steps; i++) {
      const t = (2 * i) / steps - 1
      const f = 1 - t * t
      const p = mid + t * half,
        y = path(p)
      const slope = (path(p + 0.05) - path(p - 0.05)) * 10
      const inv = 1 / Math.sqrt(1 + slope * slope)
      for (let j = 0; j < n; j++) {
        const theta = (2 * Math.PI * j) / n
        const ang = theta + t * 1.12 - 0.22 * Math.sin(t * 8.1)
        const fold = 0.11 * Math.cos(7.21 * t + 5 * theta) + 0.062 * Math.cos(5.4 * theta + 31.23 * t)
        const r = (0.113 + 0.139 * f) * (1 + fold)
        const dy = r * Math.sin(ang) * inv
        vertex(
          [20.097 + 0.88 * r * Math.cos(ang), y + dy, p - slope * dy],
          porcelain,
          0.389 + 1.02 * fold,
        )
      }
    }
    for (let k = start; k < used / 3 - n; k += n)
      for (let j = 0; j < n; j++) {
        const b = (j + 1) % n
        quad(k + j, k + b, k + b + n, k + j + n)
      }
    // Each long acanthus turns over at the lip. Roll the two edges out
    // from the vein, then lift one edge at the end of its path.
    type Loops = [along: number, height: number, width: number, depth: number][]
    function blade(s: number, rows: Loops, twist: number) {
      const base = used / 3
      const count = compact && rows[0][0] < 1.44 ? 3 : shallow || compact || rows[0][0] < 0.48 ? 5 : 7
      const points = rows.map(([u, h, w, d]) => {
        const z = mid + (s * u * half) / 1.73
        return [
          z,
          h + path(z) + 0.018 * Math.sin(11 * u + s * 2.6 + side),
          w,
          20 + d + 0.019 * Math.sin(13 * u + side * s),
        ]
      })
      // Limit the width of a rib at a tight bend. Adjacent sections
      // meet at the intersection of their normal lines. Both ends
      // must stop short of that point, including the scalloped edge.
      const tangents = points.map((_, i) => {
        const [a, b] = points[Math.max(i - 1, 0)],
          [p, q] = points[Math.min(i + 1, points.length - 1)]
        const length = Math.hypot(p - a, q - b)
        return [(p - a) / length, (q - b) / length]
      })
      for (let i = 1; i < points.length; i++) {
        const [u, v] = tangents[i - 1],
          [p, q] = tangents[i]
        const r = Math.abs(u * q - v * p)
        if (r < 0.001) continue
        const dx = points[i][0] - points[i - 1][0],
          dy = points[i][1] - points[i - 1][1]
        points[i - 1][2] = Math.min(points[i - 1][2], (0.81 * Math.abs(dx * p + dy * q)) / r)
        points[i][2] = Math.min(points[i][2], (0.81 * Math.abs(dx * u + dy * v)) / r)
      }
      for (let i = 0; i < points.length; i++) {
        const [z, y, w, x] = points[i]
        const [p, q] = tangents[i]
        const turn = twist * (i / (points.length - 1) - 0.49)
        for (let k = 0; k < count; k++) {
          const u = (k * 2) / (count - 1) - 1
          const edge = Math.abs(u)
          // A raised vein flanked by shallow channels. Let the blade
          // return upwards at either margin before it dies in the casting.
          const fold = count === 3 ? 0.29 - 0.71 * edge : (k % 2 ? -0.137 : 0.208) - 0.21 * edge ** 3
          const ridge = fold + 0.37 * turn * u + 0.06 * Math.cos(k + i * 2.51)
          const end = i === 0 || i === points.length - 1
          const lobe = 1 + edge ** 3 * (0.105 * Math.cos(i * 2.95 + twist * u * 2) - 0.03)
          const shade = (i === 0 ? 0.452 : 0.855) + 1.28 * ridge
          vertex(
            [x + w * ridge + (end ? -0.022 : 0.026), y - u * w * p * lobe, z + u * w * q * lobe],
            porcelain,
            Math.max(0.22, shade),
          )
        }
      }
      for (let j = base; j < used / 3 - count; j += count)
        for (let i = j; i < j + count - 1; i++) quad(i, i + count, i + count + 1, i + 1)
    }
    // Marine shells interleaved with the large leaves, distinguishable
    // in the modern frontal photograph. The body narrows in steps as
    // the spire projects and turns away from the opening.
    function conch(z: number, y: number, r: number, lean: number) {
      // The shallow bays have room for one pronounced rolling shoulder
      // and a smaller taper. Turn the two points out from the binding.
      if (shallow) {
        const first = used / 3
        const turn = (z < mid ? -1 : 1) * (lean < 0 ? 0.42 : 0.34)
        for (const [t, flare, shade] of [
          [0, 1, 0.29],
          [0.39, 0.97, 1.21],
          [0.49, 0.57, 0.47],
          [0.78, 0.48, 1.23],
          [1, 0.0005, 0.93],
        ]) {
          for (let j = 0; j < 8; j++) {
            const angle = (Math.PI * j) / 4 + t * 0.22
            const ridge = Math.sin(Math.PI * t) * Math.cos(angle - 2.74 * t)
            const lip = flare * r * (1 + 0.09 * Math.sin(angle + 2 * t))
            vertex(
              [
                20.322 + r * (t + 0.154 * ridge),
                y + lip * Math.cos(angle) + r * 0.264 * t,
                z + lip * Math.sin(angle) + r * turn * t,
              ],
              porcelain,
              shade + 0.14 * ridge,
            )
          }
        }
        for (let j = first; j < used / 3 - 8; j += 8)
          for (let i = 0; i < 8; i++) {
            const k = (i + 1) % 8
            quad(j + i, j + k, j + k + 8, j + i + 8)
          }
        return
      }
      // A tapering whorl. Evaluate the raised shoulder as a helix
      // rather than separate rings about the axis of the shell.
      const base = used / 3,
        n = 12
      for (let i = 0; i <= 12; i++) {
        const t = i / 12
        for (let j = 0; j < n; j++) {
          const a = (j * 2 * Math.PI) / n
          const phase = Math.PI * 5 * t - a
          const ridge = Math.cos(phase)
          const crest = i === 12 ? 0 : 0.18 + Math.sin(Math.PI * t) * 0.82
          const rib = 1 + 0.053 * Math.cos(3 * a + 1.82 * t) + 0.033 * Math.cos(a * 5 + 1.7 * t)
          const w = (1 - 0.967 * (0.44 * t + 0.56 * Math.pow(t, 1.54)) + 0.046 * crest * ridge) * r * rib
          const height = t * 1.239 + crest * 0.072 * ridge
          vertex(
            [
              20.294 + r * (height + 0.071 * Math.sin(a + 0.29) * (1 - t)),
              y + w * Math.cos(a) + r * 0.438 * (t - 0.365),
              z + w * Math.sin(a) + r * lean * (t - 0.31),
            ],
            porcelain,
            (0.829 + 0.391 * ridge) * (i ? 1 : 0.53),
          )
        }
      }
      for (let j = base; j < used / 3 - n; j += n)
        for (let i = 0; i < n; i++) {
          const k = (i + 1) % n
          quad(j + i, j + k, j + n + k, j + n + i)
        }
      const tip = used / 3 - n
      for (let j = 1; j < n - 1; j += 2) faces(tip, tip + j, tip + j + 1, tip, tip + j + 1, tip + j + 2)
    }
    function scallop(z: number, h: number) {
      const base = used / 3,
        n = 12
      for (let i = 0; i <= n; i++) {
        const u = (i * 2) / n - 1
        const fluted = i % 2 === 1
        const side = fluted ? 0.025 : 0
        for (const [t, w, lift] of [
          [0, 0.021, -0.086],
          [0.28, 0.084, 0.021],
          [0.74, 0.139, 0.038],
          [0.978, 0.171, 0.007],
          [1, 0.168, -0.052],
        ]) {
          const x = 20.421 + lift - side
          vertex(
            [x, h - t * (0.238 - 0.063 * u * u - (fluted ? 0.012 : 0)), z - u * w - 0.051 * t],
            porcelain,
            fluted ? 0.65 : 0.968,
          )
        }
      }
      for (let j = base; j < used / 3 - 5; j += 5)
        for (let i = j; i < j + 4; i++) quad(i, i + 1, i + 6, i + 5)
    }
    // Curved lower shell sweeps across the foot of the scallop.
    function lip() {
      const base = used / 3
      const rows = [
        [0.315, -0.094, 0.028, 0.334],
        [0.286, -0.099, 0.052, 0.412],
        [0.257, -0.092, 0.056, 0.421],
        [0.205, -0.083, 0.069, 0.411],
        [0.153, -0.064, 0.073, 0.42],
        [0.091, -0.037, 0.088, 0.429],
        [-0.015, 0.017, 0.093, 0.435],
        [-0.115, 0.09, 0.133, 0.433],
        [-0.163, 0.101, 0.137, 0.416],
        [-0.19, 0.112, 0.153, 0.426],
        [-0.208, 0.116, 0.151, 0.409],
        [-0.236, 0.121, 0.159, 0.431],
        [-0.259, 0.12, 0.147, 0.398],
        [-0.295, 0.116, 0.101, 0.317],
      ]
      for (const [z, h, w, x] of rows)
        for (let j = 0; j <= 6; j++) {
          const t = (j - 3) / 3
          const ridge = j % 2 ? 0.026 : 0
          vertex(
            [
              20 + x + 0.34 * w - w * t * t * 0.501 - ridge,
              path(mid) + h + w * t + 0.007,
              mid + z + w * t * 0.41,
            ],
            porcelain,
            j % 2 ? 0.58 : 0.98,
          )
        }
      for (let j = base; j < used / 3 - 7; j += 7)
        for (let i = j; i < j + 6; i++) quad(i, i + 7, i + 8, i + 1)
    }
    for (const s of [-1, 1]) {
      blade(
        s,
        [
          [1.515, 0.226, 0.043, 0.259],
          [1.298, 0.191, 0.119, 0.321],
          [1.12, 0.214, 0.125, 0.328],
          [0.937, 0.142, 0.147, 0.309],
          [0.746, 0.126, 0.099, 0.31],
          [0.53, 0.094, 0.043, 0.304],
        ],
        1.12 * s,
      )
      blade(
        s,
        [
          [1.452, 0.159, 0.043, 0.268],
          [1.313, 0.177, 0.127, 0.311],
          [1.215, 0.046, 0.128, 0.27],
          [1.103, -0.061, 0.12, 0.284],
          [1.012, -0.179, 0.048, 0.345],
          [0.988, -0.221, 0.026, 0.357],
        ],
        -0.75 * s,
      )
      blade(
        s,
        [
          [1.399, 0.267, 0.058, 0.302],
          [1.302, 0.195, 0.064, 0.344],
          [1.224, 0.105, 0.081, 0.379],
          [1.102, 0.06, 0.067, 0.349],
          [0.984, 0.014, 0.051, 0.313],
          [0.961, -0.052, 0.031, 0.312],
        ],
        0.56 * s,
      )
      blade(
        s,
        [
          [1.077, 0.103, 0.028, 0.244],
          [0.946, 0.081, 0.176, 0.329],
          [0.824, -0.035, 0.173, 0.321],
          [0.68, -0.131, 0.106, 0.38],
          [0.617, -0.111, 0.024, 0.348],
        ],
        -1.42 * s,
      )
      blade(
        s,
        [
          [0.918, -0.092, 0.034, 0.229],
          [0.805, -0.168, 0.1, 0.282],
          [0.646, -0.204, 0.095, 0.32],
          [0.55, -0.222, 0.057, 0.35],
          [0.492, -0.184, 0.026, 0.341],
        ],
        1.03 * s,
      )
      blade(
        s,
        [
          [0.715, 0.062, 0.029, 0.286],
          [0.638, 0.148, 0.16, 0.307],
          [0.47, 0.156, 0.137, 0.343],
          [0.337, 0.123, 0.103, 0.391],
          [0.287, 0.166, 0.018, 0.374],
        ],
        1.8 * s,
      )
      blade(
        s,
        [
          [0.846, 0.061, 0.032, 0.372],
          [0.709, 0.014, 0.103, 0.386],
          [0.684, -0.092, 0.081, 0.371],
          [0.593, -0.147, 0.071, 0.319],
          [0.497, -0.104, 0.031, 0.297],
        ],
        -1.37 * s,
      )
      blade(
        s,
        [
          [0.647, -0.12, 0.035, 0.279],
          [0.472, -0.162, 0.122, 0.346],
          [0.339, -0.184, 0.129, 0.324],
          [0.244, -0.193, 0.095, 0.318],
          [0.142, -0.212, 0.046, 0.265],
        ],
        1.52 * s,
      )
      // Smaller coils and the spiral shells which sit above the folds.
      const p = mid + s * (compact ? 0.5 : side < 0 ? (s > 0 ? 0.612 : 0.757) : s > 0 ? 0.465 : 0.492)
      if (compact) {
        rosette(20.312, path(p) - 0.098 + 0.026 * s, p, 0.139, porcelain)
        continue
      }
      conch(p, path(p) + (s === side ? -0.07 : -0.048), s === side ? 0.16 : 0.192, -s * side * 0.62)
      if (s === side) {
        const bud = mid + s * 1.004
        rosette(20.354, path(bud) + 0.078, bud, 0.085, porcelain)
      } else
        for (const j of [-1, 1]) {
          const floret = mid + s * 1.011
          leaf(20.33, path(floret) + 0.08, floret, j * 0.119, -0.12 * s, 0.056, porcelain)
        }
      // The underside breaks into short overhanging tips either side
      // of the lip. The lower pair roll inwards towards the centre.
      const inner = s === side
      leaf(
        20.351,
        path(mid + s * 0.727) - 0.126,
        mid + s * 0.727,
        inner ? -0.222 : -0.174,
        -s * 0.127,
        0.072,
        porcelain,
      )
      leaf(20.363, path(mid + s * 0.409) + 0.172, mid + s * 0.409, 0.09, s * 0.146, 0.069, porcelain)
      leaf(20.374, path(mid + s * 0.881) + 0.143, mid + s * 0.881, 0.061, s * 0.164, 0.055, porcelain)
      leaf(20.368, path(mid + s * 0.955) + 0.12, mid + s * 0.955, 0.131, s * 0.142, 0.056, porcelain)
      leaf(
        20.323,
        path(mid + s * 0.465) - 0.117,
        mid + s * 0.465,
        inner ? -0.172 : -0.222,
        -s * 0.142,
        0.075,
        porcelain,
      )
    }
    // The two garlands either side of the mask carry different casts.
    // The band is next to a curved, striated lip in the frontal detail.
    if (compact || side > 0) {
      blade(
        1,
        [
          [0.431, 0.081, 0.052, 0.305],
          [0.319, 0.122, 0.111, 0.347],
          [0.14, 0.139, 0.122, 0.38],
          [-0.037, 0.125, 0.151, 0.389],
          [-0.215, 0.06, 0.115, 0.382],
          [-0.339, 0.021, 0.058, 0.309],
        ],
        1.39,
      )
      for (let k = -1; k <= 1; k++) {
        const u = mid + 0.074 * k
        tendril(
          20.424,
          path(u),
          u,
          1,
          [
            [0.217, 0.056, 0.029],
            [0.167, 0.03, 0.043],
            [0.084, -0.011, 0.041],
            [-0.008, -0.04, 0.042],
            [-0.091, -0.055, 0.021],
          ],
          porcelain,
        )
      }
      blade(
        -1,
        [
          [0.453, 0.063, 0.052, 0.303],
          [0.25, -0.041, 0.11, 0.405],
          [0.001, compact ? -0.17 : -0.214, 0.136, 0.408],
          [-0.167, compact ? -0.141 : -0.177, 0.115, 0.392],
          [-0.234, -0.098, 0.074, 0.389],
          [-0.298, 0.039, 0.024, 0.337],
        ],
        -1.28,
      )
      if (compact) {
        tendril(
          20.423,
          path(mid),
          mid,
          1,
          [
            [-0.061, -0.237, 0.027],
            [-0.124, -0.151, 0.029],
            [-0.141, 0.016, 0.042],
            [-0.103, 0.118, 0.044],
            [-0.034, 0.158, 0.019],
          ],
          porcelain,
        )
      } else {
        for (const k of [-1, 1])
          tendril(
            20.447,
            path(mid) + k * 0.038,
            mid,
            1,
            [
              [-0.104, -0.233, 0.019],
              [-0.151, -0.136, 0.021],
              [-0.155, 0.024, 0.026],
              [-0.102, 0.148, 0.033],
              [-0.036, 0.2, 0.015],
            ],
            porcelain,
          )
        shell(20.32, path(mid - 0.334) + 0.066, mid - 0.334, 0.263, 0.23, porcelain)
      }
    } else {
      if (compact) shell(20.373, path(mid) + 0.019, mid + 0.174, 0.324, 0.232, porcelain)
      else {
        scallop(mid + 0.266, path(mid) + 0.27)
        lip()
      }
      blade(
        1,
        [
          [0.482, 0.031, 0.073, 0.306],
          [0.354, 0.128, 0.159, 0.338],
          [0.206, 0.134, 0.114, 0.337],
          [0.032, 0.123, 0.132, 0.316],
          [-0.088, 0.149, 0.107, 0.367],
          [-0.181, 0.268, 0.018, 0.313],
        ],
        0.75,
      )
      blade(
        1,
        [
          [0.284, -0.124, 0.048, 0.348],
          [0.119, -0.115, 0.069, 0.394],
          [-0.058, 0.011, 0.106, 0.426],
          [-0.183, 0.051, 0.161, 0.398],
          [-0.277, 0.037, 0.154, 0.376],
          [-0.361, 0.104, 0.076, 0.319],
        ],
        -1.71,
      )
      if (!compact) {
        blade(
          -1,
          [
            [0.413, -0.094, 0.031, 0.333],
            [0.253, -0.19, 0.088, 0.347],
            [0.052, -0.23, 0.115, 0.373],
            [-0.149, -0.221, 0.127, 0.39],
            [-0.307, -0.16, 0.106, 0.399],
            [-0.454, -0.066, 0.034, 0.345],
          ],
          1.41,
        )
        for (const i of [-1, 0, 1])
          leaf(
            20.398,
            path(mid) - 0.067,
            mid - 0.111,
            -0.223 + 0.052 * i,
            -0.158 * i - 0.069,
            0.06,
            porcelain,
          )
      }
    }
  }
  // W29 x4274–4508 separates the straight garland from the one turning
  // round the post. Léon sees the first broadside, Rol x1960–2060 the
  // second. Keep each drop in its own vertical plane.
  function terminal(sign: number, detail: boolean) {
    const start = 14.5 * ironPitch
    const a = terminalStation,
      b = 55.54
    const x0 = 20.115,
      x1 = 21.68
    function hang(from: number, to: number, width: number) {
      const length = Math.hypot(width, to - from)
      const half = length / 2
      const path = (z: number) => -0.756 - (width ? 0.645 : 0.69) * (1 - (z / half) ** 2)
      const first = used
      if (detail) {
        drape(0, half, path, sign, true)
        if (width) clasp(-0.026, sign * half, -sign, 0, true)
      } else sweep(rect(x0 + 0.1, -0.275, 0.478, 0.485), -half, half, 8, path, iron, true, true)
      const u = (to - from) / length,
        v = (sign * width) / length
      for (let i = first; i < used; i += 3) {
        const dx = pos[i] - x0,
          dz = pos[i + 2] + sign * half
        // The leaves clear the outer cheek of the capital before turning.
        // Rotate the width of the drape along that curved centre line.
        const t = (sign * dz) / length
        const bend = width ? 0.28 : 0
        const tangent = u + (4 * bend * (1 - 2 * t)) / length
        const normal = dx / Math.hypot(tangent, v)
        pos[i] = x0 + tangent * normal + v * dz
        pos[i + 2] = sign * (from + 4 * bend * t * (1 - t)) + u * dz - v * normal
      }
    }
    hang(start, a, 0)
    hang(a, b, x1 - x0)
    // Two scalloped heads share the section at the corner.
    const rows: Point[][] = []
    function row(x: number, z: number, bottom: number) {
      const section: Pair[] = detail
        ? [
            [-0.37, bottom],
            [-0.086, bottom],
            [0, bottom + 0.054],
            [0, bottom + 0.093],
            [-0.029, bottom + 0.112],
            [-0.029, -0.394],
            [0.015, -0.38],
            [0.015, -0.333],
            [-0.021, -0.322],
            [-0.021, -0.258],
            [-0.37, -0.258],
          ]
        : [
            [-0.36, bottom],
            [0, bottom],
            [0, -0.31],
            [-0.36, -0.31],
          ]
      rows.push(section.map(([offset, y]): Point => [x + offset, y, sign * z]))
    }
    for (let k = 0; k <= 12; k++) {
      const t = (k % 6) / 6
      const x = x0 + 0.07 + (x1 - x0 + 0.04) * Math.max(0, (k - 6) / 6)
      const z = k < 6 ? start + t * (a - start) : a + ((k - 6) / 6) * (b - a)
      row(x, z, -0.912 + 0.72 * t * (1 - t))
    }
    row(x1 + 0.13, b + 0.14, -0.902)
    row(x1 + 0.13, 55.95, -0.896)
    if (sign < 0) rows.reverse()
    strip(rows, iron, true, true)
    if (!detail) return
    // The gathered end curls over against the top rail of the return.
    const curl: Point[] = [
      [-0.356, 0.236, 0.042],
      [-0.403, 0.112, 0.047],
      [-0.51, 0.028, 0.056],
      [-0.64, -0.034, 0.068],
      [-0.723, -0.117, 0.093],
      [-0.747, -0.208, 0.099],
      [-0.723, -0.295, 0.105],
      [-0.655, -0.339, 0.094],
      [-0.585, -0.309, 0.072],
      [-0.568, -0.256, 0.056],
      [-0.617, -0.223, 0.036],
    ]
    strip(
      curl.map(([y, t, r], i) => {
        const [h0, z0] = curl[Math.max(i - 1, 0)],
          [h1, z1] = curl[Math.min(i + 1, curl.length - 1)]
        const x = x1 + 0.108 + 0.76 * Math.min(0, t)
        return Array.from({ length: 7 }, (_, j): Point => {
          const angle = (j * 2 * Math.PI) / 7
          const f = (r * 0.72 * Math.sin(angle)) / Math.hypot(h1 - h0, z1 - z0)
          return [
            x + r * 0.86 * Math.cos(angle),
            y + sign * f * (z1 - z0),
            sign * (b + t) - f * (h1 - h0),
          ]
        })
      }),
      brass,
      true,
      true,
    )
  }

  // Rol x3200–4230. The castings continue towards the centre,
  // successively losing their feet, faces and full projecting scrolls.
  // The back of each seat enters the inclined top flange. Only its toe
  // projects in front of that edge, entirely above the upper arris.
  function shortSupport(j: number, y: number, z: number) {
    const large = j === 7.5
    const short = j < 4
    const half = large ? 0.31 : short ? 0.183 : 0.222
    const toe = large ? 20.265 : j === 4.5 ? 20.148 : 20.218
    const ceiling = y - (j === 4.5 ? 0.543 : knee(y, z) - 0.023)
    strip(
      [
        [0, 19.968, 0.82],
        [short ? 0.261 : 0.124, toe - 0.073, 0.96],
        [0.622, toe, 1],
        [1, toe - 0.045, 0.8],
      ].map(([t, x, scale]) => {
        const p = (u: number, s: number): Point => {
          const b = z + s * half * scale
          return [u, t ? ribTop(b) + t * (ceiling - ribTop(b)) : ribTop(b) - 0.028, b]
        }
        return [p(19.816, 1), p(x, 1), p(x, -1), p(19.816, -1)]
      }),
      short ? brass : iron,
      true,
      true,
    )
    if (large) {
      mask(y, z)
      shell(20.257, y - 0.728, z, 0.507, 0.277, brass)
      for (const s of [-1, 1]) {
        rosette(20.341, y - 0.62, z + s * 0.236, 0.084, brass)
        clasp(y - 0.099, z, s, 0, true)
        ribbon(y, z, s)
      }
      return
    }
    if (j === 6.5) {
      shell(20.202, y - 0.749, z, 0.524, 0.27, brass)
      rosette(20.199, y - 0.809, z, 0.154, brass, true)
    } else if (j === 4.5) {
      rosette(20.133, y - 0.702, z, 0.072, brass)
    } else {
      // Seen almost end-on in the 2011 study, these are rolled
      // brackets under the fan with a short projection past the lip.
      const r = short ? 0.104 : 0.12
      const h = ceiling - (short ? 0.154 : 0.186)
      const w = short ? 0.19 : 0.229
      // A recessed lip at each end of the roll catches the light from
      // below. Keep the same folded crest as on the larger seats.
      const first = used / 3
      const sections = 10
      vertex([20.29, h, z - w * 0.89], brass)
      for (const [u, v] of [
        [-1.08, 0.59],
        [-0.91, 1],
        [0.91, 1],
        [1.08, 0.59],
      ]) {
        for (let i = 0; i < sections; i++) {
          const a = (i * 2 * Math.PI) / sections
          const returnLip = v === 0.59 ? 1 + 0.12 * Math.sin(a * 2) : 1
          vertex([20.294 + r * v * Math.cos(a), h + r * v * Math.sin(a), z + w * u * returnLip], brass)
        }
      }
      const last = used / 3
      vertex([20.29, h, z + w * 0.89], brass)
      for (let k = 0; k < sections; k++) {
        const a = first + 1 + k,
          b = first + 1 + ((k + 1) % sections)
        const end = 3 * sections
        for (let l = 0; l < end; l += sections) quad(a + l, b + l, b + l + sections, a + l + sections)
        faces(first, b, a, last, a + end, b + end)
      }
      shell(20.292, h + 0.004, z, w * 2.25, r * 1.91, brass, 12)
    }
    // Two folded lobes on the same branch. Bury the entire border
    // inside the flange. The taper follows the sloping top chord.
    const reach = short ? 0.62 : j === 4.5 ? 0.85 : 1.05
    const height = j === 4.5 ? 0.248 : short ? 0.194 : 0.334
    for (const s of [-1, 1]) {
      const start = used / 3
      for (const [u, lower, upper] of [
        [0, 0, 0],
        [0.09, 0.21, 0.62],
        [0.23, 0.41, 0.83],
        [0.39, 0.31, 1],
        [0.49, 0.22, 0.61],
        [0.63, 0.4, 0.73],
        [0.82, 0.27, 0.48],
        [1, 0, 0],
      ]) {
        // Curl back over the valley and turn the higher tips outwards.
        const radial = Math.sqrt(upper)
        for (const [x, h, along] of [
          [0.02, 0, 0],
          [0.42, lower * 0.85, 0.07],
          [0.31, lower * 1.14, 0.085],
          [0.34, upper, 0.13],
          [-0.018, 0, 0],
        ]) {
          const b = z + s * reach * (0.032 + u * 0.968 + 0.27 * h)
          vertex(
            [19.94 + x * (0.046 + radial), ribTop(b) - 0.017 + height * h + along * 0.073, b],
            porcelain,
          )
        }
        const offset = used / 3 - 10
        if (offset >= start)
          for (let a = offset; a < offset + 4; a++) {
            if (s > 0) quad(a, a + 1, a + 6, a + 5)
            else quad(a, a + 5, a + 6, a + 1)
          }
      }
    }
  }

  function volute(y: number, z: number, side: number) {
    const rows: Point[][] = []
    for (let i = 0; i <= 13; i++) {
      const t = i / 13,
        angle = side * (t * 9.44 - 1.42)
      const r = 0.022 + 0.124 * t
      const point = (x: number, dr: number): Point => [
        x,
        y + (r + dr) * Math.sin(angle),
        z + (r + dr) * Math.cos(angle),
      ]
      const row = [
        point(20.04, -0.019),
        point(20.224, -0.021),
        point(20.248, 0),
        point(20.224, 0.022),
        point(20.04, 0.019),
      ]
      rows.push(side === -1 ? row : row.reverse())
    }
    strip(rows, lip, false)
  }
  return {
    scrolls,
    ribEnd,
    sweep,
    strip,
    block,
    panel,
    lathe,
    shoe,
    shell,
    leaf,
    mask,
    rosette,
    tendril,
    ribbon,
    clasp,
    drape,
    terminal,
    shortSupport,
    volute,
    geometry,
  }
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

// The stepped iron fascia runs beneath the stone sill to the terminal
// posts in A73764X. Keep it in the railing batch so the shorter span and
// the occlusion test for the open web remain independent.
function fascia(strip: Casting['strip'], detail: boolean, a: number, b: number, steps: number) {
  const section: Pair[] = detail
    ? [
        [19.56, -0.77],
        [20.142, -0.77],
        [20.157, -0.742],
        [20.156, -0.722],
        [20.122, -0.701],
        [20.122, -0.653],
        [20.147, -0.643],
        [20.147, -0.624],
        [20.118, -0.613],
        [20.118, -0.469],
        [20.15, -0.467],
        [20.15, -0.439],
        [20.115, -0.429],
        [20.115, -0.384],
        [20.149, -0.374],
        [20.154, -0.353],
        [20.117, -0.337],
        [20.156, -0.312],
        [20.18, -0.276],
        [20.18, -0.236],
        [20.2, -0.226],
        [20.193, -0.192],
        [20.16, -0.192],
        [20.16, -0.11],
        [19.56, -0.11],
      ]
    : rect(19.86, -0.81, 0.62, 0.73)
  // The bottom course meets the upper flange. Carrying the haunch
  // depth across the crown sliced through the raised scroll centres.
  strip(
    Array.from({ length: steps + 1 }, (_, i) => {
      const z = a + ((b - a) * i) / steps
      const h = road(z)
      const cap = detail ? 0.11 : 0.08
      const scale = Math.min(1, (h - ribTop(z) - cap - 0.006) / (-section[0][1] - cap))
      return section.map(([x, dy]): Point => [x, h - cap + (dy + cap) * scale, z])
    }),
    shadow,
  )
}

// Height, radius and shade up a baluster. One walks within a metre of them,
// so the swelling is turned on a curve and only the fillets keep an edge.
const pear: [number, number, number?][] = [
  [0.356, 0.111, 0.7],
  [0.397, 0.11],
  [0.43, 0.068, 0.42],
  [0.447, 0.064, 0.4],
  [0.468, 0.084, 0.5],
  [0.504, 0.117, 0.62],
  [0.54, 0.13, 0.86],
  [0.585, 0.128],
  [0.64, 0.112],
  [0.7, 0.088],
  [0.85, 0.053, 0.86],
  [0.935, 0.048, 0.7],
  [0.95, 0.064, 0.52],
  [0.992, 0.083, 0.78],
  [1.012, 0.074, 0.62],
  [1.062, 0.1, 0.5],
  [1.1, 0.114, 0.29],
]

// Rol 100132 (751), crop x=5070–6720 y=2625–4425: nine pear-shaped
// balusters each side of a square die, alternating with lamp pedestals.
function railing({ sweep, block, panel, lathe, shell }: Casting, detail: boolean) {
  // A73764X shows the railing meeting the stone pedestal. A cloth
  // obscures this return in 751. Continue the observed spacing up to it.
  // Two short terminal bays close onto the stone return. The last
  // iron supports over the river are at ±14.5 pitches, within the span.
  const post = (i: number) =>
    i === 0 ? -railLimit + 0.255 : i === 31 ? railLimit - 0.255 : (i - 15.5) * ironPitch
  function rail(section: Pair[], c: number) {
    sweep(
      section.map(([x, y]) => [x + edge, y]),
      -railLimit,
      railLimit,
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
          [0.423, -0.15],
          [0.436, -0.133],
          [0.436, -0.073],
          [0.463, -0.064],
          [0.462, -0.034],
          [0.431, -0.012],
          [0.478, 0.012],
          [0.513, 0.068],
          [0.524, 0.147],
          [0.508, 0.2],
          [0.467, 0.23],
          [0.277, 0.23],
          [0.277, 0.29],
          [0.306, 0.337],
          [0.306, 0.365],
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
    const z = post(i),
      h = road(z),
      big = principal(i),
      d = half(i) * 2,
      w = big ? 0.82 : 0.59
    block(edge, h + 0.06, z, w, big ? 1.3 : 1.2, d, iron)
    if (detail) {
      // The roll below the balusters carries around the projecting foot
      // of the die. The bottom fillet returns both sides of each tab.
      const dz = d / 2 + 0.127
      sweep(
        [
          [20.074, -0.159],
          [20.382, -0.159],
          [20.39, -0.06],
          [20.424, -0.016],
          [20.482, 0.034],
          [20.5, 0.121],
          [20.485, 0.194],
          [20.442, 0.227],
          [20.106, 0.295],
        ],
        Math.max(-railLimit, z - dz),
        Math.min(railLimit, z + dz),
        1,
        road,
        iron,
        true,
        true,
      )
      if (big) block(edge, h + 1.33, z, 1.03, 0.09, 1.07, lip)
      for (const side of [-1, 1]) panel(edge + (side * w) / 2, h, z, side, d)
      shell(
        edge + w / 2 + 0.028,
        h + (big ? 0.91 : 0.52),
        z,
        big ? 0.323 : 0.266,
        big ? 0.28 : 0.34,
        big ? bronze : iron,
      )
    }
    if (i < 31) balusters(z + half(i), post(i + 1) - half(i + 1), 9)
  }

  function balusters(start: number, end: number, count: number) {
    const step = (end - start) / count
    for (let j = 0; j < count; j++) {
      const p = start + (j + 0.5) * step
      if (detail) lathe(edge, road(p), p, pear, iron, 14)
      else sweep(rect(edge, road(p) + 0.35, 0.137, 0.75), p - 0.073, p + 0.073, 1, () => 0, iron)
    }
  }
}

function ribs({ strip, sweep, block, scrolls, ribEnd }: Casting, detail: boolean) {
  const postHeight = (z: number) => road(z) - 0.75 - (ribTop(z) - 0.2)

  function span(profile: Pair[], c: number, count = detail ? 62 : 31, seat = 0, closed = true) {
    // Keep the thickness of the lower and upper flanges constant.
    strip(
      Array.from({ length: count + 1 + (seat ? 2 : 0) }, (_, i) => {
        // Rol 751 shows the outer flanges continuing past the last post
        // into the masonry. The bearing itself is concealed.
        const t = i - (seat ? 1 : 0)
        const end = t < 0 || t > count
        const z = end ? Math.sign(t) * (halfSpan + seat) : halfSpan * ((2 * t) / count - 1)
        return profile.map(([x, h]): Point => [
          end ? Math.min(x, 19.99) : x,
          h > 0.5 ? ribTop(z) + (h - 1.14) : archSoffit(z) + h,
          z,
        ])
      }),
      c,
      closed,
    )
  }
  // Rounded lips stand proud of the rib's recessed front plate.
  span(
    detail
      ? [
          [19.34, 0],
          [19.997, 0],
          [20.024, 0.07],
          [20.024, 0.139],
          [19.87, 0.18],
          [19.87, 1],
          [20.024, 1.05],
          [20.024, 1.14],
          [19.34, 1.14],
        ]
      : rect(19.682, 0, 0.684, 1.14),
    lip,
    detail ? 62 : 31,
    0.34,
  )
  for (let i = 0; i < 7; i++) {
    const w = i === 0 ? 0.31 : 0.62
    const x = i === 0 ? w / 2 : (edge * i) / 7
    // The lower face is buried by the continuous flange below. Its
    // coarser 31-chord underside differs from 62 chords by at most 7 mm
    // within a 12 mm overlap. The reflected proxy carries no flange.
    const core = rect(x, 0, w, 1.09)
    if (detail) {
      core.push(core.shift()!)
      if (!i) core.pop() // both halves meet at X = 0
    }
    span(core, 0x222c2e, 31, 0, !detail)
    if (detail) {
      // Short vertical webs and continuous lips are visible in the shadow
      // of the arch in 751, x=1995–3965 y=2900–3575. Pitch is estimated.
      const flange = i ? 0.76 : 0.38
      span(rect(i ? x : flange / 2, -0.012, flange, 0.103), 0x354043, 62, 0, i !== 0)
      for (let j = -29; j <= 29; j++) {
        const z = (j * ironPitch) / 2
        // Stiffener feet penetrate the lower flange by at least 21 mm.
        // Odd half stations have a transverse member. Its closed form
        // buries the stiffener head. The axial strip starts inside the core.
        const section = rect(
          i ? x : flange / 2,
          archSoffit(z) + 0.056,
          flange - 0.013,
          ribDepth(z) - 0.16,
        )
        section.push(section.shift()!)
        const buried = i ? [] : [2]
        if (j % 2 && postHeight(z) <= 1.5) buried.push(1)
        sweep(section, z - 0.049, z + 0.049, 1, () => 0, 0x374343, false, true, buried)
      }
    }
  }
  // Rol 751, opposite springing at x1995–2440. The steel bearings
  // terminate on a continuous low ledge. The first three tilted plates
  // are visible. Continue their spacing at the hidden ribs by symmetry.
  const foot = archSoffit(halfSpan) - 0.69
  const bank = halfSpan + 0.328
  for (const sign of [-1, 1]) {
    const face = halfSpan - 1.08
    // Keep even the reflected outline below the last inclined flange.
    block(10.25, foot - 0.67, (sign * (face + bank)) / 2, 20.5, 0.67, bank - face, 0x4b4941)

    // Behind the six-point boss the narrow plate curves down into
    // the seat of the outermost shaft. Rol x2040–2110, W29 x4390–4518.
    const end = [
      [53.71, -5.596, -6.778],
      [53.93, -5.703, -6.823],
      [54.36, -5.762, -6.911],
      [54.7, -5.786, -7.083],
      [54.96, -5.746, -7.308],
    ]
    if (sign < 0) end.reverse()
    strip(
      end.map(([b, top, bottom]) => {
        const h = -6.187 - 0.213 * (b - 53.77)
        const points: Pair[] = detail
          ? [
              [19.805, bottom],
              [20.051, bottom],
              [20.051, bottom + 0.064],
              [20.019, bottom + 0.072],
              [20.019, h - 0.029],
              [20.067, h - 0.017],
              [20.067, h + 0.035],
              [20.019, h + 0.045],
              [20.019, top - 0.067],
              [20.067, top - 0.058],
              [20.067, top],
              [19.805, top],
            ]
          : rect(19.93, bottom, 0.25, top - bottom)
        return points.map(([x, y]): Point => [x, y, sign * b])
      }),
      iron,
      true,
      true,
    )
    if (!detail) continue
    ribEnd(sign)
    sweep(
      [
        [0, foot - 0.28],
        [20.53, foot - 0.28],
        [20.617, foot - 0.18],
        [20.617, foot - 0.098],
        [20.52, foot + 0.008],
        [0, foot + 0.008],
      ],
      Math.min(sign * (face - 0.08), sign * bank),
      Math.max(sign * (face - 0.08), sign * bank),
      1,
      () => 0,
      shadow,
      true,
      true,
    )
    for (let i = 0; i <= 7; i++) {
      const outside = i === 7
      const half = i === 0 ? 0.28 : outside ? 0.748 : 0.598
      const x = i === 0 ? half : outside ? 19.086 : (i * edge) / 7
      const y = ribTop(halfSpan) + 0.058
      const c = outside ? 0xb5b0a3 : 0x706f69
      block(x, foot, sign * (halfSpan - 0.294), half * 2, 0.172, 1.17, c)
      // Short plate leaning towards the abutment, then the dark
      // opening between exposed boss and inclined bearing surface.
      const back = halfSpan - 0.037
      const section: Pair[] = [
        [foot + 0.096, back - 0.564],
        [y, back - 0.311],
        [y, bank],
        [foot + 0.096, bank],
      ]
      if (sign < 0) section.reverse()
      strip(
        [x - half, x + half].map((u) => section.map(([v, z]): Point => [u, v, sign * z])),
        c,
        true,
        true,
      )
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
  for (let i = 1; i <= 30; i++) {
    const z = (i - 15.5) * ironPitch,
      y = ribTop(z) - 0.2,
      top = road(z) - 0.75
    // On the open frames the lower chord clears the top of the arch.
    // Coyau's underside view shows the projecting bottom edge of the
    // channel. Rol 751 resolves this above the last two outer feet.
    const open = postHeight(z) > 1.5
    const seat = ribTop(z) + 0.21
    if (detail && open) {
      strip(
        [0, edge].map((x) => [
          [x, seat + 0.037, z - 0.113],
          [x, seat + 0.248, z - 0.113],
          [x, seat + 0.248, z + 0.113],
          [x, seat + 0.037, z + 0.113],
        ]),
        0x444c4b,
        false,
      )
      strip(
        [0, edge].map((x) => [
          [x, seat + 0.037, z + 0.113],
          [x, seat + 0.037, z + 0.162],
          [x, seat, z + 0.162],
          [x, seat, z - 0.162],
          [x, seat + 0.037, z - 0.162],
          [x, seat + 0.037, z - 0.113],
        ]),
        0x929590,
        false,
      )
    } else block(edge / 2, open ? seat : y, z, edge, 0.26, 0.26, 0x293437)
    // Four short rows lie entirely inside the 260 mm cross member.
    // The other posts start inside a solid arch rib below its upper face.
    if (detail && top - y > 0.26)
      for (let j = 0; j < 7; j++) {
        const profile = rect(j ? (edge * j) / 7 : 0.113, y, j ? 0.45 : 0.226, top - y)
        sweep(profile, z - 0.115, z + 0.115, 1, () => 0, 0x263335, true, true, j ? [0] : [0, 3])
      }
    if (detail && open) {
      // Across each rib gap the diagonals cross one another, not the front
      // openings. Offset the two webs longitudinally so their faces touch.
      const beam = 0x767a79
      // At the axis both beams meet. The other end is buried in the
      // shaft. Leave out both hidden caps, as for the lower chord.
      strip(
        [0, edge].map((x) => [
          [x, top - 0.293, z - 0.1335],
          [x, top - 0.133, z - 0.1335],
          [x, top - 0.133, z + 0.1335],
          [x, top - 0.293, z + 0.1335],
        ]),
        beam,
      )
      // Rol 751 shows a separate short, almost horizontal member
      // behind each of the three narrow uprights. It crosses the
      // diagonals at roughly one quarter of their rise. The visible
      // collar is rounded. The connections behind the posts are hidden.
      if (Math.abs(z) > 40 && Math.abs(z) < 50) {
        const height = ribTop(z) + 0.267 * (top - 0.175 - ribTop(z))
        const b = z + Math.sign(z) * 0.072
        strip(
          [
            [(edge * 6) / 7, 0.045],
            [18.45, 0.045],
            [18.47, 0.071],
            [18.54, 0.071],
            [18.56, 0.045],
            [19.71, 0.045],
          ].map(([x, r]) =>
            Array.from({ length: 6 }, (_, i): Point => {
              const t = (i * Math.PI) / 3
              return [x, height + r * Math.cos(t), b + r * Math.sin(t)]
            }),
          ),
          0x9b9d9d,
        )
      }
      for (let j = 0; j < 7; j++) {
        const left = (edge * j) / 7,
          right = (edge * (j + 1)) / 7
        const lo = y + 0.089,
          hi = top - 0.175
        const across = right - left,
          up = hi - lo
        const f = 0.068 / Math.hypot(across, up)
        for (const side of [-1, 1]) {
          const dx = -side * up * f,
            dy = across * f
          const d = z + side * 0.049
          strip(
            [left, right].map((x, end) => {
              const upper = side > 0 === end > 0
              const h = upper ? hi : seat + 0.094
              // The lower end enters the channel on the same slope.
              if (!upper) x += ((end ? -1 : 1) * across * (h - lo)) / up
              return [
                [x - dx, h - dy, d - 0.051],
                [x + dx, h + dy, d - 0.051],
                [x + dx, h + dy, d + 0.051],
                [x - dx, h - dy, d + 0.051],
              ] as Point[]
            }),
            beam,
          )
        }
        // Triangular gussets are clearest behind the last pilasters.
        for (const side of [-1, 1]) {
          const x = side > 0 ? left : right
          strip(
            [-0.115, 0.115].map((d) => {
              const section: Point[] = [
                [x, seat + 0.061, z + d],
                [x + side * 0.44, seat + 0.061, z + d],
                [x, seat + 0.526, z + d],
              ]
              return side > 0 ? section : section.reverse()
            }),
            beam,
            false, // the vertical edge is inside a post or its outer pilaster
            true,
          )
        }
      }
    }
  }
  if (!detail) return
  scrolls()
}

// The projecting knees shorten where the lip approaches the deck.
const knee = (h: number, z: number) => Math.min(0.517, h - ribTop(z) - 0.175)

function spandrels(
  {
    sweep,
    strip,
    block,
    lathe,
    shoe,
    shell,
    leaf,
    mask,
    rosette,
    tendril,
    ribbon,
    clasp,
    drape,
    shortSupport,
    volute,
  }: Casting,
  detail: boolean,
) {
  // W29 separates two equal-width shafts at the landing. The last
  // interval is just 2.38 m and ends in a plain foot on a level bearing.
  for (let i = 0; i <= 31; i++) {
    const terminal = i === 0 || i === 31
    const a = terminal ? Math.sign(i - 15.5) * terminalStation : (i - 15.5) * ironPitch,
      b = a + ironPitch,
      base = terminal ? -5.68 : ribTop(a) - 0.04,
      h = road(a),
      rise = h - base
    // Léon constrains the broadside flange width. Rol separates the posts
    // in depth. Keep the rear on the longitudinal tie and recess the shaft
    // below the projecting capital and above the flared foot.
    const back = edge - 0.305,
      depth = 0.41,
      front = back + depth
    if (rise > 0.45) block(back + depth / 2, base, a, depth, rise - 0.45, 0.43, iron)
    if (detail) {
      const span = lampCentres.some((z) => Math.abs(z - Math.abs(a)) < 0.001) ? 0.51 : 0.307
      const profile: Pair[] = [
        [20.021, -0.517],
        [20.251, -0.517],
        [20.28, -0.468],
        [20.3, -0.452],
        [20.303, -0.413],
        [20.329, -0.408],
        [20.332, -0.375],
        [20.308, -0.364],
        [20.344, -0.307],
        [20.35, -0.253],
        [20.382, -0.241],
        [20.382, -0.166],
        [20.35, -0.123],
        [20.034, -0.123],
      ]
      strip(
        [-1, 1].map((s) =>
          profile.map(([x, dy]): Point => {
            const z = a + s * span * (1 + 0.871 * (dy + 0.123))
            return [x, road(z) - 0.123 + (dy + 0.123) * ((knee(h, a) - 0.123) / 0.394), z]
          }),
        ),
        iron,
        true,
        true,
      )
    }
    const j = Math.abs(i - 15.5)
    if (detail && (j === 1.5 || (j >= 3.5 && j <= 7.5))) shortSupport(j, h, a)
    if (detail && rise > 1.85 && Math.abs(a) > 15) {
      shoe(base, a, terminal)
      block(front + 0.009, base + 0.361, a, 0.026, rise - 1.767, 0.33, shadow)
      block(front + 0.023, base + 0.396, a, 0.015, rise - 1.841, 0.274, iron)
      for (const s of [-1, 1]) {
        block(back + depth / 2 + s * 0.115, base + 0.378, a, 0.037, rise - 1.827, 0.478, lip)
        block(front + 0.007, base + 0.342, a + s * 0.171, 0.087, rise - 1.732, 0.046, lip)
      }
      block(edge, h - 1.44, a, 0.74, 0.17, 0.61, lip)
      // Capital and knot project forward of the upper lintel.
      block(edge, h - 1.525, a, 0.82, 0.074, 0.68, iron)
      lathe(
        20.036,
        h,
        a,
        [
          [-1.438, 0.114, 0.36],
          [-1.278, 0.156, 0.71],
          [-0.865, 0.224],
          [-0.644, 0.204],
          [-0.501, 0.08, 0.69],
        ],
        shadow,
        8,
      )
      const face = lampCentres.some((z) => Math.abs(z - Math.abs(a)) < 0.001)
      if (face) {
        mask(h, a)
        shell(20.257, h - 0.728, a, 0.507, 0.277, brass)
      } else {
        // Below the shell a recessed, flaring support bridges the two
        // volutes. Michel Petit's frontal detail separates it from the ties.
        const flare = (offset: number) => a + offset
        strip(
          [
            [-1.394, 0.216, 20.221],
            [-1.338, 0.242, 20.247],
            [-1.297, 0.23, 20.243],
            [-1.267, 0.219, 20.222],
            [-1.153, 0.243, 20.246],
            [-1.036, 0.329, 20.262],
            [-0.946, 0.431, 20.265],
            [-0.752, 0.442, 20.254],
            [-0.644, 0.269, 20.201],
          ].map(
            ([dy, w, x]) =>
              [
                [20.003, h + dy, flare(-w)],
                [20.152, h + dy, flare(-w)],
                [x, h + dy, flare(-w * 0.772)],
                [x + 0.01, h + dy, a],
                [x, h + dy, flare(w * 0.772)],
                [20.152, h + dy, flare(w)],
                [20.003, h + dy, flare(w)],
              ].reverse() as Point[],
          ),
          iron,
          true,
          true,
        )
        lathe(
          20.23,
          h,
          a,
          [
            [-0.958, 0.049, 0.46],
            [-0.881, 0.092, 0.86],
            [-0.814, 0.14, 0.93],
            [-0.766, 0.12, 0.47],
            [-0.685, 0.083, 0.34],
          ],
          porcelain,
          8,
          0.882,
        )
        shell(20.239, h - 0.738, a, 0.524, 0.267, brass)
        rosette(20.309, h - 0.733, a, 0.14, brass, true)
      }
      rosette(20.263, h - 1.365, a, 0.084, brass)
      for (const s of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          leaf(20.271, h - 1.37, a, 0.097 * (k - 1), s * (k === 1 ? 0.151 : 0.113), 0.046, brass)
          leaf(
            20.298,
            h - 0.798,
            a + s * 0.304,
            0.061 * (k - 1) - 0.087,
            s * (0.341 + 0.033 * k),
            0.049,
            porcelain,
          )
        }
        if (face) {
          rosette(20.375, h - 0.608, a + s * 0.255, 0.088, brass)
          ribbon(h, a, s)
        } else {
          tendril(
            20.311,
            h,
            a,
            s,
            [
              [-0.74, 0.121, 0.053],
              [-0.905, 0.24, 0.091],
              [-0.99, 0.248, 0.082],
              [-1.051, 0.19, 0.089],
              [-1.062, 0.145, 0.091],
              [-1.091, 0.107, 0.068],
              [-1.149, 0.114, 0.056],
              [-1.174, 0.172, 0.04],
              [-1.19, 0.216, 0.021],
            ],
            brass,
          )
        }
        clasp(h, a, s, 0, face)
        if (!face) clasp(h, a, s, 1, false)
        volute(h - 1.451, a + s * 0.288, s)
        leaf(20.244, h - 1.432, a + s * 0.041, -0.152, 0.139 * s, 0.067, brass)
        leaf(20.233, h - 1.413, a + s * 0.041, -0.081, 0.174 * s, 0.053, brass)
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
    if (terminal || i === 30) continue
    // A shallow scallop above each swag silhouettes against the dark recess.
    const z = (a + b) / 2
    if (Math.abs(z) < 20) {
      // Only the narrow infill between the two mouldings is present
      // here. Close through both at the back of the upper flange.
      strip(
        [a, b].map((p) => [
          [19.86, ribTop(p) - 0.03, p],
          [19.992, ribTop(p) - 0.03, p],
          [19.992, Math.max(ribTop(p) + 0.054, road(p) - 0.72), p],
        ]),
        shadow,
        false,
      )
      continue
    }
    const y = (z: number) =>
      Math.max(ribTop(z) + 0.014, road(z) - 0.864 - 0.197 * (((z - a) / (b - a)) * 2 - 1) ** 2)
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
    const sag = Math.max(0.08, Math.min(1.03, (road(z) - ribTop(z) - 1.05) * 0.76))
    const path = (t: number) => road(t) - 0.763 - sag * (1 - (((t - z) * 2) / ironPitch) ** 2)
    if (detail) {
      drape(z, ironPitch / 2, path, i % 2 ? 1 : -1)
      // Uprights and a low tie are visible between the outer pilasters.
      // The three outer secondary uprights stand shoreward of mid-bay
      // in Rol 751 and A73764X. Keep the feet on the rib, then mirror
      // their offsets for the unmeasured ends of the casting.
      const inset = Math.abs(z) > 50 ? 0.45 : Math.abs(z) > 43 ? 0.225 : 0
      const post = z + Math.sign(z) * inset
      const lo = ribTop(post) - 0.14,
        hi = road(post) - 0.83
      if (hi - lo > 1.55) {
        // Only the three offset end stations give clear narrow profiles
        // in Rol 751 and Léon A73764X. Their flanges sit farther back.
        const web = 19.55
        const column = inset ? 19.46 : web
        const half = inset ? 0.048 : 0.06
        block(column, lo, post, inset ? 0.096 : 0.121, hi - lo, 0.115, lip)
        for (const side of [-1, 1]) block(column + side * half, lo, post, 0.024, hi - lo, 0.157, iron)
        // This foot is entirely enclosed by the rib in the outer bays.
        if (!inset) block(web, lo - 0.048, post, 0.226, 0.16, 0.213, shadow)
        // Retain the full longitudinal tie under the paired highlights
        // at x6515–6640. Both ends have to seat inside the main posts.
        const tie = (p: number) => road(p) * 0.78 + ribTop(p) * 0.22 - 1.16
        sweep(
          [
            [web - 0.052, -0.061],
            [web + 0.052, -0.061],
            [web + 0.052, -0.039],
            [web - 0.022, -0.039],
            [web - 0.022, 0.039],
            [web + 0.052, 0.039],
            [web + 0.052, 0.061],
            [web - 0.052, 0.061],
          ],
          a,
          b,
          1,
          tie,
          0x838785,
        )
        const centre = T.MathUtils.lerp(tie(a), tie(b), (post - a) / (b - a))
        block(web, centre - 0.078, post, 0.194, 0.156, 0.171, iron)
      }
    } else sweep(rect(20.182, -0.204, 0.33, 0.408), a, b, 5, path, iron)
  }
}

// A camera well inside the footway cannot see the outside web. All its
// vertices are below the iron datum by >= 0.10 m and |x| <= 20.65 m
// in casting space. The scaled outermost tip reaches u=21.03. A ray from
// 3.5 m above the iron datum reaches u=20.30 at most 0.274 m above the
// chord. The 0.365 m solid sill covers this, including the small deviation
// of the piecewise pavement below the chord.
// Only the eye omits this layer. Light and reflected cameras remain stable.
export const underBridge = 10
export function visibleIron(camera: T.Camera) {
  const { x, y, z } = camera.position
  const b = station(x, z)
  const h = y - road(b)
  // Walking 2.1 m over the datum at u=16 gives a smaller rise than
  // the original bound: −0.10 + 2.20 × (21.03−20.30)/(21.03−16) < 0.22.
  const limit = h <= 2.1 ? 16 : 14
  if (Math.abs(transverse(x, z)) <= limit && Math.abs(b) <= 50 && h > 0 && h <= 3.5)
    camera.layers.disable(underBridge)
  else camera.layers.enable(underBridge)
}

export const castingLayers = [
  ['rail', closeCity],
  ['web', underBridge],
  ['reflection', reflectedCity],
] as const

// The baker uses this exact indexed geometry, including packed normals.
export function bridgeCasting(layer: number, web: Selection | null = access.selection) {
  const detail = layer !== reflectedCity
  const castingSide =
    layer === underBridge
      ? casting(118000, 116000)
      : detail
        ? casting(84000, 140000)
        : casting(12000, 8000)
  if (layer !== underBridge) {
    railing(castingSide, detail)
    for (const bank of [-1, 1]) castingSide.terminal(bank, detail)
    fascia(castingSide.strip, detail, -railLimit, -53.85, 1)
    fascia(castingSide.strip, detail, 53.85, railLimit, 1)
  }
  if (layer !== closeCity) {
    fascia(castingSide.strip, detail, -53.85, 53.85, 31)
    ribs(castingSide, detail)
    spandrels(castingSide, detail)
  }
  return castingSide.geometry(layer === underBridge && web ? web : undefined)
}

export function castIron() {
  return castingLayers.map(([key, layer]) => {
    const geometry = bridgeCasting(layer)
    const bytes = atob(access[key])
    if (bytes.length !== geometry.attributes.position.count) throw Error('Stale iron access bake')
    const exposure = new Uint8Array(bytes.length)
    for (let i = 0; i < bytes.length; i++) exposure[i] = bytes.charCodeAt(i)
    geometry.setAttribute('access', new T.BufferAttribute(exposure, 1, true))
    return geometry
  })
}

export function bridgeIron(scene: T.Scene) {
  attachIron(scene, castIron())
}

export function attachIron(scene: T.Scene, layers: T.BufferGeometry[]) {
  const metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.63, metalness: 0.046 })
  metal.userData.deckShadow = true
  metal.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float access; varying float exposureCast; varying vec3 castingPosition;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ncastingPosition=position;exposureCast=access;',
      )
    shader.fragmentShader =
      `varying float exposureCast; varying vec3 castingPosition;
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
          '#include <aomap_fragment>',
          `#include <aomap_fragment>
          reflectedLight.indirectDiffuse*=exposureCast;
          reflectedLight.indirectSpecular*=exposureCast;`,
        )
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
    diffuseColor.rgb*=1.+grit*.196+stain*.158+pit*.091;
    diffuseColor.r*=1.+stain*.11;
    `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
    #include <roughnessmap_fragment>
    // The gold-leaf colour has a distinct red to blue ratio even
    // in the recesses. Keep one material and draw for both finishes.
    float gold=step(vColor.b*2.2,vColor.r);
    roughnessFactor+=.11*stain+.14*grit+.093*pit-.19*gold;
    // Dull khaki since the leaf of 1900, brown where the rain does not reach (A73764X, A73765X).
    float leaf=smoothstep(.15,.75,exposureCast+.7*stain+.5*pit);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.23,.165,.08),vec3(.57,.43,.21),leaf)*(1.+.4*grit),gold);
    `,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>
          metalnessFactor=mix(.046,.4+.38*leaf,gold);`,
        )
  }
  for (let i = 0; i < castingLayers.length; i++) {
    const layer = castingLayers[i][1]
    const detail = layer !== reflectedCity
    const geometry = layers[i]
    for (const side of [-1, 1]) {
      const mesh = new T.Mesh(geometry, metal)
      // The skew acts across the whole bridge, including the transverse
      // webs. A mirrored half turns about the vertical, preserving winding.
      const u = bridgePoint(side * castingScale, 0)
      const b = bridgePoint(0, side)
      mesh.matrixAutoUpdate = false
      mesh.matrix.makeBasis(
        new T.Vector3(u.x, 0, u.z),
        new T.Vector3(0, 1, 0),
        new T.Vector3(b.x, 0, b.z),
      )
      mesh.receiveShadow = true
      mesh.castShadow = detail
      mesh.layers.set(layer)
      scene.add(mesh)
      registerRigid(mesh)
    }
  }
}
