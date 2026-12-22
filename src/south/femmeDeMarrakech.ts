// Céline Lepage's Femme de Marrakech, modelled in 1921, published by Arthur
// Goldscheider for the group La Stèle and shown at the fair in 1925. This is the
// edition in crackled white faience on a mottled blue foot, 75 cm high.
//
// The whole figure is one wrapped body, so it is drawn as one: an outline read
// off photographs of a bronze and of a faience cast, and over it the height of
// every fold. Front and back are both photographed, and the two sides lie
// between them. All numbers are pixels of the front view of the bronze, y down.
// Sources: research/sources/esplanade.json.
import * as T from 'three'
import { clamp, ease, fuse, painted } from '../southKit.ts'
import { cloud, mix } from './plumet.ts'

const unit = 0.75 / 1296,
  axis = 512,
  ground = 1392,
  foot = 1483
type P2 = readonly [number, number]
// A smooth curve through measured points, the first number rising.
function curve(points: readonly P2[]) {
  return (t: number) => {
    let i = 0
    while (i < points.length - 2 && t > points[i + 1][0]) i++
    const [a, b] = [points[i], points[i + 1]],
      w = b[0] - a[0],
      s = clamp((t - a[0]) / w)
    const slope = (k: number) => {
      const p = points[Math.max(0, k - 1)],
        q = points[Math.min(points.length - 1, k + 1)]
      return ((q[1] - p[1]) / (q[0] - p[0])) * w
    }
    const s2 = s * s,
      s3 = s2 * s
    return (
      (2 * s3 - 3 * s2 + 1) * a[1] +
      (s3 - 2 * s2 + s) * slope(i) +
      (3 * s2 - 2 * s3) * b[1] +
      (s3 - s2) * slope(i + 1)
    )
  }
}
const bell = (d: number, w: number) => Math.exp(-(d * d) / (w * w))
// Half the width from the front, and the depth as a share of it.
// Squared, so that the crown closes as a dome.
const square = curve(
  (
    [
      [186.5, 0],
      [193, 21],
      [203, 33],
      [217, 43.5],
      [242, 58],
      [267, 68],
      [292, 77],
      [342, 93],
      [392, 107],
      [442, 117],
      [517, 127],
      [617, 133.5],
      [717, 135],
      [792, 131.5],
      [892, 122.5],
      [992, 111],
      [1092, 95],
      [1192, 75],
      [1267, 56],
      [1317, 44],
      [1345, 43],
      [1392, 47],
    ] as P2[]
  ).map(([y, r]) => [y, r * r]),
)
const wide = (y: number) => Math.sqrt(Math.max(0, square(y)))
const deep = curve([
  [187, 0.86],
  [242, 0.78],
  [300, 0.7],
  [400, 0.62],
  [650, 0.56],
  [1000, 0.62],
  [1200, 0.76],
  [1310, 0.9],
  [1392, 0.95],
])
// Edges of the folds, as x for each y.
const faceLeft = curve([
    [262, 479],
    [276, 480],
    [292, 485],
    [315, 496],
    [336, 511],
  ]),
  faceRight = curve([
    [262, 554],
    [285, 553],
    [308, 546],
    [325, 531],
    [336, 514],
  ]),
  hand = curve([
    [338, 511],
    [344, 503],
    [352, 499],
    [370, 493],
    [400, 488],
    [440, 484],
    [475, 484],
  ]),
  shawl = curve([
    [400, 392],
    [415, 361],
    [425, 370],
    [450, 395],
    [470, 430],
    [482, 458],
  ]),
  pleatLeft = curve([
    [440, 481],
    [727, 482],
    [1010, 486],
    [1300, 492],
  ]),
  pleatMid = curve([
    [440, 483],
    [613, 496],
    [727, 512],
    [916, 519],
    [1105, 519],
    [1300, 512],
  ]),
  pleatRight = curve([
    [420, 489],
    [519, 501],
    [613, 524],
    [708, 547],
    [802, 560],
    [916, 566],
    [1105, 568],
    [1240, 558],
  ]),
  hemFront = curve([
    [462, 1312],
    [482, 1287],
    [498, 1262],
    [505, 1280],
    [513, 1303],
    [522, 1280],
    [530, 1262],
    [545, 1290],
    [562, 1306],
  ])

const inFace = (x: number, y: number) =>
  y > 261 && y < 337 ? Math.min(x - faceLeft(y), faceRight(y) - x, (y - 261) * 1.2) : -9
