import { Path, Shape } from 'three'
import { Finish, Mass } from './mass.ts'

// The Eiffel Tower as it stood in 1925, from plate 2 of Eiffel's own "La Tour
// Eiffel en 1900" (floors, arcade, summit), his text on the ironwork, and the
// table of 29 panels in Weidman and Pinelis, C. R. Mécanique 332 (2004). Their
// angles lie in the plane of a face, so an edge runs in by 1/sqrt(tan² - 1).
// See research/reviews/eiffel.md.

type P = [number, number, number]

// Height of each joint above the ground and half the width of the tower there.
const edge = [
  [3.35, 58.2],
  [6.35, 56.68],
  [17.35, 51.15],
  [28.35, 45.62],
  [39.35, 40.09],
  [50.35, 34.56],
  [57.35, 31.54],
  [68.35, 27.84],
  [79.35, 24.66],
  [90.35, 21.79],
  [100.55, 19.35],
  [110.55, 17.0],
  [115.45, 15.85],
  [126.75, 14.34],
  [137.45, 12.9],
  [148.05, 11.8],
  [158.55, 10.8],
  [169.05, 10.0],
  [179.05, 9.25],
  [189.05, 8.7],
  [198.65, 8.23],
  [207.74, 7.79],
  [216.34, 7.37],
  [224.47, 6.97],
  [232.17, 6.6],
  [239.45, 6.24],
  [246.34, 5.9],
  [252.86, 5.59],
  [259.02, 5.29],
  [264.85, 5.0],
  [276.13, 5.0],
]
const levels = edge.map(([h]) => h)
const half = (h: number) => {
  let i = 1
  while (i < edge.length - 1 && edge[i][0] < h) i++
  const [a, u] = edge[i - 1],
    [b, v] = edge[i]
  return u + ((v - u) * (h - a)) / (b - a)
}
const mix = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t))
// Each pier is a square box, 15 m wide up to the first floor and 10.41 m at
// the second. Above it the inner posts of two piers close up on the axis.
const pier = (h: number) => mix(15, 10.41, (h - 57.35) / 58.1)
const inner = (h: number) => (h <= 115.45 ? half(h) - pier(h) : mix(5.44, 0.4, (h - 115.45) / 78))

// The paint of 1907 to 1954 was a yellow brown.
const iron = 0x75603f,
  shade = 0x4f412d,
  pane = 0x3a3f40,
  zinc = 0x6d6a60,
  masonry = 0xc9bda5

// A flat bar. `out` is the way its thin side faces.
function bar(m: Mass, a: P, b: P, wide: number, deep = wide * 0.6, out: P = [0, 0, 1], tint = iron) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  let s = [d[1] * out[2] - d[2] * out[1], d[2] * out[0] - d[0] * out[2], d[0] * out[1] - d[1] * out[0]]
  const l = Math.hypot(...s) || 1
  s = s.map((k) => (k * wide) / 2 / l)
  const t = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]]
  const n = Math.hypot(...t) || 1
  const e = t.map((k) => (k * deep) / 2 / n)
  const at = (p: P, i: number, j: number): P => [
    p[0] + s[0] * i + e[0] * j,
    p[1] + s[1] * i + e[1] * j,
    p[2] + s[2] * i + e[2] * j,
  ]
  for (const [i, j, k, q] of [
    [-1, 1, 1, 1],
    [1, 1, 1, -1],
    [1, -1, -1, -1],
    [-1, -1, -1, 1],
  ])
    m.quad(at(a, i, j), at(b, i, j), at(b, k, q), at(a, k, q), tint, Finish.iron)
}

// A point on one face of the tower, `back` metres behind it.
const on = (u: number, h: number, back = 0): P => [u, h, half(h) - back]
const sides = [0, 90, 180, 270]

// One braced bay between two posts, `u` and `v` across at its foot and head.
function brace(m: Mass, h: number, H: number, u: number[], v: number[], back: number[], wide: number) {
  bar(m, on(u[0], h, back[0]), on(v[1], H, back[1]), wide)
  bar(m, on(u[1], h, back[0]), on(v[0], H, back[1]), wide)
}

