// The avenue front of the Maison de Mulhouse, from A47222. Every height and
// width was read by casting that plate's camera back on the wall planes, in the
// house's own metres. The room behind the doors shows in the plate only as dark
// panelling, a far window, a pale curtain and a pile of striped cloth. Its plan
// is inferred.
import * as T from 'three'
import { both, relief } from '../kit.ts'
import { clamp, dice, fuse, painted, sheet, slab, type Paint, type V3 } from '../southKit.ts'
import { clear, pane } from './diamantaires.ts'
import { leaves } from './leaves.ts'

const cz = 351.82,
  timber = 0x66727a,
  lit = 0x90999b,
  white = 0xe9e8dc,
  plaster = 0xeee9da,
  board = 0xcccdc2,
  dark = 0x2b373c
// Height of the terrace, and the plane of the lower wall.
export const deck = 0.5
const wall = -18.9
type P2 = [number, number]

// A board cut to an outline of [metres south of the axis, height], its front face at x.
function cut(outline: P2[], x: number, deep: number, paint: Paint, holes: P2[][] = []) {
  const trace = (q: P2[]) => q.map(([s, y]) => new T.Vector2(-s, y))
  const shape = new T.Shape(trace(outline))
  for (const h of holes) shape.holes.push(new T.Path(trace(h)))
  const g = new T.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false, curveSegments: 1 })
  return painted(g.rotateY(Math.PI / 2).translate(x - deep, 0, cz), paint)
}
// Cast stone with its arrises rubbed round, darker towards the foot and streaked
// where rain runs off.
function worn(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  tone: number,
  r = 0.014,
): T.BufferGeometry {
  // Long pieces are laid as separate stones with an open joint between them.
  const n0 = Math.round(d / 0.62)
  if (n0 > 1) {
    const l = d / n0
    return fuse(
      ...Array.from({ length: n0 }, (_, i) =>
        worn(
          x,
          y,
          z - d / 2 + (i + 0.5) * l,
          w,
          h,
          l - 0.006,
          new T.Color(tone).multiplyScalar(0.96 + 0.06 * hash(i, 7 * z + 3 * y)).getHex(),
          r,
        ),
      ),
    )
  }
  const q = Math.min(r, w / 3, h / 3, d / 3)
  const nx = Math.max(2, Math.min(24, Math.round(w / 0.035))),
    ny = Math.max(2, Math.min(26, Math.round(h / 0.035))),
    nz = Math.max(2, Math.min(24, Math.round(d / 0.035)))
  const g = new T.BoxGeometry(w, h, d, nx, ny, nz),
    p = g.attributes.position,
    n = g.attributes.normal,
    c = new T.Color()
  const v = new T.Vector3(),
    inner = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    // The outermost rows of points move in to the round of the arris.
    const near = (a: number, half: number, step: number) =>
      Math.abs(a) > half - 1e-6 ? a : Math.abs(a) > half - step * 1.01 ? Math.sign(a) * (half - q) : a
    v.set(near(v.x, w / 2, w / nx), near(v.y, h / 2, h / ny), near(v.z, d / 2, d / nz))
    inner.set(
      clamp(v.x, -w / 2 + q, w / 2 - q),
      clamp(v.y, -h / 2 + q, h / 2 - q),
      clamp(v.z, -d / 2 + q, d / 2 - q),
    )
    v.sub(inner)
    if (v.lengthSq() > 1e-12) {
      v.normalize()
      n.setXYZ(i, v.x, v.y, v.z)
      v.multiplyScalar(q)
    }
    v.add(inner)
    const lump =
      0.0016 * Math.sin(31 * (v.x + x) + 17 * (v.z + z)) * Math.sin(27 * (v.y + y) + 9 * (v.z + z))
    p.setXYZ(i, v.x + x + lump, v.y + y + h / 2, v.z + z + lump)
  }
  // Sand in the cast shows as fine grain, with a darker pit here and there.
  return painted(g, (px, py, pz) => {
    const q = hash(px * 311 + py * 173, pz * 257)
    return weathered(c.setHex(tone), py, pz)
      .multiplyScalar(q > 0.94 ? 0.82 : 0.95 + 0.08 * q)
      .getHex()
  })
}
const hash = (a: number, b: number) => {
  const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453
  return v - Math.floor(v)
}
function weathered(c: T.Color, y: number, s: number) {
  const streak =
      0.5 + 0.5 * Math.sin(37 * s + 3 * Math.sin(11 * s)) * Math.sin(5.3 * s + 1.7 * Math.sin(2 * y)),
    foot = Math.exp(-Math.max(0, y) * 5)
  const cloud = Math.sin(3.1 * s + 2.2 * y) * Math.sin(4.3 * y - 1.9 * s)
  c.multiplyScalar(1.02 - 0.07 * streak - 0.17 * foot + 0.03 * cloud)
  c.g *= 1 - 0.01 * streak
  c.b *= 1 - 0.035 * streak - 0.05 * foot
  return c
}
const bar = (
  s: number,
  S: number,
  y: number,
  Y: number,
  x: number,
  deep: number,
  paint: Paint = timber,
) => slab(x - deep / 2, y, cz + (s + S) / 2, deep, Y - y, Math.abs(S - s), paint)