// The face lies deep under the veil. Heights from the veil's own surface.
function face(x: number, y: number) {
  const m = 514.5 - (y - 300) * 0.02
  const d = Math.abs(x - m)
  let h = -9.5
  // Cheeks and forehead turn away to the sides, the chin comes forward.
  h -= 0.0042 * d * d
  h += 3.4 * bell(y - 326, 8) * bell(d, 13) + 1.5 * bell(y - 300, 13) * bell(d - 17, 9)
  // Eyes: hollow sockets with a full closed lid in each.
  const e = Math.hypot((d - 20.5) / 12.5, (y - 273.5) / 8.5)
  h -= 5.4 * bell(e, 0.95)
  const lid = Math.hypot((d - 20.5) / 10.5, (y - 274.5) / 6.8)
  h += 3.9 * clamp(1 - lid * lid) ** 0.8
  // A straight ridge of a nose, broad at the wings and cut off square below.
  const down = clamp((y - 264) / 36),
    wing = mix1(4.6, 11.5, down ** 2.2)
  const under = 1 - ease(299.5, 303.5, y + 0.03 * d * d)
  h += (4.5 + 8.5 * down) * (1 - ease(wing * 0.35, wing, d)) * under
  h += 1.8 * bell(d - 9.2, 2.6) * bell(y - 297, 3.6)
  h -= 1.4 * bell(d - 5, 2.2) * bell(y - 302, 1.6)
  // Lips, with a cut between them.
  const w = clamp(1 - (d / 11.8) ** 2)
  h +=
    3.6 * Math.sqrt(w) * bell(y - (313.6 + 0.012 * d * d), 3.4) +
    3.9 * Math.sqrt(w) * bell(y - 321.2, 3.3)
  h -= 3.6 * Math.sqrt(w) * bell(y - (317.4 - 0.008 * d * d), 1.15)
  h -= 1.5 * bell(d, 2.1) * bell(y - 307.5, 3.2)
  h -= 1.6 * bell(d, 9) * bell(y - 326.2, 1.7)
  return h
}
const mix1 = (a: number, b: number, t: number) => a + (b - a) * t

function front(x: number, y: number) {
  let h = 0
  // The forehead band, full and round, with a crease down each temple.
  if (y < 300) {
    const top = ease(205, 238, y) * (1 - ease(262, 300, y))
    h += 5 * top * (1 - ease(26, 40, Math.abs(x - 512)))
    h -= 4 * ease(222, 250, y) * (1 - ease(270, 300, y)) * (bell(x - 471, 4.5) + bell(x - 556, 4.5))
  }
  // The veil from the left temple, one long fold that dies in the slit.
  if (y > 230 && y < 450) {
    const line = 469 + (y - 245) * 0.105
    h +=
      3 *
      ease(240, 290, y) *
      (1 - ease(380, 440, y)) *
      (1 - ease(-2, 13, x - line)) *
      ease(-46, -6, x - line)
  }
  // The rolled edge on the right, from the temple to under the chin.
  if (y > 262 && y < 352) {
    const edge = y < 336 ? faceRight(y) : 514 - (y - 336)
    const out = x - edge
    h += 3.6 * bell(out - 5, 5.5) * ease(272, 300, y) * (1 - ease(338, 350, y)) * ease(503, 514, x)
    h -=
      2.2 * bell(out - 15 + clamp((y - 318) / 20) * 5, 3.4) * ease(280, 305, y) * (1 - ease(334, 346, y))
  }
  // The raised hand in its cloth stands before the veil, with a dark slit beside it.
  if (y > 336 && y < 560) {
    const out = x - hand(Math.min(y, 475))
    const on = y < 475 ? 1 : 1 - ease(475, 560, y)
    const nail = 1 - (1 - ease(337, 352, y)) * ease(8, 24, Math.abs(x - 512))
    h +=
      on *
      nail *
      ease(338, 350, y) *
      8 *
      ease(-1.5, 5, out) *
      (1 - ease(12, mix1(17, 130, ease(338, 480, y)), out))
    h -= 11 * bell(out + 5.5, 4.6) * ease(366, 382, y) * (1 - ease(418, 462, y))
  }
  // The shawl drawn over the left arm lies on top of the veil.
  if (x < 486 && y > 340 && y < 480) {
    const out = y - shawl(x)
    h +=
      5.5 *
      ease(-1.5, 5, out) *
      (1 - ease(8, 66, out)) *
      (1 - ease(462, 482, x)) *
      (1 - ease(452, 480, y))
    h -= 2.6 * bell(out + 4, 4) * (1 - ease(466, 482, x))
  }
  // Three pleats fall from the hand to the hem.
  if (y > 420) {
    const on = ease(430, 520, y),
      [a, b, c] = [pleatLeft(y), pleatMid(y), pleatRight(y)]
    h -=
      on *
      (3.4 * bell(x - a, 3.2) +
        2.8 * bell(x - b, 3.4) +
        3.4 * bell(x - c, 3.6) * (1 - ease(1190, 1240, y)))
    h += on * 2.6 * (bell(x - a - 7, 5) + bell(x - b - 7, 6) * 0.9)
    h += on * 2.8 * bell(x - c + 8, 6) * (1 - ease(1190, 1240, y))
    h -= 1.4 * ease(700, 900, y) * bell(x - mix1(b, c, 0.55), 3)
  }
  return h
}

