// The movable chairs of the grounds, read close up from A45557S, A45594S and
// A45403. Two makes stand everywhere in 1925: the folding chair of slats on
// flat iron, and the bent iron chair with a round pierced seat. Every garden,
// terrace and forecourt places them from here with chair() in index.ts.
import * as T from 'three'
import { keepTiers } from '../../renderer/tiers.ts'
import { fuse, painted, sheet, type V3 } from '../southKit.ts'

const both = [-1, 1]
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
// Smooth value noise from 0 to 1.
const roll = (i: number, j: number, k: number) => {
  const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453
  return v - Math.floor(v)
}
function noise(x: number, y: number, seed: number) {
  const i = Math.floor(x),
    j = Math.floor(y)
  const u = x - i,
    v = y - j
  return lerp(
    lerp(roll(i, j, seed), roll(i + 1, j, seed), u),
    lerp(roll(i, j + 1, seed), roll(i + 1, j + 1, seed), u),
    v,
  )
}
const tone = (hex: number, k: number) => {
  const c = (s: number) => Math.max(0, Math.min(255, Math.round(((hex >> s) & 255) * k))) << s
  return c(16) | c(8) | c(0)
}
const blend = (a: number, b: number, t: number) => {
  const c = (s: number) => Math.round(lerp((a >> s) & 255, (b >> s) & 255, t)) << s
  return c(16) | c(8) | c(0)
}

// Brown paint, rubbed pale on the edges and rusted where water stands.
const ironPaint = (seed: number) => (x: number, y: number, z: number) => {
  const n = noise(x * 31 + z * 23, y * 27, seed),
    rust = noise(x * 13 + 7, y * 15 + z * 11, seed + 3)
  const c = tone(0x7d7263, 0.82 + 0.38 * n)
  if (rust > 0.7) return blend(c, 0x674c3d, 0.4)
  // Bare metal shows where hands and shoes have rubbed.
  return n > 0.8 ? blend(c, 0xa09684, 0.45) : y < 0.03 ? blend(c, 0x6b5746, 0.5) : c
}

// A path rounded through its points.
export const curve = (points: V3[], n: number) =>
  new T.CatmullRomCurve3(
    points.map((p) => new T.Vector3(...p)),
    false,
    'centripetal',
  ).getPoints(n)

// Round bar with closed ends.
export function rod(
  path: T.Vector3[],
  r: number,
  paint: (x: number, y: number, z: number) => number,
  sides = 6,
) {
  const at: number[] = [],
    index: number[] = []
  const up = new T.Vector3(0.31, 0.12, 0.94),
    side = new T.Vector3(),
    along = new T.Vector3()
  path.forEach((p, i) => {
    along.subVectors(path[Math.min(i + 1, path.length - 1)], path[Math.max(0, i - 1)]).normalize()
    side.crossVectors(along, up).normalize()
    up.crossVectors(side, along).normalize()
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2,
        c = r * Math.cos(a),
        s = r * Math.sin(a)
      at.push(p.x + side.x * c + up.x * s, p.y + side.y * c + up.y * s, p.z + side.z * c + up.z * s)
      if (!i) continue
      const q = i * sides,
        b = (k + 1) % sides
      index.push(q + k - sides, q + k, q + b - sides, q + b - sides, q + k, q + b)
    }
  })
  const last = (path.length - 1) * sides
  for (let k = 1; k < sides - 1; k++) index.push(0, k, k + 1, last, last + k + 1, last + k)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return painted(g, paint)
}