// Doors with cut corners, on either side of the bay.
const door = { near: 2.17, far: 3.3, spring: 2.09, top: 2.56, cut: 0.36 }
function opening(side: number, grow = 0): P2[] {
  const { near, far, spring, top, cut: c } = door
  const a = near - grow,
    b = far + grow,
    k = c + 0.41 * grow
  const q: P2[] = [
    [a, deck],
    [b, deck],
    [b, spring + 0.3 * grow],
    [b - k, top + grow],
    [a + k, top + grow],
    [a, spring + 0.3 * grow],
  ]
  return q.map(([s, y]) => [side * s, y])
}

// Printed flowers on the cream panels: rings and dots of red, ochre and grey-green.
function rosettes(
  inside: (s: number, y: number) => boolean,
  box: [number, number, number, number],
  x: number,
  seed: number,
) {
  const roll = dice(seed),
    p: number[] = [],
    index: number[] = [],
    tone: number[] = []
  const placed: [number, number, number][] = []
  const colours = [0xa9643f, 0xb07a42, 0xb8924a, 0x9a5a42, 0x8c8a5c, 0x8f8a6a]
  const ring = (s: number, y: number, r: number, R: number, paint: number, wave: number) => {
    const n = R > 0.05 ? 24 : R > 0.025 ? 16 : 7,
      k = p.length / 3
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n,
        w = 1 + wave * Math.cos(8 * a)
      for (const q of [r, R * w]) {
        p.push(x, y + q * Math.cos(a), cz + s + q * Math.sin(a))
        tone.push(paint)
      }
      const j = (i + 1) % n
      index.push(k + 2 * i, k + 2 * i + 1, k + 2 * j + 1, k + 2 * i, k + 2 * j + 1, k + 2 * j)
    }
  }
  const [s0, s1, y0, y1] = box
  const tries = Math.round((s1 - s0) * (y1 - y0) * 5000)
  for (let t = 0; t < tries; t++) {
    const s = s0 + (s1 - s0) * roll(),
      y = y0 + (y1 - y0) * roll(),
      r = [0.085, 0.062, 0.045, 0.032, 0.02][Math.min(4, Math.floor(roll() * 7))] * (0.85 + 0.3 * roll())
    const paint = colours[Math.floor(roll() * colours.length)],
      other = colours[Math.floor(roll() * colours.length)]
    if (![0, 1.57, 3.14, 4.71].every((a) => inside(s + r * Math.cos(a), y + r * Math.sin(a)))) continue
    if (placed.some(([a, b, q]) => Math.hypot(a - s, b - y) < q + r + 0.007)) continue
    placed.push([s, y, r])
    if (r > 0.05) {
      ring(s, y, r * 0.8, r * 0.95, paint, 0.09 * roll())
      ring(s, y, r * 0.42, r * 0.56, other, 0.16 * roll())
      ring(s, y, 0, r * 0.2, paint, 0)
    } else if (r > 0.03) {
      ring(s, y, r * 0.62, r * 0.95, paint, 0)
      ring(s, y, 0, r * 0.3, other, 0)
    } else ring(s, y, 0, r * 0.75, paint, 0)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  const colour = new Uint8Array(tone.length * 4),
    c = new T.Color()
  const cloth = new T.Color(0xe6dcc6)
  tone.forEach((h, i) => {
    // Printed thinly, so the ground shows through.
    c.setHex(h).lerp(cloth, 0.36)
    colour.set([c.r * 255, c.g * 255, c.b * 255, 255], i * 4)
  })
  g.setAttribute('color', new T.BufferAttribute(colour, 4, true))
  return painted(g)
}

// Carved block under the end of a beam.
function corbel(x: number, y: number, s: number, paint = 0xc3c2b6, size = 1) {
  const q = size
  return fuse(
    slab(x - 0.1 * q, y - 0.1 * q, cz + s, 0.3 * q, 0.1 * q, 0.2 * q, paint),
    slab(x - 0.14 * q, y - 0.17 * q, cz + s, 0.24 * q, 0.075 * q, 0.165 * q, paint),
    slab(x - 0.18 * q, y - 0.24 * q, cz + s, 0.16 * q, 0.075 * q, 0.13 * q, paint),
  )
}

type Slope = (y: number) => number
// Storeys of the frame: plane of the panels, foot and head of the panel.
const storeys = [
  { x: -18.86, lo: 2.93, hi: 4.2, post: 1.73 },
  { x: -18.8, lo: 4.38, hi: 5.55, post: 1.73 },
  { x: -18.36, lo: 5.8, hi: 6.98, post: 0.76 },
  { x: -18.36, lo: 7.2, hi: 7.96, post: 0.56 },
]
const beams = [
  { x: -18.76, lo: 2.79, hi: 2.93 },
  { x: -18.68, lo: 4.2, hi: 4.38 },
  { x: -18.2, lo: 5.55, hi: 5.8 },
  { x: -18.22, lo: 6.98, hi: 7.2 },
]
const roughcast = (seed: number, base: number) => {
  const roll = dice(seed),
    c = new T.Color()
  return () =>
    c
      .setHex(base)
      .multiplyScalar(0.96 + 0.07 * roll())
      .getHex()
}