function piers(m: Mass) {
  const top = levels.indexOf(115.45)
  for (const s of [-1, 1]) {
    for (let i = 1; i <= top; i++) {
      const h = levels[i - 1],
        H = levels[i]
      const a = half(h),
        A = half(H),
        l = pier(h),
        L = pier(H)
      // Corner posts are plated boxes. The three others follow the pier.
      if (s > 0) bar(m, [a, h, a], [A, H, A], 1.25, 1.25, [1, 0, -1])
      bar(m, [s * (a - l), h, a], [s * (A - L), H, A], 1.05, 1.05)
      if (s > 0) bar(m, [a - l, h, a - l], [A - L, H, A - L], 1.05, 1.05)
      if (i === 1) continue
      for (const back of [0, 1]) {
        const u = [s * (a - l), s * a],
          v = [s * (A - L), s * A],
          b = [back * l, back * L]
        // Above the second gallery a frieze hides the bracing.
        if (H !== 57.35) brace(m, h, H, u, v, b, 0.95)
        bar(m, on(v[0], H, b[1]), on(v[1], H, b[1]), 1.1, 0.8)
        const mid = (h + H) / 2,
          c = half(mid),
          p = pier(mid)
        if (H < 101) {
          bar(m, on(s * (c - p), mid, back * p), on(s * c, mid, back * p), 0.55)
          bar(m, on(s * (a - l / 2), h, b[0]), on(s * (A - L / 2), H, b[1]), 0.55)
        }
      }
      // Cross ties within the pier and the lift track up its middle.
      if (s > 0) {
        bar(m, [a - l, h, a], [a, h, a - l], 0.6, 0.6, [0, 1, 0], shade)
        bar(m, [a, h, a], [a - l, h, a - l], 0.6, 0.6, [0, 1, 0], shade)
        for (const t of [0.38, 0.62]) {
          const q = a - l * t,
            Q = A - L * t
          bar(m, [q, h, a - l * (1 - t)], [Q, H, A - L * (1 - t)], 0.7, 1.5, [1, 0, -1], shade)
        }
      }
    }
  }
}

// Lattice between two heights: posts and crosses in equal bays.
function lattice(
  m: Mass,
  h: number,
  H: number,
  span: (h: number) => [number, number],
  bays: number,
  back: number,
  wide: number,
  posts = 0,
) {
  const [a, b] = span(h),
    [A, B] = span(H)
  const u = (t: number, k: number) => (k ? mix(A, B, t) : mix(a, b, t))
  for (let i = 0; i < bays; i++) {
    const s = i / bays,
      t = (i + 1) / bays
    brace(m, h, H, [u(s, 0), u(t, 0)], [u(s, 1), u(t, 1)], [back, back], wide)
    if (posts) bar(m, on(u(t, 0), h, back), on(u(t, 1), H, back), posts)
  }
  bar(m, on(a, h, back), on(b, h, back), 0.9, 0.7)
  bar(m, on(A, H, back), on(B, H, back), 0.7, 0.6)
}

// The four great arches carry nothing. 74 m across, in the plane of the face,
// they spring from the piers and touch the first girder at the crown.
function arch(m: Mass) {
  const r = 37,
    R = 40.4,
    centre = 2.9
  const n = 44
  const reach = Math.PI * 0.492
  const p = (i: number, q: number, back = 0) => {
    const a = -reach + (2 * reach * i) / n
    return on(Math.sin(a) * q, centre + Math.cos(a) * q, back)
  }
  for (let i = 0; i < n; i++) {
    for (const back of [0, 4.6]) {
      bar(m, p(i, r, back), p(i + 1, r, back), 0.6, 0.6)
      bar(m, p(i, R, back), p(i + 1, R, back), 0.6, 0.6)
      bar(m, p(i, r, back), p(i, R, back), 0.75, 0.4)
    }
    // Pierced plates between the ribs, and the soffit seen from below.
    const a = p(i + 0.22, r + 0.7),
      b = p(i + 0.78, r + 0.7)
    bar(m, a, b, 0.5, 0.2)
    bar(m, p(i + 0.5, r), p(i + 0.5, r + 1.9), 0.9, 0.2)
    bar(m, p(i, r), p(i, r, 4.6), 0.5, 0.5, [0, 1, 0], shade)
    bar(m, p(i, r + 0.2), p(i + 1, r + 0.2, 4.6), 0.3, 0.3, [0, 1, 0], shade)
    bar(m, p(i + 1, r + 0.2), p(i, r + 0.2, 4.6), 0.3, 0.3, [0, 1, 0], shade)
  }
  // Arched openings fill the corner between the arch and the pier.
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const a = 0.27 + i * 0.066
      const x = Math.sin(a) * R,
        y = centre + Math.cos(a) * R
      const limit = Math.min(
        (42.9 - y) / Math.cos(a),
        (half(y) - pier(y) - x) / (Math.sin(a) + 0.5 * Math.cos(a)),
      )
      if (limit < 0.8) continue
      bar(m, on(s * x, y), on(s * (x + Math.sin(a) * limit), y + Math.cos(a) * limit), 0.7, 0.4)
      const e = a + 0.033,
        q = R + limit * 0.86
      bar(
        m,
        on(s * Math.sin(a) * q, centre + Math.cos(a) * q),
        on(s * Math.sin(e + 0.033) * q, centre + Math.cos(e + 0.033) * q),
        1,
        0.4,
      )
    }
}