// The back, read in the photograph of the faience cast: loops of the shawl
// hang from both shoulders, and the point of the hood lies on them. `t` is the
// place across the back from -1 to 1, seen from behind.
const spread = curve([
  [330, 0.36],
  [645, 0.6],
  [806, 0.72],
  [952, 0.84],
  [1060, 0.95],
])
const loops: [at: number, size: number][] = [
  [555, 3.6],
  [645, 5],
  [728, 3],
  [806, 5.2],
  [880, 3],
  [952, 4.4],
  [1056, 1.8],
]
function back(t: number, y: number) {
  if (y < 255) return 0
  const u = Math.abs(t - 0.06)
  // The bottom of the loop that passes through this point.
  let [low, high] = [y, y + 500]
  for (let k = 0; k < 14; k++) {
    const mid = (low + high) / 2
    if (mid - 236 * (u / spread(clamp(mid, 330, 1060))) ** 2.5 > y) high = mid
    else low = mid
  }
  let h = 0
  // Above a loop the cloth sinks away, below it the edge is short.
  for (const [at, size] of loops) {
    const d = low - at
    h += size * (d < 0 ? Math.exp(d / 30) : bell(d, 13))
  }
  const tip = 512 - 24 * clamp(Math.abs(t + 0.02) * 1.2)
  const hood = 1 - ease(-18, 14, low - tip)
  h = mix1(h, 5.5 + 1.2 * Math.cos(t * 26) * ease(300, 420, y), hood * ease(260, 380, y))
  h -= 3.5 * bell(low - tip - 8, 10) * ease(330, 400, y)
  return h * ease(255, 400, y) * (1 - 0.8 * ease(0.8, 1, Math.abs(t)))
}