// Flat iron standing on edge: `wide` in the plane of the chair's side, `thin`
// across it, with four crisp faces and a cap on the top end.
function strap(
  path: T.Vector3[],
  wide: number,
  thin: number,
  paint: (x: number, y: number, z: number) => number,
) {
  const n = path.length - 1
  const t = new T.Vector3()
  const corner = (i: number, a: number, b: number): V3 => {
    t.subVectors(path[Math.min(i + 1, n)], path[Math.max(0, i - 1)]).normalize()
    const p = path[i]
    return [p.x + (a * thin) / 2, p.y - (b * t.z * wide) / 2, p.z + (b * t.y * wide) / 2]
  }
  const ring: [number, number][] = [
    [-1, 1],
    [1, 1],
    [1, -1],
    [-1, -1],
    [-1, 1],
  ]
  const parts = ring
    .slice(1)
    .map((_, k) => sheet(1, n, (u, v) => corner(Math.round(v * n), ...ring[k + Math.round(u)]), paint))
  parts.push(sheet(1, 1, (u, v) => corner(n, u * 2 - 1, 1 - v * 2), paint))
  return parts
}

type Section = [across: number, up: number][]
// A board along x with eased edges and rounded ends. `place` sets a point of
// it, given its run from -1 to 1 and its place in the section, in the chair.
function board(
  half: number,
  section: Section,
  runs: number[],
  taper: (x: number) => number,
  place: (x: number, across: number, up: number) => V3,
  paint: (x: number, across: number, up: number) => number,
) {
  const parts: T.BufferGeometry[] = []
  const at = (i: number, k: number) => {
    const x = runs[i],
      [a, b] = section[k % section.length],
      q = taper(x)
    return [x * half, a * q, b] as V3
  }
  for (let k = 0; k < section.length; k++) {
    const g = sheet(
      runs.length - 1,
      1,
      (u, v) => at(Math.round(u * (runs.length - 1)), k + Math.round(v)),
      (x, y, z) => paint(x, y, z),
      true,
    )
    parts.push(g)
  }
  for (const end of [0, runs.length - 1]) {
    const g = new T.BufferGeometry()
    const points = section.map((_, k) => at(end, k))
    g.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
    g.setIndex(points.slice(2).flatMap((_, i) => (end ? [0, i + 1, i + 2] : [0, i + 2, i + 1])))
    // Sawn end grain, one tone.
    parts.push(painted(g, tone(paint(runs[end] * half, 0, 0), 0.86)))
  }
  // A placing that mirrors the board turns its faces inside out.
  const o = place(0, 0, 0),
    [X, Y, Z] = [place(1e-3, 0, 0), place(0, 1e-3, 0), place(0, 0, 1e-3)].map((p) =>
      new T.Vector3(...p).sub(new T.Vector3(...o)),
    )
  const mirrored = X.dot(Y.cross(Z)) < 0
  for (const g of parts) {
    const p = g.attributes.position,
      index = g.index!.array
    if (mirrored)
      for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...place(p.getX(i), p.getY(i), p.getZ(i)))
    g.deleteAttribute('normal')
    g.computeVertexNormals()
    painted(g)
  }
  return parts
}
// Outline of a board: width across, thickness up, and the eased corner. It
// runs so that the faces look outwards.
const eased = (w: number, t: number, e: number): Section => [
  [w / 2, -t / 2],
  [w / 2, t / 2 - e],
  ...Array.from({ length: 9 }, (_, i): [number, number] => [(w / 2 - e) * (1 - i / 4), t / 2]),
  [-w / 2, t / 2 - e],
  [-w / 2, -t / 2],
]
const plain = (w: number, t: number): Section => [
  [w / 2, -t / 2],
  [w / 2, t / 2],
  [-w / 2, t / 2],
  [-w / 2, -t / 2],
]

// Sun-bleached slats. Each has its own tone, and streaks run with the grain.
const woods = [0xc4b498, 0xb9a88f, 0xcdc0a6, 0xae9d85, 0xc0b096, 0xb5a184, 0xcfc4ad]

// Half the clear width of the seat, the height of its top, and the line of the
// long iron: front foot, back corner of the seat, then the bent back.
const seat = { top: 0.447, half: 0.196, slats: 7, pitch: 0.0535, front: 0.176 }
const stile: V3[] = [
  [0, 0, 0.238],
  [0, 0.21, 0.031],
  [0, 0.4, -0.156],
  [0, 0.452, -0.2],
  [0, 0.52, -0.232],
  [0, 0.62, -0.25],
  [0, 0.75, -0.274],
  [0, 0.869, -0.312],
]
const cross = { y: 0.236, z: 0.0055 }