function frame(main: Slope) {
  const parts: T.BufferGeometry[] = []
  const slope = (y: number) => main(y) - 0.2
  // Lower wall in two halves, each with its door.
  for (const s of both) {
    const half: P2[] = [
      [1.62, 0],
      [3.85, 0],
      [3.85, 2.79],
      [1.62, 2.79],
    ]
    parts.push(
      cut(
        half.map(([a, y]) => [s * a, y]),
        wall,
        0.16,
        roughcast(21, plaster),
        [opening(s, 0.1)],
      ),
    )
    // Blue surround with a white line inside it.
    parts.push(cut(opening(s, 0.1), wall + 0.045, 0.21, timber, [opening(s, 0.025)]))
    parts.push(cut(opening(s, 0.027), wall + 0.02, 0.05, white, [opening(s)]))
    parts.push(slab(wall - 0.05, deck - 0.02, cz + s * 2.735, 0.34, 0.03, 1.2, 0xc9c5b8))
    // Upright flutes in the render beside the doors.
    for (let v = 3.46; v < 3.84; v += 0.085)
      parts.push(slab(wall + 0.012, deck, cz + s * v, 0.028, 1.35, 0.045, 0xf4efe2))
    for (let v = 1.88; v < 2.02; v += 0.085)
      parts.push(slab(wall + 0.012, deck, cz + s * v, 0.028, 1.35, 0.045, 0xf4efe2))
    // Moulded brackets in the plaster below the first beam.
    for (const v of [2.0, 3.55]) parts.push(corbel(wall + 0.12, 2.79, s * v, 0xe6dfcd, 0.8))
    // Plaque over the door, with its lettering in A47222 too small to read.
    parts.push(slab(-18.75, 2.782, cz + s * 2.75, 0.03, 0.156, 0.42, 0xe8e4d6))
    parts.push(...(s > 0 ? word('ENTRÉE') : word('SORTIE')).map((g) => g.translate(0, 0, s * 2.75)))
  }
  // Cream panels, then the timbers that frame them.
  storeys.forEach(({ x, lo, hi, post }, k) => {
    const inner = k < 2 ? post : 0
    for (const s of both) {
      const edge: P2[] = [
        [inner, lo - 0.02],
        [slope(lo), lo - 0.02],
        [slope((lo + hi) / 2), (lo + hi) / 2],
        [slope(hi), hi + 0.02],
        [inner, hi + 0.02],
      ]
      parts.push(
        cut(
          edge.map(([a, y]) => [s * a, y]),
          x,
          0.1,
          roughcast(31 + k, 0xf0e9d6),
        ),
      )
      // Raking timber under the verge.
      const rake: P2[] = []
      for (const [off, up] of [
        [0, 1],
        [0.24, -1],
      ])
        for (let i = 0; i <= 5; i++) {
          const y = lo - 0.01 + ((hi - lo + 0.02) * (up > 0 ? i : 5 - i)) / 5
          rake.push([s * (main(y) - 0.1 - off), y])
        }
      parts.push(cut(rake, x + 0.06, 0.14, timber))
      if (k < 2) parts.push(bar(s * 1.66, s * 1.81, lo, hi, x + 0.07, 0.16))
    }
  })
  for (const { x, lo, hi } of beams) {
    const reach = main(lo) - 0.12
    const long = lo < 5 ? both.map((s): P2 => [s * 1.66, s * reach]) : ([[-reach, reach]] as P2[])
    for (const [a, b] of long) parts.push(bar(a, b, lo, hi, x, 0.62))
    if (lo > 3)
      for (const s of both) {
        parts.push(corbel(x + 0.03, lo, s * (reach - 0.14)))
        if (lo < 5) parts.push(corbel(x + 0.03, lo, s * 1.78, 0xc3c2b6, 0.8))
      }
  }
  // Windows of the two upper storeys, white lines set in blue casements.
  const light = (s: number, w: number, y: number, h: number, lead: number) => {
    const x = -18.3
    parts.push(bar(s - w / 2, s + w / 2, y, y + h, x, 0.08, white))
    parts.push(bar(s - w / 2 + 0.022, s + w / 2 - 0.022, y + 0.022, y + h - 0.022, x + 0.012, 0.08))
    parts.push(
      bar(s - w / 2 + 0.085, s + w / 2 - 0.085, y + 0.085, y + h - 0.085, x + 0.02, 0.08, white),
    )
    parts.push(
      bar(s - w / 2 + 0.105, s + w / 2 - 0.105, y + 0.105, y + h - 0.105, x + 0.026, 0.08, dark),
    )
    for (let i = 1; i < lead; i++) {
      const q = s - w / 2 + 0.1 + ((w - 0.2) * i) / lead
      parts.push(bar(q - 0.008, q + 0.008, y + 0.1, y + h - 0.1, x + 0.032, 0.02, white))
    }
  }
  parts.push(bar(-0.72, 0.72, 5.8, 6.98, -18.31, 0.09))
  light(0.3, 0.6, 5.84, 1.04, 1)
  light(-0.3, 0.6, 5.84, 1.04, 2)
  parts.push(bar(-0.56, 0.56, 7.2, 7.96, -18.31, 0.09))
  light(0.24, 0.4, 7.27, 0.6, 1)
  light(-0.24, 0.4, 7.27, 0.6, 1)
  // Pale fascia below the clipped gable.
  parts.push(bar(-1.0, 1.0, 7.94, 8.1, -18.12, 0.3, board))
  // Barge boards. The upper pair stands out on the jetty, the lower one curls up
  // at the foot.
  const verge = (s: number, x: number, lo: number, hi: number) => {
    const n = 14,
      out: P2[] = [],
      back: P2[] = []
    for (let i = 0; i <= n; i++) {
      const y = lo + ((hi - lo) * i) / n
      const t = (main(y - 0.05) - main(y + 0.05)) / 0.1,
        l = Math.hypot(1, t)
      const q: P2 = [main(y) + 0.02, y]
      out.push(q)
      back.push([q[0] - 0.21 / l, q[1] - (0.21 * t) / l])
    }
    parts.push(
      cut(
        [...out, ...back.reverse()].map(([a, y]) => [s * a, y]),
        x,
        0.05,
        board,
      ),
    )
    return fuse(slab(x - 0.12, lo - 0.02, cz + s * (main(lo) - 0.14), 0.3, 0.2, 0.26, 0xbfc0b6))
  }
  for (const s of both) {
    parts.push(verge(s, -18.1, 5.5, 8.04))
    verge(s, s < 0 ? -18.46 : -18.1, 2.62, 5.62)
  }
  return fuse(...parts)
}