// Nine bays of 7.76 m along each side, each a dome-headed arch over a pair of
// smaller ones. The arcade of 1889 came down in 1937.
function arcade(m: Mass) {
  const pitch = 7.76,
    face = 35.35
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * pitch
    const bay = new Shape()
    bay.moveTo(-pitch / 2, 0)
    bay.lineTo(pitch / 2, 0)
    bay.lineTo(pitch / 2, 4.9)
    bay.absarc(0, 4.9, 3.75, 0, Math.PI, false)
    bay.lineTo(-pitch / 2, 4.9)
    bay.closePath()
    for (const s of [-1, 1]) {
      const hole = new Path(),
        c = s * 1.72
      hole.moveTo(c - 1.42, 1.15)
      hole.lineTo(c + 1.42, 1.15)
      hole.lineTo(c + 1.42, 4)
      hole.absarc(c, 4, 1.42, 0, Math.PI, false)
      hole.closePath()
      bay.holes.push(hole)
    }
    m.at(x, 56.4, 0, 0, () => {
      m.slab(bay, face - 0.35, 0.5, iron, Finish.iron, 6)
      // The shell at the crown and a mast at every pier.
      m.box(0, 8.2, face - 0.1, 1.5, 1.1, 0.8, iron, Finish.iron, Finish.iron)
      m.turned(
        0,
        face - 0.1,
        [
          [0.75, 9.3],
          [0.62, 9.9],
          [0.05, 10.3],
        ],
        6,
        iron,
        Finish.iron,
      )
      m.box(pitch / 2, 0, face, 1.1, 5.2, 0.9, iron, Finish.iron, Finish.iron)
      bar(m, [pitch / 2, 5.2, face], [pitch / 2, 12.4, face], 0.18, 0.18)
      // The gallery roof behind.
      m.quad(
        [-pitch / 2, 6.6, face - 0.6],
        [pitch / 2, 6.6, face - 0.6],
        [pitch / 2, 7.4, face - 4.4],
        [-pitch / 2, 7.4, face - 4.4],
        zinc,
        Finish.lead,
      )
      m.quad(
        [-pitch / 2, 6.55, face - 4.4],
        [pitch / 2, 6.55, face - 4.4],
        [pitch / 2, 6.55, face - 0.6],
        [-pitch / 2, 6.55, face - 0.6],
        shade,
        Finish.iron,
      )
    })
  }
}

function firstFloor(m: Mass) {
  const deck = 56.4
  // The frieze stands on the girder and leans out under the gallery.
  const w = 34.7,
    W = 35.35
  m.quad([-w, 50.6, w], [w, 50.6, w], [w, 53, w], [-w, 53, w], iron, Finish.iron)
  m.quad([-w, 53, w], [w, 53, w], [W, deck, W], [-W, deck, W], shade, Finish.iron)
  for (let i = 0; i <= 18; i++) {
    const x = (i - 9) * 3.86
    bar(m, [x, 50.6, w + 0.2], [x, deck, W + 0.3], 0.55, 0.7)
  }
  for (const [h, z] of [
    [50.5, w + 0.25],
    [52.9, w + 0.25],
    [deck - 0.1, W + 0.5],
  ])
    bar(m, [-z, h, z], [z, h, z], 0.55, 0.7)
  // Four glazed restaurants between the piers.
  m.box(0, 57.6, 25.4, 24, 5.6, 11, pane, Finish.window, Finish.lead)
  m.roof(0, 63.2, 25.4, 25, 3.2, 12, 3, zinc, Finish.lead)
  arcade(m)
}