// `fine` is what an eye a few steps away sees. The plain one stands in from
// some thirty metres on.
function slatForm(seed: number, shut: boolean, fine: boolean) {
  const paint = ironPaint(seed)
  // Shut, the four irons lie together and the seat hangs along them.
  const leg = ([x, y, z]: V3): V3 => (shut ? [x, y, z * 0.16 - 0.045 + 0.05 * y] : [x, y, z])
  // It is hinged to the long irons at the back, so its front edge drops, and
  // the short irons slide along the rails.
  const flap = ([x, y, z]: V3): V3 => (shut ? [x, 0.256 - z, 0.002 + (y - 0.434)] : [x, y, z])
  const path = (points: V3[], x: number, n: number) => {
    const p = points.map(([dx, y, z]) => leg([x + dx, y, z]))
    return n ? curve(p, n) : p.map((q) => new T.Vector3(...q))
  }
  const parts: T.BufferGeometry[] = []
  for (const s of both) {
    parts.push(
      // The long iron runs outside everything, clear of the seat.
      ...strap(path(stile, s * 0.2055, fine ? 26 : 5), 0.0165, 0.006, paint),
      // The short one ends below the slats, pinned to the front of the rail.
      ...strap(
        path(
          [
            [0, 0, -0.252],
            [0, 0.21, -0.022],
            [0, 0.424, 0.163],
          ],
          s * 0.1985,
          fine ? 4 : 1,
        ),
        0.0165,
        0.006,
        paint,
      ),
      // Rail under the slats.
      ...strap(
        [
          [s * 0.1915, seat.top - 0.022, -0.2],
          [s * 0.1915, seat.top - 0.022, 0.172],
        ].map((p) => new T.Vector3(...flap(p as V3))),
        0.016,
        0.006,
        paint,
      ),
    )
  }
  // Rods tie the irons at the crossing and near the ground.
  const tie = (half: number, y: number, z: number, r: number) =>
    rod(
      [new T.Vector3(...leg([-half, y, z])), new T.Vector3(...leg([half, y, z]))],
      r,
      paint,
      fine ? 6 : 3,
    )
  parts.push(tie(0.206, cross.y, cross.z, 0.0042))
  parts.push(tie(0.2035, 0.05, 0.189, 0.0042), tie(0.1965, 0.05, -0.198, 0.0042))
  if (fine)
    for (const s of both) {
      // Rivet heads at the crossing, the hinge and the front pin.
      for (const [y, z] of [
        [cross.y, cross.z],
        [seat.top - 0.022, -0.178],
        [0.4235, 0.1625],
      ] as const) {
        // The pin at the front joins the short iron to the rail inside it.
        const out = z > 0.1 ? 0.2028 : 0.2102
        const [, Y, Z] = leg([0, y, z])
        const g = new T.CylinderGeometry(0.0058, 0.0075, 0.004, 8).rotateZ((-s * Math.PI) / 2)
        g.deleteAttribute('uv')
        parts.push(painted(g.translate(s * out, Y, Z), paint))
      }
    }
  const grain = (wood: number, k: number) => (x: number, across: number) => {
    const streak = noise(across * 420 + 5 * k, x * 4 + k, seed + 11),
      stain = noise(x * 9 + k * 3, across * 30, seed + 17)
    const c = tone(wood, 0.84 + 0.26 * streak)
    const crack = noise(across * 700 + 9 * k, x * 2.2 + 3 * k, seed + 29)
    if (crack > 0.9) return tone(c, 0.72)
    return stain > 0.7 ? blend(c, 0x8f8677, 0.35) : c
  }
  const evenly = (n: number) => Array.from({ length: n + 1 }, (_, i) => (2 * i) / n - 1)
  const runs = evenly(fine ? 10 : 1)
  for (let i = 0; i < seat.slats; i++) {
    const r = (n: number) => roll(i, n, seed) - 0.5
    const z0 = seat.front - (i + 0.5) * seat.pitch,
      skew = 0.008 * r(1),
      lift = 0.0016 * r(2)
    parts.push(
      ...board(
        seat.half + 0.004 * r(3),
        fine ? eased(0.042, 0.0135, 0.0025) : plain(0.042, 0.0135),
        runs,
        () => 1,
        // A hand's breadth of dip towards the middle, worn by use.
        (x, a, b) =>
          flap([
            x,
            seat.top - 0.007 + lift + b - 0.0022 * (1 - (x / seat.half) ** 2),
            z0 - a + skew * x * 5,
          ]),
        grain(woods[Math.floor(roll(i, 5, seed) * woods.length)], i),
      ),
    )
    if (fine)
      for (const s of both) {
        const g = new T.CircleGeometry(0.0034, 9).rotateX(-Math.PI / 2)
        g.deleteAttribute('uv')
        const p = g.translate(s * 0.184, seat.top + lift + 0.0009, z0 + skew * s * 0.92).attributes
          .position
        for (let k = 0; k < p.count; k++) p.setXYZ(k, ...flap([p.getX(k), p.getY(k), p.getZ(k)]))
        g.computeVertexNormals()
        parts.push(painted(g, 0x5a4c3f))
      }
  }
  // Two bowed boards with rounded ends, screwed to the front of the irons.
  const tip = [0, 0.15, 0.4, 0.7, 1].map((t) => 1 - (0.02 * t) / 0.225)
  const wide = fine
    ? [...tip.map((x) => -x), -0.7, -0.45, -0.2, 0, 0.2, 0.45, 0.7, ...[...tip].reverse()]
    : evenly(4)
  // A board keeps its thickness and its bow when the irons are shut.
  const ahead = (p: V3, by: number): V3 => {
    const [x, y, z] = leg(p)
    return [x, y, z + by]
  }
  for (const [k, y, z, h] of [
    [0, 0.757, -0.2755, 0.068],
    [1, 0.836, -0.301, 0.07],
  ]) {
    const half = 0.225
    const round = (x: number) => {
      const d = (half - Math.abs(x) * half) / 0.02
      return fine && d < 1 ? 0.4 + 0.6 * Math.sqrt(1 - (1 - d) ** 2) : 1
    }
    parts.push(
      ...board(
        half,
        // The face towards the sitter is up in the section.
        fine ? eased(h, 0.015, 0.003) : plain(h, 0.015),
        wide,
        round,
        (x, a, b) => ahead([x, y - a, z], 0.0165 + b + a * 0.29 - 0.016 * (1 - (x / 0.2055) ** 2)),
        // Handled more than the seat, so darker.
        grain(blend(woods[Math.floor(roll(k, 9, seed) * woods.length)], 0x8f8072, 0.26), 20 + k),
      ),
    )
    if (fine)
      for (const s of both)
        for (const v of [-0.011, 0.011]) {
          const [X, Y, Z] = ahead([s * 0.2055, y + v, z], 0.0165 + 0.0078 - v * 0.29)
          const g = new T.CircleGeometry(0.0036, 9).rotateX(-0.28).translate(X, Y, Z + 0.0004)
          g.deleteAttribute('uv')
          parts.push(painted(g, 0x5a4c3f))
        }
  }
  return fuse(...parts)
}