// Small raised capitals for the plaques.
const strokes: Record<string, [number, number, number, number][]> = {
  E: [
    [0, 0, 0, 1],
    [0, 1, 0.6, 1],
    [0, 0.5, 0.5, 0.5],
    [0, 0, 0.6, 0],
  ],
  N: [
    [0, 0, 0, 1],
    [0, 1, 0.65, 0],
    [0.65, 0, 0.65, 1],
  ],
  T: [
    [0, 1, 0.7, 1],
    [0.35, 0, 0.35, 1],
  ],
  R: [
    [0, 0, 0, 1],
    [0, 1, 0.55, 0.9],
    [0.55, 0.9, 0.55, 0.6],
    [0.55, 0.6, 0, 0.5],
    [0.15, 0.5, 0.6, 0],
  ],
  S: [
    [0.6, 1, 0, 0.95],
    [0, 0.95, 0, 0.55],
    [0, 0.55, 0.6, 0.45],
    [0.6, 0.45, 0.6, 0.05],
    [0.6, 0.05, 0, 0],
  ],
  O: [
    [0, 0, 0, 1],
    [0, 1, 0.65, 1],
    [0.65, 1, 0.65, 0],
    [0.65, 0, 0, 0],
  ],
  I: [[0.3, 0, 0.3, 1]],
}
function word(text: string) {
  const h = 0.078,
    step = 0.058,
    plain = text.replace('É', 'E')
  const out: T.BufferGeometry[] = []
  ;[...plain].forEach((letter, i) => {
    const at = (i - plain.length / 2) * step
    const lines = [...strokes[letter]]
    if (text[i] === 'É') lines.push([0.2, 1.12, 0.5, 1.3])
    for (const [a, b, c, d] of lines) {
      // Read from the avenue, right is north.
      const u = at + 0.045 * a * 1.1,
        U = at + 0.045 * c * 1.1,
        l = Math.hypot(U - u, h * (d - b)) + 0.008
      const g = new T.BoxGeometry(0.008, 0.0095, l)
      g.rotateX(Math.atan2(h * (d - b), U - u))
      out.push(painted(g.translate(-18.733, 2.823 + (h * (b + d)) / 2, cz - (u + U) / 2), 0x3b4448))
    }
  })
  return out
}

function flowers(main: Slope) {
  const parts: T.BufferGeometry[] = []
  storeys.forEach(({ x, lo, hi, post }, k) => {
    for (const s of both)
      parts.push(
        rosettes(
          (a, y) =>
            y > lo + 0.015 &&
            y < hi - 0.05 &&
            s * a > post + (k < 2 ? 0.1 : 0.02) &&
            s * a < main(y) - 0.36,
          s < 0 ? [-main(lo), -post, lo, hi] : [post, main(lo), lo, hi],
          x + 0.004,
          50 + k * 2 + (s > 0 ? 1 : 0),
        ),
      )
  })
  return fuse(...parts)
}