// An octagonal ring: a square of half width w with its corners cut by c.
function octagon(w: number, c: number): [number, number][] {
  return [
    [w - c, w],
    [w, w - c],
    [w, c - w],
    [w - c, -w],
    [c - w, -w],
    [-w, c - w],
    [-w, w - c],
    [c - w, w],
  ]
}
function skirt(
  m: Mass,
  w: number,
  c: number,
  y: number,
  W: number,
  C: number,
  Y: number,
  tint: number,
  finish = Finish.iron,
) {
  const a = octagon(w, c),
    b = octagon(W, C)
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    m.quad(
      [a[i][0], y, a[i][1]],
      [a[j][0], y, a[j][1]],
      [b[j][0], Y, b[j][1]],
      [b[i][0], Y, b[i][1]],
      tint,
      finish,
    )
  }
}
function deck(m: Mass, w: number, c: number, y: number, thick: number, tint: number) {
  skirt(m, w, c, y - thick, w, c, y, tint)
  const o = octagon(w, c)
  for (const [Y, up] of [
    [y, true],
    [y - thick, false],
  ] as const)
    for (const [i, j, k, l] of [
      [7, 0, 1, 6],
      [6, 1, 2, 5],
      [5, 2, 3, 4],
    ]) {
      const q = [i, j, k, l].map((n): P => [o[n][0], Y, o[n][1]])
      if (up) m.quad(q[0], q[1], q[2], q[3], tint, Finish.iron)
      else m.quad(q[3], q[2], q[1], q[0], shade, Finish.iron)
    }
}
function rail(m: Mass, w: number, c: number, y: number, high: number) {
  const o = octagon(w, c)
  for (let i = 0; i < 8; i++) {
    const [x, z] = o[i],
      [X, Z] = o[(i + 1) % 8]
    bar(m, [x, y + high, z], [X, y + high, Z], 0.16, 0.16, [0, 1, 0])
    bar(m, [x, y + high / 2, z], [X, y + high / 2, Z], 0.45, 0.06, [Z - z, 0, x - X])
  }
}

function secondFloor(m: Mass) {
  const y = 115.73
  skirt(m, 17.2, 0.2, 111.4, 17.9, 1, 113.4, iron)
  skirt(m, 17.9, 1, 113.4, 20.4, 3.4, y - 0.5, shade)
  deck(m, 20.5, 3.4, y, 0.5, iron)
  rail(m, 20.3, 3.4, y, 1.2)
  deck(m, 16.7, 1.2, y + 3.4, 0.35, iron)
  rail(m, 16.6, 1.2, y + 3.4, 1.1)
  m.box(0, y, 0, 16, 7.4, 16, shade, Finish.window, Finish.lead)
}

function shaft(m: Mass) {
  const from = levels.indexOf(115.45)
  for (let i = from + 1; i < levels.length; i++) {
    const h = levels[i - 1],
      H = levels[i]
    const a = half(h),
      A = half(H),
      c = inner(h),
      C = inner(H)
    const slim = mix(1, 0.62, (h - 115) / 150)
    const band = Math.min(2.2, (H - h) * 0.24)
    const w = half(H - band)
    for (const s of [-1, 1]) {
      if (s > 0) bar(m, [a, h, a], [A, H, A], 1.15 * slim, 1.15 * slim, [1, 0, -1])
      if (c > 0.41 || s > 0) bar(m, on(s * c, h), on(s * C, H), 0.95 * slim, 0.8 * slim)
      brace(m, h, H, [s * c, s * a], [s * C, s * A], [0, 0], 0.62 * slim)
      if (h > 190) bar(m, on((s * (a + c)) / 2, h), on((s * (A + C)) / 2, H), 0.4)
    }
    // The lattice between these two rails is finer than a pixel from the fair
    // and would shimmer, so the rails carry its weight.
    if (C > 1) brace(m, h, H, [-c, c], [-C, C], [0, 0], 0.55 * slim)
    bar(m, on(-A, H), on(A, H), 0.85 * slim)
    bar(m, on(-w, H - band), on(w, H - band), 0.75 * slim)
  }
  // The guides of the upper lift and its stairs.
  for (const u of [-1.6, 1.6]) bar(m, [u, 115.73, 1.6], [u, 276, 1.6], 0.55, 0.55, [0, 0, 1], shade)
}