// ------------------------------------------------------------- bent iron

const pan = { r: 0.2, y: 0.45 }
// The sheet dips a little towards the middle.
const dish = (r: number) => pan.y - 0.007 * (1 - (r / pan.r) ** 2)

// A triangle in the sheet, turned to face up.
function upward(index: number[], at: number[], a: number, b: number, c: number) {
  const [x, z, X, Z, u, v] = [a, b, c].flatMap((i) => [at[3 * i], at[3 * i + 2]])
  const up = (Z - z) * (u - x) - (X - x) * (v - z) > 0
  index.push(a, up ? b : c, up ? c : b)
}
// Fill between the four corners of a cell and the eight of its hole.
function stitch(index: number[], at: number[], ring: number[], hole: number[]) {
  const far = (a: number, b: number) =>
    (at[3 * a] - at[3 * b]) ** 2 + (at[3 * a + 2] - at[3 * b + 2]) ** 2
  // The corner of the cell nearest to each side of the hole.
  const near = hole.map((h, k) => {
    const next = hole[(k + 1) % 8]
    let best = 0
    for (let i = 1; i < 4; i++)
      if (far(ring[i], h) + far(ring[i], next) < far(ring[best], h) + far(ring[best], next)) best = i
    return best
  })
  hole.forEach((h, k) => {
    const last = near[(k + 7) % 8]
    upward(index, at, h, hole[(k + 1) % 8], ring[near[k]])
    if (last !== near[k]) upward(index, at, h, ring[last], ring[near[k]])
  })
}