// The bay: three sides, two tiers, over the full height to the jetty.
const bay = { x: -18.35, half: 1.14, foot: -18.84, flank: 1.64 }
const tiers = [
  { lo: deck + 0.1, hi: 4.18, rows: [1.43, 2.32, 2.8, 3.68] },
  { lo: 4.39, hi: 5.46, rows: [4.92] },
]
function bayFrame() {
  const parts: T.BufferGeometry[] = []
  const x = bay.x
  for (const s of both) {
    // The corner post turns with the bay.
    const plan = new T.Shape()
    const q: P2[] = [
      [x, 0.9],
      [x, 1.14],
      [x - 0.1, 1.23],
      [x - 0.2, 1.12],
      [x - 0.09, 0.9],
    ]
    q.forEach(([a, b], i) => (i ? plan.lineTo(a, -s * b) : plan.moveTo(a, -s * b)))
    plan.closePath()
    const post = new T.ExtrudeGeometry(plan, { depth: 5.55 - 0.3, bevelEnabled: false })
    post.rotateX(-Math.PI / 2).translate(0, 0.3, cz)
    parts.push(painted(post, lit))
    // Side of the bay, drawn flat and turned into place.
    const a: V3 = [x - 0.1, 0, cz + s * 1.2],
      b: V3 = [bay.foot, 0, cz + s * bay.flank]
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]),
      turn = Math.atan2(b[0] - a[0], b[2] - a[2])
    const flat = (g: T.BufferGeometry) =>
      parts.push(g.rotateY(turn).translate((a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2))
    flat(slab(0, 0.3, 0, 0.1, tiers[0].lo - 0.3, long, lit))
    flat(slab(0, 4.18, 0, 0.12, 0.21, long, timber))
    flat(slab(0, 5.46, 0, 0.12, 0.1, long, timber))
    for (const e of both)
      flat(slab(0, 0.3, e * (long / 2 - 0.035), 0.1, 5.25, 0.07, e * s > 0 ? timber : lit))
    for (const { lo, hi, rows } of tiers) {
      for (const e of both) flat(slab(0, lo, e * (long / 2 - 0.082), 0.06, hi - lo, 0.024, white))
      for (const y of [lo, ...rows, hi - 0.03]) flat(slab(0, y, 0, 0.05, 0.03, long - 0.15, white))
    }
  }
  parts.push(bar(-0.92, 0.92, 0.3, tiers[0].lo, x, 0.12, lit))
  parts.push(bar(-0.92, 0.92, 4.18, 4.39, x + 0.02, 0.14))
  parts.push(bar(-1.2, 1.2, 5.46, 5.56, x + 0.02, 0.2))
  const line = (s: number, S: number, y: number, Y: number) =>
    parts.push(bar(s, S, y, Y, x - 0.01, 0.045, white))
  const upright = (s: number, y: number, Y: number) => line(s - 0.013, s + 0.013, y, Y)
  const across = (y: number, s: number, S: number) => line(s, S, y - 0.013, y + 0.013)
  for (const { lo, hi, rows } of tiers) {
    for (const s of both) {
      upright(s * 0.885, lo, hi)
      upright(s * 0.475, lo, hi)
      for (const y of rows) across(y, s < 0 ? -0.89 : 0.475, s < 0 ? -0.475 : 0.89)
    }
    across(lo + 0.013, -0.89, 0.89)
    across(hi - 0.013, -0.89, 0.89)
  }
  for (const y of [1.0, 1.28, 2.57, 3.82, 4.65, 5.13]) across(y, -0.475, 0.475)
  upright(0, 3.82, 4.18)
  // Panel with pale lettering in the upper light. The plate does not resolve it.
  parts.push(bar(-0.46, 0.46, 4.67, 5.11, x - 0.02, 0.03, 0x4b4a40))
  for (const [y, h] of [
    [4.96, 0.07],
    [4.77, 0.1],
  ])
    for (let i = 0; i < 9; i++) {
      const s = -0.36 + 0.09 * i
      parts.push(bar(s - 0.032, s + 0.03, y, y + h, x - 0.017, 0.004, i % 3 ? 0xb9b39b : 0xa8a38d))
    }
  return fuse(...parts)
}
function bayGlass() {
  const parts: T.BufferGeometry[] = []
  for (const { lo, hi } of tiers) {
    parts.push(
      pane(1.8, hi - lo, 0, lo, 0)
        .rotateY(Math.PI / 2)
        .translate(bay.x - 0.03, 0, cz),
    )
    for (const s of both) {
      const a = [bay.x - 0.1, cz + s * 1.2],
        b = [bay.foot, cz + s * bay.flank]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]) - 0.1
      const out = Math.atan2(-s * 0 + (b[1] - a[1]) * s, (a[0] - b[0]) * s)
      parts.push(
        pane(long, hi - lo, 0, lo, 0)
          .rotateY(out)
          .translate((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2),
      )
    }
  }
  // The broad windows of the wing, beside the front.
  for (const s of both)
    for (const [z, w] of [
      [5.42, 0.6],
      [4.68, 0.6],
      [3.96, 0.56],
    ])
      parts.push(
        pane(w, 1.66, 0, 0.99, 0)
          .rotateY(Math.PI / 2)
          .translate(-20.876, 0, cz + s * z),
      )
  return clear(parts)
}