function skin() {
  const turn: number[] = []
  // Close columns over the face, wider ones round the back.
  for (let k = 0; k < 74; k++) turn.push(-36 + (72 * k) / 74)
  for (let k = 0; k <= 116; k++) turn.push(36 + (288 * k) / 116)
  const rows: number[] = []
  const run = (a: number, b: number, n: number) => {
    for (let k = 0; k < n; k++) rows.push(a + ((b - a) * k) / n)
  }
  for (let k = 0; k < 16; k++) rows.push(186.5 + 30.5 * (1 - Math.cos((k / 16) * Math.PI * 0.5)))
  run(217, 256, 16)
  run(256, 268, 14)
  run(268, 352, 66)
  run(352, 480, 44)
  run(480, 1080, 110)
  run(1080, 1240, 20)
  run(1240, 1316, 34)
  run(1316, ground, 10)
  rows.push(ground)
  const w = turn.length
  const at = new Float32Array(w * rows.length * 3),
    paint = new Uint8Array(w * rows.length * 4)
  const tone = new T.Color()
  const flat = (y: number, a: number): V => {
    const r = wide(y),
      d = r * deep(y),
      c = Math.cos(a)
    // The front is flatter than an ellipse, as the two arms fill it out.
    const z = c * (c > 0 ? 1 + 0.2 * ease(345, 520, y) * (1 - c * c) : 1) * d
    return [r * Math.sin(a), z]
  }
  type V = [number, number]
  const count = w * rows.length
  const rise = new Float32Array(count),
    flesh = new Float32Array(count),
    legs = new Float32Array(count)
  rows.forEach((y, j) =>
    turn.forEach((deg, i) => {
      const a = (deg * Math.PI) / 180,
        c = Math.cos(a)
      const [px] = flat(y, a)
      const x = axis + px
      const f = ease(-0.05, 0.3, c)
      let h = 0
      if (f > 0) h += f * front(x, y)
      if (f < 1) h += (1 - f) * back(-px / Math.max(1, wide(y)), y)
      const inside = c > 0 ? inFace(x, y) : -9
      const open = ease(-1.5, 2.4, inside)
      if (open) h = mix1(h, face(x, y), open)
      // The hem, and bare ankles under it. Straight at the back.
      const hem = c > 0 ? mix1(1312, hemFront(clamp(x, 462, 562)), ease(0, 0.4, c)) : 1312
      const bare = ease(-1, 1.5, y - hem)
      if (bare) {
        h = mix1(h, -3.2, bare)
        h -= 5 * bare * bell(x - 512, 5)
        h -= 9 * bell(x - 513, 7) * bell(y - 1292, 10) * (c > 0 ? 1 : 0)
      }
      const k = j * w + i
      rise[k] = h
      flesh[k] = open
      legs[k] = bare
    }),
  )
  // A fold that runs across the grid would come out as a saw. One pass of a
  // small filter takes that away.
  const calm = (v: Float32Array) => {
    const o = new Float32Array(count),
      last = rows.length - 1
    for (let j = 0; j <= last; j++)
      for (let i = 0; i < w; i++) {
        // The first and the last column are the same line.
        const l = i ? i - 1 : w - 2,
          r = i < w - 1 ? i + 1 : 1
        let sum = 0
        for (const [q, m] of [
          [Math.max(0, j - 1), 1],
          [j, 2],
          [Math.min(last, j + 1), 1],
        ])
          sum += m * (v[q * w + l] + 2 * v[q * w + i] + v[q * w + r])
        o[j * w + i] = sum / 16
      }
    return o
  }
  const height = calm(rise),
    open = calm(flesh),
    bared = calm(legs)
  rows.forEach((y, j) =>
    turn.forEach((deg, i) => {
      const a = (deg * Math.PI) / 180,
        n = j * w + i,
        h = height[n]
      const [px, pz] = flat(y, a)
      const e = 1e-3,
        [x1, z1] = flat(y, a + e),
        [x0, z0] = flat(y, a - e)
      const len = Math.hypot(x1 - x0, z1 - z0) || 1
      // Along the normal in plan. Over the crown this fades out.
      const crown = ease(187, 215, y)
      at.set(
        [
          (px - ((z1 - z0) / len) * h * crown) * unit,
          (foot - y) * unit,
          (pz + ((x1 - x0) / len) * h * crown) * unit,
        ],
        n * 3,
      )
      // White glaze, thin and warm in the grooves. Face and feet are left cream,
      // with a grey wash in the hollows of the eyes, nose and mouth.
      let hex = mix(0xf0ebe2, 0xe3cfae, clamp(-h / 9) * 0.8)
      hex = mix(hex, mix(0xe9cf9b, 0x7d6a55, clamp((-h - 9.5) / 7)), ease(0.25, 0.6, open[n]))
      hex = mix(hex, mix(0xe6cb96, 0xb58f58, clamp((-h - 3.4) / 10)), ease(0.3, 0.7, bared[n]))
      tone.setHex(hex)
      paint.set([tone.r * 255, tone.g * 255, tone.b * 255, 255], n * 4)
    }),
  )
  const index: number[] = []
  for (let j = 0; j + 1 < rows.length; j++)
    for (let i = 0; i + 1 < w; i++) {
      const p = j * w + i
      index.push(p, p + w, p + 1, p + 1, p + w, p + w + 1)
    }
  return sheet(at, paint, index, w)
}
function sheet(at: Float32Array, paint: Uint8Array, index: number[], closed = 0) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(at, 3))
  g.setAttribute('color', new T.BufferAttribute(paint, 4, true))
  g.setIndex(index)
  g.computeVertexNormals()
  // The first and the last column are one line.
  const n = g.attributes.normal
  if (closed)
    for (let k = 0; k < n.count; k += closed) {
      const v = new T.Vector3().fromBufferAttribute(n, k)
      v.add(new T.Vector3().fromBufferAttribute(n, k + closed - 1)).normalize()
      n.setXYZ(k, v.x, v.y, v.z)
      n.setXYZ(k + closed - 1, v.x, v.y, v.z)
    }
  return painted(g)
}