// A round sheet with rings of small holes inside a rolled rim.
function pierced(fine: boolean, paint: (x: number, y: number, z: number) => number, seed: number) {
  const worn = (x: number, _y: number, z: number) => {
    const n = noise(x * 24, z * 24, seed + 5),
      middle = Math.max(0, 1 - Math.hypot(x, z) / 0.16)
    return tone(blend(0x9a8d7c, 0xc4baa8, 0.25 + 0.5 * n * (0.4 + middle)), fine ? 1 : 0.86)
  }
  const inner = 0.19
  const parts: T.BufferGeometry[] = []
  const lathe = (profile: [number, number][], sides: number, colour: typeof worn) => {
    const g = new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      sides,
    )
    g.deleteAttribute('uv')
    return painted(g, colour)
  }
  const sides = fine ? 60 : 14
  // The thin rolled rim.
  parts.push(
    lathe(
      [
        [inner, dish(inner) - 0.0015],
        [pan.r - 0.004, pan.y - 0.006],
        [pan.r, pan.y - 0.0058],
        [pan.r + 0.0016, pan.y - 0.0028],
        [pan.r + 0.001, pan.y],
        [pan.r - 0.002, pan.y + 0.0008],
        [pan.r - 0.006, pan.y],
        [inner, dish(inner)],
      ],
      sides,
      paint,
    ),
  )
  if (!fine) {
    parts.push(
      lathe(
        [
          [inner, dish(inner)],
          [0.001, dish(0)],
        ],
        sides,
        worn,
      ),
      lathe(
        [
          [0.001, dish(0) - 0.0015],
          [inner, dish(inner) - 0.0015],
        ],
        sides,
        worn,
      ),
    )
    return parts
  }
  // Each hole sits in a cell of its ring and goes right through. Neighbouring
  // rings overlap by half a millimetre, so no light comes between them.
  const at: number[] = [],
    tint: number[] = [],
    index: number[] = [],
    c = new T.Color()
  const point = (r: number, a: number) => {
    const x = r * Math.sin(a),
      z = r * Math.cos(a)
    at.push(x, dish(r), z)
    c.setHex(worn(x, 0, z))
    tint.push(c.r * 255 + 0.5, c.g * 255 + 0.5, c.b * 255 + 0.5, 255)
    return at.length / 3 - 1
  }
  const rings = 12,
    step = inner / rings,
    size = 0.0034
  for (let j = 0; j < rings; j++) {
    const n = j === 1 ? 8 : j ? j * 6 : 1,
      r0 = j * step,
      r1 = r0 + step + 0.0006,
      mid = r0 + step / 2
    if (!j) {
      // One hole in the middle.
      const rim = (r: number) => Array.from({ length: 8 }, (_, k) => point(r, (k / 8) * Math.PI * 2))
      const [o, e] = [rim(r1), rim(size)]
      for (let k = 0; k < 8; k++) {
        const b = (k + 1) % 8
        index.push(o[k], o[b], e[k], o[b], e[b], e[k])
      }
      continue
    }
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2,
        a1 = ((i + 1) / n) * Math.PI * 2,
        a = (a0 + a1) / 2
      const hole = Array.from({ length: 8 }, (_, k) => {
        const t = ((k - 2) / 8) * Math.PI * 2
        return point(mid + size * Math.sin(t), a - (size * Math.cos(t)) / mid)
      })
      stitch(index, at, [point(r0, a0), point(r0, a1), point(r1, a1), point(r1, a0)], hole)
    }
  }
  // The same sheet from below, a millimetre and a half down.
  const count = at.length / 3,
    faces = index.length
  for (let i = 0; i < count; i++) {
    at.push(at[3 * i], at[3 * i + 1] - 0.0015, at[3 * i + 2])
    tint.push(...tint.slice(4 * i, 4 * i + 3).map((v) => v * 0.8), 255)
  }
  for (let i = 0; i < faces; i += 3)
    index.push(index[i] + count, index[i + 2] + count, index[i + 1] + count)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setAttribute(
    'normal',
    new T.Float32BufferAttribute(
      new Float32Array(at.length).map((_, i) => (i % 3 === 1 ? (i < 3 * count ? 1 : -1) : 0)),
      3,
    ),
  )
  g.setAttribute('color', new T.BufferAttribute(new Uint8Array(tint), 4, true))
  g.setIndex(index)
  parts.push(painted(g))
  return parts
}