// The room behind: boards, blue dado, cream wall, open to the jetty at the bay.
export const room = { back: -22.4, half: 3.42, ceiling: 2.76 }
function interior() {
  const { back, half, ceiling } = room
  const parts: T.BufferGeometry[] = []
  const long = wall - 0.16 - back,
    mid = (wall - 0.16 + back) / 2
  const roll = dice(77)
  for (let v = -half; v < half; v += 0.19) {
    const c = [0x43352a, 0x3b2f25, 0x49392b, 0x3f3227][Math.floor(roll() * 4)]
    // The boards run out into the bay between its posts.
    const out = Math.abs(v + 0.095) < 1.05 ? 0.58 : 0.02
    parts.push(slab(mid + out / 2, deck - 0.06, cz + v + 0.095, long + out, 0.06, 0.184, c))
  }
  const cream = 0x262c2e
  const panel = (g: (y: number, h: number, t: number, c: number) => T.BufferGeometry, top: number) => {
    parts.push(
      g(deck, 0.95, 0.05, 0x293a42),
      g(deck, 0.14, 0.075, 0x1f2b30),
      g(deck + 0.95, 0.06, 0.09, 0x36464c),
    )
    parts.push(g(deck + 1.01, top - deck - 1.01, 0.03, cream))
  }
  panel((y, h, t, c) => slab(back + t / 2, y, cz, t, h, 2 * half, c), 5.5)
  for (const s of both) {
    panel((y, h, t, c) => slab(mid, y, cz + s * (half - t / 2), long, h, t, c), ceiling)
    // Low ceilings beside the tall middle.
    parts.push(slab(mid, ceiling, cz + s * (half / 2 + 0.85), long, 0.06, half - 1.7, 0x4e4b46))
    parts.push(slab(mid, ceiling, cz + s * 1.72, long + 0.1, 0.2, 0.16, timber))
    parts.push(slab(mid, ceiling + 0.06, cz + s * 1.76, long + 0.1, 5.5 - ceiling, 0.08, cream))
    for (let i = 0; i < 5; i++)
      parts.push(
        slab(
          back + 0.4 + i * 0.68,
          ceiling - 0.09,
          cz + s * (half / 2 + 0.85),
          0.1,
          0.1,
          half - 1.75,
          0x6b5a47,
        ),
      )
    // Window in the end wall, seen from the door in the plate.
    parts.push(slab(back + 0.06, 1.35, cz + s * 2.55, 0.08, 1.16, 0.92, timber))
    for (const q of both)
      parts.push(slab(back + 0.085, 1.42, cz + s * 2.55 + q * 0.21, 0.07, 1.02, 0.36, 0x8c948a))
    // Door leaf folded back into the room, dark blue with a glazed head.
    const z = cz + s * (s > 0 ? 3.29 : 2.18)
    parts.push(slab(wall - 0.7, deck, z, 1.04, 1.6, 0.045, 0x24404e))
    parts.push(slab(wall - 0.7, deck + 0.12, z, 0.8, 0.62, 0.06, 0x1c323d))
    parts.push(slab(wall - 0.7, deck + 0.86, z, 0.8, 0.64, 0.055, 0x3c4a50))
  }
  parts.push(slab(mid, 5.46, cz, long + 0.6, 0.06, 3.5, 0x4e4b46))
  // A stand in the bay with lengths of striped cloth, one over another.
  parts.push(slab(-19.2, deck, cz + 0.1, 0.62, 0.6, 1.5, 0x5b4531))
  const stripes = [0x31446b, 0xd8cfc0, 0x9d3d3a, 0x2c6d8c, 0xe3dccb, 0x7c2f33, 0x25304a]
  for (let i = 0; i < 7; i++)
    parts.push(
      sheet(
        10,
        6,
        (u, v): V3 => {
          const e = 2 * v - 1
          return [
            -19.2 + 0.31 * Math.sign(e) * Math.pow(Math.abs(e), 0.4),
            deck +
              0.6 +
              i * 0.075 +
              0.036 * (1 + Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(e), 6)))) -
              0.036,
            cz + 0.1 + (0.5 - u) * (1.36 - 0.03 * (i % 3)),
          ]
        },
        stripes[i],
      ),
      slab(-19.2, deck + 0.6 + i * 0.075, cz + 0.1, 0.6, 0.066, 1.36 - 0.03 * (i % 3), stripes[i]),
    )
  // The pale curtain hangs in folds at one side of the middle light.
  parts.push(fold(-18.62, cz - 0.12, 0.13, deck + 1.05, 3.95, 0x8f9696, 3))
  // Lengths of cotton on the back wall.
  const cloths = [0x2a2126, 0x2b2b24, 0x1d2a35, 0x30393a, 0x202a2a, 0x282127]
  cloths.forEach((c, i) =>
    parts.push(fold(back + 0.16, cz + (i - 2.5) * 0.56, 0.5, deck + 0.3, 4.7, c, 6)),
  )
  return fuse(...parts)
}
function fold(x: number, z: number, w: number, lo: number, hi: number, paint: number, waves: number) {
  const c = new T.Color()
  return sheet(
    waves * 6,
    8,
    (u, v): V3 => {
      const a = u * waves * 2 * Math.PI
      return [
        x + 0.035 * Math.sin(a + 0.4 * Math.sin(v * 5)),
        lo + (hi - lo) * v,
        z + (0.5 - u) * w * (1 - 0.12 * v),
      ]
    },
    (px) =>
      c
        .setHex(paint)
        .multiplyScalar(0.86 + 3.2 * clamp(px - x + 0.035, 0, 0.07))
        .getHex(),
  )
}