// Both feet, side by side: the instep runs down to ten toes on a curved line.
function feet() {
  const n = 88,
    m = 56
  const at = new Float32Array((n + 1) * (m + 1) * 3),
    paint = new Uint8Array((n + 1) * (m + 1) * 4)
  const tone = new T.Color()
  const width = curve([
    [-44, 30],
    [-20, 43],
    [20, 45],
    [60, 56],
    [95, 67],
    [126, 68],
  ])
  const top = curve([
    [-44, 52],
    [10, 66],
    [34, 55],
    [60, 36],
    [90, 21],
    [112, 14],
    [126, 11],
  ])
  const toes = [0.18, 0.44, 0.62, 0.78, 0.93]
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const s = (i / n) * 2 - 1,
        u = Math.abs(s)
      const reach = 126 - 40 * u * u
      const v = j / m,
        z = -44 + (reach + 44) * v
      const x = s * width(z)
      const edge =
        Math.sqrt(clamp(1 - u ** 3.2)) *
        Math.sqrt(clamp(1 - clamp((0.22 - v) / 0.22) ** 2.4)) *
        Math.sqrt(clamp(1 - clamp((v - 0.93) / 0.07) ** 2))
      let h = top(z) * edge
      h -= 7 * bell(x, 3.4) * ease(-10, 30, z)
      const on = ease(0.74, 0.86, v)
      // Rounded toes: high along the middle of each, low between two.
      const near = Math.min(...toes.map((t, k) => Math.abs(u - t) / (k ? 0.085 : 0.17)))
      h += on * edge * (3.2 * Math.sqrt(clamp(1 - near * near)) - 3.4)
      const k = (j * (n + 1) + i) * 3
      at.set([x * unit, (foot - ground + Math.max(0, h)) * unit, z * unit], k)
      tone.setHex(mix(0xe8cd99, 0xb38a52, clamp(on * (near - 0.55) * 1.4 + 0.7 * bell(x, 3.4))))
      paint.set([tone.r * 255, tone.g * 255, tone.b * 255, 255], (k / 3) * 4)
    }
  const index: number[] = []
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const p = j * (n + 1) + i
      index.push(p, p + n + 1, p + 1, p + 1, p + n + 1, p + n + 2)
    }
  return sheet(at, paint, index)
}

// The square foot, thrown by hand: soft edges, and a running glaze in blues,
// turquoise and violet over cream.
function plinth() {
  const s = 183,
    h = foot - ground
  const g = new T.BoxGeometry(2 * s, h, 2 * s, 44, 8, 44)
  const p = g.attributes.position
  const v = new T.Vector3(),
    core = new T.Vector3()
  for (let k = 0; k < p.count; k++) {
    v.fromBufferAttribute(p, k)
    const r = 9
    core.set(clamp(v.x, -s + r, s - r), clamp(v.y, -h / 2, h / 2 - r), clamp(v.z, -s + r, s - r))
    v.sub(core)
    if (v.length() > 1e-6) v.setLength(Math.min(r, v.length() > r ? r : v.length()))
    v.add(core)
    const swell = 1.6 * (cloud(v.x * 0.03 + 7, v.z * 0.03) - 0.5)
    p.setXYZ(k, v.x * unit, (v.y + h / 2 + (v.y > 0 ? swell : 0)) * unit, v.z * unit)
  }
  g.computeVertexNormals()
  const q = 1 / unit
  return painted(g, (x, y, z) => {
    const [a, b] = [(x + 0.6 * y) * q * 0.036, (z - 0.8 * y) * q * 0.036]
    const one = cloud(a, b),
      two = cloud(a * 1.9 + 40, b * 1.9),
      three = cloud(a * 1.3 + 90, b * 1.3 + 20)
    let hex = mix(0x4a7f98, 0x74b0b4, clamp((one - 0.35) * 3))
    hex = mix(hex, 0x3c5a82, clamp((two - 0.58) * 6))
    hex = mix(hex, 0xa596b0, clamp((three - 0.6) * 5) * 0.7)
    return mix(hex, 0xdfe0c4, clamp((0.36 - two) * 7) * 0.8)
  })
}

// Metres, standing on y 0 and facing +z.
export function femmeDeMarrakech() {
  const g = fuse(skin(), feet(), plinth())
  g.name = 'glazed faience'
  return g
}