function summit(m: Mass) {
  const y = 276.13
  skirt(m, 5.2, 0.3, y - 8, 5.7, 0.8, y - 5, iron)
  skirt(m, 5.7, 0.8, y - 5, 8.3, 2.7, y - 0.9, shade)
  deck(m, 8.35, 2.7, y, 0.9, iron)
  skirt(m, 8.28, 2.7, y, 8.28, 2.7, y + 1.2, iron)
  skirt(m, 8.2, 2.7, y + 1.2, 8.2, 2.7, y + 2.2, pane, Finish.window)
  deck(m, 8.4, 2.7, y + 2.6, 0.4, iron)
  rail(m, 8.2, 2.7, y + 2.6, 1.3)
  m.box(0, y + 2.6, 0, 10.6, 2.4, 10.6, iron, Finish.window, Finish.lead)
  // Diagonal lattice girders, the small pavilion and four open arches
  // under the lamp.
  for (const turn of [45, 135])
    m.at(0, 0, 0, turn, () => {
      const r = 7.4
      m.box(0, y + 5, 0, 2 * r, 0.4, 0.7, iron, Finish.iron, Finish.iron)
      m.box(0, y + 9.1, 0, 2 * r, 0.4, 0.7, iron, Finish.iron, Finish.iron)
      for (let i = 0; i < 10; i++)
        for (const d of [0, 1])
          bar(m, [-r + (i + d) * 1.48, y + 5.2, 0], [-r + (i + 1 - d) * 1.48, y + 9.3, 0], 0.3)
      for (let i = 0; i < 20; i++) {
        const at = (k: number, q: number): P => {
          const a = (Math.PI * k) / 20
          return [-Math.cos(a) * q, y + 9.4 + Math.sin(a) * (q - 0.35), 0]
        }
        bar(m, at(i, 7.3), at(i + 1, 7.3), 0.35, 0.7)
        bar(m, at(i, 6.1), at(i + 1, 6.1), 0.28, 0.6)
        bar(m, at(i, 6.1), at(i + 1, 7.3), 0.2)
      }
    })
  m.turned(
    0,
    0,
    [
      [2.7, y + 9.3],
      [2.7, y + 11.6],
      [2.9, y + 11.7],
      [0.4, y + 12.4],
    ],
    6,
    iron,
    Finish.window,
    false,
  )
  deck(m, 2.4, 0.5, y + 17.1, 0.6, iron)
  rail(m, 2.4, 0.5, y + 17.1, 1)
  m.turned(
    0,
    0,
    [
      [1.25, y + 17.1],
      [1.25, y + 19.4],
      [1.85, y + 20.2],
      [1.85, y + 21],
      [1.25, y + 21],
      [1.25, y + 22.6],
      [1.35, y + 22.7],
      [1.3, y + 23.6],
      [0.95, y + 24.4],
      [0.85, y + 24.7],
      [0.85, y + 27],
      [0.12, y + 27.6],
      [0.1, y + 35.8],
    ],
    10,
    iron,
    Finish.iron,
  )
}

export function eiffel(m: Mass) {
  // IGN's survey outlines the first two platforms and the feet. The Seine
  // face looks north-west, and the feet stand on the compass points. The
  // ground there is 33.5 m above the sea, and 35 m at the fair.
  m.at(-1349.65, -1.5, 700.4, 40.2, () => {
    for (const turn of sides)
      m.at(0, 0, 0, turn, () => {
        piers(m)
        for (const back of [0, 1]) {
          const reach = (h: number): [number, number] => [
            -half(h) + back * pier(h),
            half(h) - back * pier(h),
          ]
          lattice(m, 43.35, 50.35, reach, back ? 9 : 18, back * 15, 0.5, 0.6)
          lattice(m, 100.9, 105.1, reach, back ? 9 : 17, back * 11.4, 0.4)
          lattice(m, 105.3, 111.3, reach, back ? 2 : 6, back * 11, 0.62, 0.6)
        }
        for (const s of [-1, 1])
          lattice(m, 39.5, 42.8, (h) => [s * (half(h) - 15), s * half(h)], 7, 0, 0.34)
        arch(m)
        firstFloor(m)
        shaft(m)
        // A masonry block under every pier, battered and capped.
        const c = 50.7
        m.box(c, -1.5, c, 26, 3, 26, masonry)
        m.box(c, 1.5, c, 24, 2.4, 24, masonry)
      })
    deckRing(m)
    secondFloor(m)
    m.box(0, 197.6, 0, 15.6, 0.5, 15.6, shade, Finish.iron, Finish.iron)
    m.box(0, 198.1, 0, 7, 3, 7, shade, Finish.iron, Finish.iron)
    summit(m)
  })
}

// The first floor is open in the middle.
function deckRing(m: Mass) {
  const w = 35.2,
    o = 15
  for (const turn of sides)
    m.at(0, 0, 0, turn, () => {
      m.quad([-w, 56.4, w], [w, 56.4, w], [o, 56.4, o], [-o, 56.4, o], zinc, Finish.iron)
      m.quad([-o, 55.9, o], [o, 55.9, o], [w, 55.9, w], [-w, 55.9, w], shade, Finish.iron)
      m.quad([o, 55.9, o], [-o, 55.9, o], [-o, 56.4, o], [o, 56.4, o], shade, Finish.iron)
    })
}