// Terrace, steps and the wall fountain in front of the bay. The steps rise to the
// north door, as in the plate. The south half is hidden there and is inferred.
export const terrace = {
  front: -16.05,
  north: -4.6,
  south: 4.3,
  steps: [-1.65, -3.05] as P2,
  tread: 0.38,
}
const stone = 0xe9e4d6
function court() {
  const { front, north, south, steps, tread } = terrace
  const parts: T.BufferGeometry[] = []
  const deep = front - wall
  // Paving slabs with open joints.
  const nx = 4,
    nz = 13
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const w = (deep - 0.2) / nx,
        d = (south - north) / nz
      parts.push(
        slab(
          wall + (i + 0.5) * w,
          deck - 0.06,
          cz + north + (j + 0.5) * d,
          w - 0.008,
          0.06 + 0.002 * ((i * 3 + j) % 3),
          d - 0.008,
          [0xd9d2c1, 0xd3ccbb, 0xdfd8c8][(i * 5 + j * 2) % 3],
        ),
      )
    }
  parts.push(
    slab(
      wall + deep / 2 - 0.1,
      0,
      cz + (north + south) / 2,
      deep - 0.2,
      deck - 0.065,
      south - north,
      0xb9b2a2,
    ),
  )
  // Retaining wall and coping, left open at the steps.
  for (const [a, b] of [
    [north, steps[1]],
    [steps[0], -1.5],
    [1.5, south],
  ])
    parts.push(
      worn(front - 0.1, 0, cz + (a + b) / 2, 0.2, deck - 0.02, b - a, stone),
      worn(front - 0.1, deck - 0.02, cz + (a + b) / 2, 0.26, 0.07, b - a, 0xf1ede1, 0.02),
    )
  for (let i = 0; i < 3; i++)
    parts.push(
      worn(
        front + 0.2 + tread * (1.5 - i),
        0,
        cz + (steps[0] + steps[1]) / 2,
        tread + 0.05,
        (deck * (i + 1)) / 3.2,
        steps[0] - steps[1],
        stone,
      ),
      worn(
        front + 0.2 + tread * (1.5 - i) + 0.02,
        (deck * (i + 1)) / 3.2 - 0.03,
        cz + (steps[0] + steps[1]) / 2,
        tread + 0.06,
        0.035,
        steps[0] - steps[1] - (i ? 0.02 : -0.24),
        0xf1ede1,
      ),
    )
  // Cheek beside the fountain, pillar with a pot, then a parapet on two piers.
  parts.push(
    worn(front + 0.62, 0, cz + steps[0] + 0.12, 1.24, 0.46, 0.24, stone),
    worn(front + 0.63, 0.46, cz + steps[0] + 0.12, 1.3, 0.05, 0.29, 0xf1ede1),
  )
  parts.push(
    worn(front + 0.2, 0, cz + steps[1] - 0.24, 0.48, 1.13, 0.46, stone),
    worn(front + 0.2, 1.13, cz + steps[1] - 0.24, 0.54, 0.07, 0.52, 0xf1ede1),
  )
  const p = steps[1] - 0.5
  parts.push(worn(front, 0.9, cz + (p + north) / 2 - 0.1, 0.3, 0.18, p - north + 0.2, 0xf1ede1))
  for (const v of [p - 0.18, north + 0.12]) parts.push(worn(front, 0, cz + v, 0.24, 0.9, 0.3, stone))
  parts.push(worn(front, 0, cz + (p + north) / 2, 0.16, 0.62, Math.abs(north - p), 0xded7c6))
  return fuse(...parts)
}
function fountain() {
  const x = terrace.front
  const parts: T.BufferGeometry[] = []
  const cast = 0xf0ece0,
    pale = 0xf4f1e7
  // Back wall with sloping shoulders and a raised crest.
  const back: P2[] = [
    [-1.52, 0],
    [1.52, 0],
    [1.52, 0.6],
    [1.26, 0.86],
    [0.54, 0.86],
    [0.54, 1.2],
    [-0.54, 1.2],
    [-0.54, 0.86],
    [-1.26, 0.86],
    [-1.52, 0.6],
  ]
  parts.push(cut(back, x + 0.042, 0.25, (_x, y, z) => weathered(new T.Color(0xc9c2b0), y, z).getHex()))
  for (const [half, y, h] of [
    [1.51, 0, 0.4],
    [1.27, 0.405, 0.425],
  ])
    parts.push(worn(x - 0.02, y, cz, 0.14, h, 2 * half, cast, 0.008))
  // Coping along the outline.
  for (let i = 2; i < 9; i++) {
    const [a, y] = back[i],
      [b, Y] = back[i + 1]
    const l = Math.hypot(b - a, Y - y)
    const g = new T.BoxGeometry(0.34, 0.055, l + 0.05).rotateX(-Math.atan2(Y - y, b - a))
    parts.push(painted(g.translate(x - 0.08, (y + Y) / 2, cz + (a + b) / 2), pale))
  }
  // Two fluted tiers with a dark channel down the middle, below a square spout.
  for (const [half, h, d] of [
    [0.88, 0.34, 0.62],
    [0.74, 0.62, 0.34],
  ]) {
    parts.push(worn(x + 0.05 + d / 2, 0, cz, d, h - 0.03, 2 * half - 0.05, 0xd9d3c2))
    parts.push(worn(x + 0.05 + d / 2, h - 0.035, cz, d + 0.05, 0.04, 2 * half + 0.05, pale))
    for (let v = -half + 0.045; v < half; v += 0.09)
      if (Math.abs(v) > 0.1)
        parts.push(
          worn(
            x + 0.05 + d,
            h > 0.5 ? 0.32 : 0.02,
            cz + v,
            0.035,
            h > 0.5 ? 0.265 : 0.285,
            0.048,
            0xeee9db,
          ),
        )
    parts.push(worn(x + 0.058 + d, h > 0.5 ? 0.34 : 0, cz, 0.016, h > 0.5 ? 0.25 : 0.31, 0.12, 0x4b5350))
    parts.push(worn(x + 0.07 + d / 2, h + 0.004, cz, d + 0.06, 0.008, 0.12, 0x4b5350))
  }
  parts.push(
    worn(x + 0.17, 0.82, cz, 0.3, 0.32, 0.72, 0xd2cdb9),
    worn(x + 0.19, 1.1, cz, 0.36, 0.045, 0.78, pale),
  )
  parts.push(worn(x + 0.2, 0.62, cz, 0.1, 0.21, 0.13, 0x4b5350))
  // Shallow pool on the path, five sides.
  const rim = (r: number): P2[] => [
    [-1.3 + r, 0.55],
    [-1.3 + r, 1.0],
    [-0.75 + r * 0.6, 1.62 - r],
    [0.75 - r * 0.6, 1.62 - r],
    [1.3 - r, 1.0],
    [1.3 - r, 0.55],
  ]
  const plan = new T.Shape(rim(0).map(([s, d]) => new T.Vector2(x + d, -s)))
  const kerb = rim(0.16)
  plan.holes.push(new T.Path(kerb.map(([s, d]) => new T.Vector2(x + d, -s))))
  parts.push(
    painted(
      new T.ExtrudeGeometry(plan, { depth: 0.13, bevelEnabled: false })
        .rotateX(-Math.PI / 2)
        .translate(0, 0, cz),
      pale,
    ),
  )
  return fuse(...parts)
}
// Water in the pool, in the spout's channel and on each tier.
function springWater() {
  const x = terrace.front
  const r = 0.16
  const line: P2[] = [
    [-1.3 + r, 0.55],
    [-1.3 + r, 1.0],
    [-0.75 + r * 0.6, 1.62 - r],
    [0.75 - r * 0.6, 1.62 - r],
    [1.3 - r, 1.0],
    [1.3 - r, 0.55],
  ]
  const pool = new T.ShapeGeometry(new T.Shape(line.map(([s, d]) => new T.Vector2(x + d, -s))))
  const g = painted(pool.rotateX(-Math.PI / 2).translate(0, 0.085, cz), 0x59645c)
  g.name = 'glazed-water-spring'
  return g
}
export function front(main: Slope) {
  const whole = (key: string, make: () => T.BufferGeometry) =>
    relief('mulhouse-' + key, make, 0, 0, 0, 1, 1, 1, 0xffffff)
  whole('frame', () => frame(main))
  whole('rosettes', () => flowers(main))
  whole('bay', bayFrame)
  whole('bay-glass', bayGlass)
  whole('room', interior)
  whole('terrace', court)
  whole('spring', fountain)
  whole('spring-water', springWater)
  const { front: x, steps, north } = terrace
  for (const [a, s, y] of [
    [x + 0.2, steps[1] - 0.24, 1.2],
    [x, north + 0.12, 1.08],
  ]) {
    leaves('petunia', a, y - 0.05, cz + s, 0.6, 40 * s, 0.5)
  }
}