// `thick` widens the bars of the far version. Beyond twenty metres a bar of 13 mm is thinner than
// a pixel and breaks into dashes, where a photograph still draws a fine line (A45534).
function ironForm(arms: boolean, seed: number, fine: boolean, thick = 1) {
  const paint = ironPaint(seed)
  const parts = pierced(fine, paint, seed)
  const line = (points: V3[], r: number, n: number) =>
    parts.push(rod(curve(points, fine ? n : Math.ceil(n / 3)), r * thick, paint, fine ? 10 : 3))
  const mirrored = (half: V3[]): V3[] => [
    ...half,
    ...half
      .slice(0, half[half.length - 1][0] ? undefined : -1)
      .reverse()
      .map(([x, y, z]): V3 => [-x, y, z]),
  ]
  // Four arches. Each springs from one foot, turns in under the rim and comes
  // down to the next, so every leg is a pair of bars lying together.
  const feet = [0.76, 2.38, 3.9, 5.52]
  feet.forEach((from, i) => {
    const to = i < 3 ? feet[i + 1] : feet[0] + Math.PI * 2,
      long = to - from
    const half: [number, number, number][] = [
      // Radius, height and the run along the rim in metres. The two bars are
      // hammered together below the fork.
      [0.274, 0.004, 0.0042],
      [0.248, 0.07, 0.0042],
      [0.222, 0.18, 0.0042],
      [0.206, 0.29, 0.0044],
      [0.2, 0.35, 0.0075],
      [0.194, 0.395, 0.021],
      [0.189, 0.423, 0.05],
      [0.186, 0.4335, 0.09],
    ]
    const at = (r: number, y: number, a: number): V3 => [r * Math.sin(a), y, r * Math.cos(a)]
    line(
      [
        ...half.map(([r, y, run]) => at(r, y, from + run / r)),
        ...[...half].reverse().map(([r, y, run]) => at(r, y, from + long - run / r)),
      ],
      0.0068,
      52,
    )
  })
  // The ends of a hoop are beaten flat into the rim and riveted there.
  const rivet = (x: number, z: number) => {
    if (!fine) return
    const g = new T.SphereGeometry(0.0062, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1)
    g.deleteAttribute('uv')
    for (const s of both) parts.push(painted(g.clone().translate(s * x, pan.y + 0.0035, z), paint))
  }
  if (arms) {
    // A45403. The outer bar rises at the front of the seat, runs back level as
    // an armrest, then turns up and over a smaller back.
    line(
      mirrored([
        [0.188, pan.y - 0.004, 0.052],
        [0.187, pan.y - 0.001, 0.074],
        [0.196, 0.468, 0.11],
        [0.226, 0.52, 0.146],
        [0.252, 0.585, 0.146],
        [0.264, 0.636, 0.1],
        [0.268, 0.652, 0.03],
        [0.266, 0.659, -0.035],
        [0.26, 0.673, -0.09],
        [0.247, 0.702, -0.143],
        [0.229, 0.744, -0.188],
        [0.211, 0.792, -0.222],
        [0.187, 0.845, -0.25],
        [0.143, 0.886, -0.273],
        [0.076, 0.907, -0.286],
        [0, 0.913, -0.291],
      ]),
      0.0064,
      76,
    )
    rivet(0.1865, 0.066)
    line(
      mirrored([
        [0.194, pan.y - 0.004, -0.028],
        [0.182, pan.y - 0.001, -0.066],
        [0.158, 0.459, -0.116],
        [0.143, 0.5, -0.153],
        [0.15, 0.57, -0.183],
        [0.174, 0.66, -0.211],
        [0.194, 0.742, -0.231],
        [0.188, 0.79, -0.241],
        [0.128, 0.826, -0.26],
        [0, 0.838, -0.27],
      ]),
      0.0064,
      60,
    )
    rivet(0.181, -0.066)
    const low = (x: number): V3 => [
      x,
      0.572 + 0.006 * (1 - (x / 0.15) ** 2),
      -0.1835 - 0.013 * (1 - (x / 0.15) ** 2),
    ]
    line([low(-0.149), low(-0.075), low(0), low(0.075), low(0.149)], 0.0062, 12)
    for (const x of [-0.099, -0.033, 0.033, 0.099]) {
      const [, y, z] = low(x)
      line(
        [
          [x, y, z],
          [x * 1.1, 0.7, -0.232],
          [x * 1.2, 0.8375 - 0.9 * x * x, -0.2695 + 0.35 * x * x],
        ],
        0.0068,
        6,
      )
    }
  } else {
    // A45557S. The hoop draws in above the seat and its ends sweep out into
    // the rim. Two spindles stand inside it.
    line(
      mirrored([
        [0.194, pan.y - 0.004, -0.028],
        [0.182, pan.y - 0.001, -0.066],
        [0.158, 0.459, -0.114],
        [0.141, 0.488, -0.146],
        [0.14, 0.54, -0.17],
        [0.158, 0.63, -0.2],
        [0.184, 0.715, -0.226],
        [0.189, 0.775, -0.244],
        [0.158, 0.828, -0.261],
        [0.085, 0.853, -0.27],
        [0, 0.858, -0.272],
      ]),
      0.0064,
      76,
    )
    rivet(0.181, -0.066)
    for (const x of [-0.054, 0.054])
      line(
        [
          [x, pan.y - 0.002, -0.186],
          [x * 1.08, 0.64, -0.214],
          [x * 1.2, 0.856, -0.271],
        ],
        0.0052,
        6,
      )
  }
  return fuse(...parts)
}

// Near and far versions share their paint, so the change does not show.
const one = new T.Vector3(1, 1, 1)
export function tiered(make: (fine: boolean, thick?: number) => T.BufferGeometry, thick = 1) {
  const near = make(true),
    far = make(false),
    dim = thick > 1 ? make(false, thick) : far
  keepTiers(near, one, [near, far, dim, dim, dim])
  return near
}
export const slatChair = (seed = 1) => tiered((fine) => slatForm(seed, false, fine))
export const foldedChair = (seed = 1) => tiered((fine) => slatForm(seed, true, fine))
export const ironChair = (arms: boolean, seed = 1) =>
  tiered((fine, thick) => ironForm(arms, seed, fine, thick), 1.6)
