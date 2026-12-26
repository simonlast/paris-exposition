import * as T from 'three'
import { Form, type XYZ } from '../cours/form.ts'
import { painting } from '../../kit/paintings.ts'
import { block, setLine, spread } from '../../kit/signs/block.ts'
import { shift } from '../../kit/signs/pen.ts'
import { frame, hall, portal, sunk } from './hallPlan.ts'
import { mullions, rise as turf, stems } from './hallPlants.ts'

// Pavillon de l'Horticulture. The west front is measured on A46205 with the
// camera solved on plate IX, and the roof on the air photograph A-144_0048.
// The plan draws the same three doors at the east end, so that end repeats the
// front without its painting and carving, which no photograph shows. Colours
// and boards of the long sides are carried round from the front.
// x runs east along the hall, z south, from the middle of the west front.
const { half, long } = hall
const pitch = 0.715, // between battens
  plinth = 0.34,
  low = 2.65, // of the trellis
  eave = 3.42,
  rise = 0.616,
  over = 0.42
const ochre = 0xb1a06c,
  slate = 0x72777f,
  chalk = 0xcbcac3,
  cream = 0xd3c9a9
const both = [-1, 1]
const corner = 0.071 // the trellis of two walls meets here

// Tongued boards on end, each a little different, on the plane z = 0.
function boards(
  f: Form,
  from: number,
  to: number,
  y0: number,
  top: (u: number) => number,
  colour: number,
  thick = 0.025,
) {
  const n = Math.max(1, Math.round((to - from) / (pitch / 6))),
    w = (to - from) / n
  for (let i = 0; i < n; i++) {
    const a = from + i * w,
      b = a + w,
      ya = top(a),
      yb = top(b)
    if (Math.min(ya, yb) < y0 + 0.01) continue
    const z = thick + 0.0015 * f.random(),
      pale = colour === chalk
    f.use('plaster', colour, f.vary(pale ? 0.02 : 0.045))
    f.quad([a, y0, z], [b, y0, z], [b, yb, z], [a, ya, z])
    // Knots and nail heads show through the ochre.
    if (!pale)
      for (let k = Math.floor(1.7 * f.random() * (ya - y0)); k > 0; k--) {
        const x = a + w * (0.15 + 0.7 * f.random()),
          y = y0 + (ya - y0) * f.random(),
          r = 0.004 + 0.007 * f.random()
        f.use('plaster', colour, 0.5 + 0.25 * f.random())
        f.quad(
          [x - r, y - 1.4 * r, thick + 0.004],
          [x + r, y - 1.4 * r, thick + 0.004],
          [x + r, y + 1.4 * r, thick + 0.004],
          [x - r, y + 1.4 * r, thick + 0.004],
        )
      }
    // Most joints have closed under the paint. An open one is a line of shade,
    // since a real gap would break up into dashes.
    if (f.random() < (pale ? 0.8 : 0.55)) continue
    f.use('plaster', colour, pale ? 0.95 : 0.88)
    f.quad(
      [a - 0.006, y0, thick + 0.0045],
      [a + 0.006, y0, thick + 0.0045],
      [a + 0.006, ya, thick + 0.0045],
      [a - 0.006, ya, thick + 0.0045],
    )
  }
}
// Ochre wall with grey battens and a band of trellis under the eaves.
function wall(f: Form, from: number, to: number, start = from, reach = [0, 0]) {
  f.use('plaster', 0x6d5a2c)
  f.box((from + to) / 2, 0, -0.03, to - from, eave, 0.05)
  boards(f, from, to, plinth, () => eave, ochre)
  f.use('plaster', 0x5d646a)
  f.box((from + to) / 2, 0, 0.02, to - from, plinth, 0.05, 0.006)
  const cell = pitch / 3
  for (let i = Math.ceil((from - start) / cell - 0.01); start + i * cell < to + 0.01; i++) {
    const u = start + i * cell,
      long = i % 3 === 0
    f.use('plaster', slate, f.vary(0.05))
    f.box(u, long ? plinth : low, 0.043, long ? 0.036 : 0.028, eave - (long ? plinth : low), 0.03, 0.004)
  }
  for (let k = 0; k < 4; k++) {
    f.use('plaster', slate, f.vary(0.04))
    f.box(
      (from + to + reach[1] - reach[0]) / 2,
      low + (k * (eave - low)) / 3 - 0.02,
      0.06,
      to - from + reach[0] + reach[1],
      0.03,
      0.022,
      0.004,
    )
  }
}
const glazed = (
  f: Form,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  across: number,
  up: number,
) => {
  f.use('pane', 0xdfe6e4)
  f.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z])
  f.use('plaster', 0xb3a683)
  for (let i = 1; i < across; i++) f.box(x - w / 2 + (i * w) / across, y, z, 0.026, h, 0.03, 0.004)
  for (let j = 1; j < up; j++) f.box(x, y + (j * h) / up - 0.013, z, w, 0.026, 0.03, 0.004)
}
// Three pairs of doors between two piers.
function doors(f: Form) {
  const back = -0.3,
    pier = 0.19,
    w = (2 * frame.half - 2 * pier) / 3
  f.use('plaster', 0x17150f)
  f.box(0, 0, back - 0.9, 2 * frame.half, frame.foot, 0.02)
  f.use('plaster', cream, 0.97)
  for (const s of both) {
    f.box(s * (w / 2 + pier / 2), 0, back / 2 + 0.01, pier, frame.foot, 0.3 - 0.02, 0.012)
    f.quad(
      ...((s > 0
        ? [
            [frame.half, 0, back],
            [frame.half, 0, 0.1],
            [frame.half, frame.foot, 0.1],
            [frame.half, frame.foot, back],
          ]
        : [
            [-frame.half, 0, 0.1],
            [-frame.half, 0, back],
            [-frame.half, frame.foot, back],
            [-frame.half, frame.foot, 0.1],
          ]) as [XYZ, XYZ, XYZ, XYZ]),
    )
  }
  f.quad(
    [-frame.half, frame.foot, back],
    [frame.half, frame.foot, back],
    [frame.half, frame.foot, 0.1],
    [-frame.half, frame.foot, 0.1],
  )
  f.use('stone', 0xb8b0a0)
  f.box(0, 0, back / 2 - 0.05, 2 * frame.half, 0.035, 0.5, 0.008)
  const oak = 0x9c8354
  for (const k of [-1, 0, 1]) {
    const x = k * (w + pier)
    f.use('plaster', oak, 0.8)
    f.box(x, frame.foot - 0.1, back, w, 0.1, 0.09, 0.006)
    for (const s of both) {
      const leaf = w / 2 - 0.012,
        X = x + s * (w / 4)
      f.use('plaster', oak, f.vary(0.05))
      const stile = 0.105,
        y1 = frame.foot - 0.115,
        sill = 1.32
      for (const e of both)
        f.box(X + e * (leaf / 2 - stile / 2), 0.05, back, stile, y1 - 0.05, 0.045, 0.005)
      f.box(X, y1 - 0.1, back, leaf - 2 * stile, 0.1, 0.043, 0.004)
      f.box(X, sill - 0.12, back, leaf - 2 * stile, 0.12, 0.043, 0.004)
      f.box(X, 0.05, back, leaf - 2 * stile, 0.16, 0.043, 0.004)
      // Dust has paled the feet of the doors.
      for (let i = 0; i < 4; i++) {
        const bw = (leaf - 2 * stile) / 4
        f.use('plaster', oak, f.vary(0.025))
        f.box(X + (i - 1.5) * bw, 0.21, back, bw, sill - 0.33, 0.028)
      }
      glazed(f, X, sill, back, leaf - 2 * stile, y1 - 0.1 - sill, 2, 3)
      // Bar with a worn pull.
      f.use('metal', 0x5a4a30)
      f.bar([X - leaf / 2 + 0.05, 1.19, back + 0.045], [X + leaf / 2 - 0.05, 1.19, back + 0.045], 0.018)
    }
    f.use('metal', 0x4a3c26)
    f.tube(
      [
        [x, 1.27, back + 0.05],
        [x + 0.03, 1.2, back + 0.085],
        [x, 1.1, back + 0.05],
      ],
      0.012,
      6,
    )
  }
}
const gable = (h: number, side: number, peak: number, foot: number) => [
  [-h, foot],
  [h, foot],
  [h, side],
  [0, peak],
  [-h, side],
]
function front(f: Form, dressed: boolean) {
  const { half: H, side, peak, front } = portal
  const slope = (u: number) => eave + 0.02 + rise * (half - Math.abs(u))
  for (const s of both) {
    // Battens count outward from the doors, so both sides are laid alike.
    f.at(0, 0, 0, 0, () =>
      s > 0 ? wall(f, H, half, H, [0, corner]) : wall(f, -half, -H, -H - 9 * pitch, [corner, 0]),
    )
    const [a, b] = s > 0 ? [H - 0.02, half] : [-half, -H + 0.02]
    boards(f, a, b, eave + 0.02, slope, chalk, 0.03)
    // One joint at the shoulder of the doorway, lipped to throw off the rain.
    const reach = half - (side - eave) / rise
    f.use('plaster', chalk, 0.86)
    f.box((s * (H + reach)) / 2, side, 0.036, Math.max(0, reach - H), 0.022, 0.018)
  }
  boards(f, -H, H, side - 0.1, slope, chalk, 0.03)
  // Every sixth joint of the white boards shows as a darker line.
  f.use('plaster', chalk, 0.76)
  for (const s of both)
    for (let i = 1; i < 10; i++) {
      const u = s * (H + i * pitch)
      f.quad(
        [u - 0.01, eave + 0.02, 0.037],
        [u + 0.01, eave + 0.02, 0.037],
        [u + 0.01, slope(u) - 0.03, 0.037],
        [u - 0.01, slope(u) - 0.03, 0.037],
      )
    }
  // The doorway: a plain gabled face, with its lower half dressed as piers.
  const mouth = dressed
    ? gable(frame.half, frame.side, frame.peak, 0)
    : gable(frame.half, frame.foot, frame.foot + 0.001, 0)
  f.use('plaster', cream)
  const lips = [5.68, 4.895, 4.77]
  const channel = (k: number) => [frame.half + 0.095 + k * 0.198, frame.half + 0.095 + k * 0.198 + 0.148]
  // The face is cut round the doors, the frame and the channels.
  const holes: number[][][] = []
  if (dressed)
    for (const s of both)
      for (let k = 0; k < 4; k++) {
        const [a, b] = channel(k)
        holes.push([
          [s * a, 0.02],
          [s * b, 0.02],
          [s * b, 4.66],
          [s * a, 4.66],
        ])
      }
  const skin = (sheet: number[][], cut: number[][][]) => f.slab(sheet, 0, front, cut)
  for (const s of both) {
    // Each half on its own, so the open foot of the doorway needs no hole.
    const edge = mouth.filter(([x]) => x * s >= 0)
    const inner = [...edge].sort((p, q) => q[1] - p[1])
    skin(
      [[s * H, 0], [s * H, side], [0, peak], ...inner],
      holes.filter((h) => h[0][0] * s > 0),
    )
  }
  if (!dressed) return
  f.use('plaster', cream, 0.94)
  for (const s of both) {
    const [a] = channel(0),
      [, b] = channel(3)
    f.box((s * (a + b)) / 2, 0, front - 0.045, b - a + 0.02, 4.7, 0.012)
  }
  // Three fine ledges cross the piers above the channels.
  f.use('plaster', cream, 0.98)
  for (const s of both)
    for (const y of lips)
      f.box(
        (s * (frame.half + H + 0.02)) / 2,
        y - 0.03,
        front,
        H - frame.half + 0.02,
        0.028,
        0.03,
        0.006,
      )
  // Bed of the carving, and the panel within it.
  const bed = front - sunk
  f.use('plaster', cream, 0.92)
  f.slab(gable(frame.half + 0.01, frame.side, frame.peak, frame.foot), bed - 0.03, 0.03)
  const words = (list: ReturnType<typeof spread>, z: number, thick: number) => {
    for (const [outer, ...inner] of list)
      f.slab(
        outer.map(([x, y]) => [x, y]),
        z,
        thick,
        inner.map((c) => c.map(([x, y]) => [x, y])),
      )
  }
  f.use('plaster', 0x3b3320)
  // Left and right edge of every letter on the plate.
  const name: [string, number, number, number][] = [
    ['H', -1.64, -1.405, 0.62],
    ['O', -1.345, -1.07, 0.5],
    ['R', -1.015, -0.77, 0.34],
    ['T', -0.74, -0.505, 0.5],
    ['I', -0.475, -0.39, 0.5],
    ['C', -0.32, -0.055, 0.5],
    ['U', 0, 0.23, 0.5],
    ['L', 0.31, 0.505, 0.5],
    ['T', 0.47, 0.7, 0.5],
    ['U', 0.735, 0.975, 0.5],
    ['R', 1.05, 1.295, 0.34],
    ['E', 1.385, 1.605, 0.64],
  ]
  for (const [c, l, r, waist] of name)
    words(block(c, l, r, 3.985, 0.525, { s: 0.094, t: 0.082, waist }), bed + 0.012, 0.004)
  // The society's name is raised in the colour of the frame, with a fine line
  // cut round every letter and larger initials. Word edges and heights were
  // read from the plate; the letters of the first two words are nearly lost.
  const society: [string, number, number, number?][] = [
    ['S', -2.12, -2.0, 0.265],
    ['OCIÉTÉ', -1.975, -1.4],
    ['N', -1.31, -1.185, 0.265],
    ['ATIONALE', -1.165, -0.4],
    ["D'", -0.35, -0.2],
    ['H', -0.17, -0.025, 0.265],
    ['ORTICULTURE', 0, 1.1],
    ['DE', 1.185, 1.405],
    ['F', 1.485, 1.625, 0.265],
    ['RANCE', 1.645, 2.235],
  ]
  const drawn = society.flatMap(([word, l, r, h = 0.228]) => {
    const cut = { s: 0.037, t: 0.035 }
    return word.length === 1
      ? block(word, l, r, 2.936, h, cut)
      : setLine(word, l, r, 2.936, h, cut, 0.26)
  })
  f.use('plaster', cream, 0.6)
  for (const [x, y] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ])
    words(shift(drawn, x * 0.006, y * 0.006), bed + 0.002, 0)
  f.use('plaster', cream, 0.99)
  words(drawn, bed, 0.012)
}

// Corrugated asbestos cement, laid in courses with the rills down the slope.
function sheets(
  f: Form,
  s: number,
  from: number,
  to: number,
  a: number,
  b: number,
  lift: number,
  panes: boolean,
) {
  const cos = 1 / Math.hypot(1, rise)
  const wide = 0.9,
    rill = 0.15,
    course = 1.4
  const top = (d: number) => eave + 0.2 + lift + rise * (half - d)
  const rows = Math.max(1, Math.round((b - a) / course))
  const normal = (x: number) => {
    const g = -0.018 * ((2 * Math.PI) / rill) * Math.sin((2 * Math.PI * x) / rill)
    return new T.Vector3(-g, cos, s * rise * cos).normalize()
  }
  const y = (x: number) => 0.018 * Math.cos((2 * Math.PI * x) / rill)
  for (let r = 0; r < rows; r++) {
    const d0 = a + ((b - a) * r) / rows,
      d1 = a + ((b - a) * (r + 1)) / rows + (r === rows - 1 ? 0 : 0.12)
    for (let x0 = from; x0 < to - 0.01; x0 += wide) {
      const x1 = Math.min(to, x0 + wide)
      // Weathered pale, with darker sheets here and there (A46205).
      const tone = 0.9 * f.vary(0.13) * (f.random() < 0.16 ? 0.8 : 1)
      const steps = Math.round((x1 - x0) / (rill / 4))
      const lay = 0.02 + 0.012 * f.random()
      for (let i = 0; i < steps; i++) {
        const p = x0 + ((x1 - x0) * i) / steps,
          q = x0 + ((x1 - x0) * (i + 1)) / steps
        const at = (x: number, d: number, under: number): XYZ => [x, top(d) + y(x) + under, s * d]
        const A = at(p, d1, lay),
          B = at(q, d1, lay),
          C = at(q, d0, 0),
          D = at(p, d0, 0)
        const np = normal(p),
          nq = normal(q)
        f.use('plaster', 0xc6c4ba, tone * (0.94 + 0.06 * Math.cos((2 * Math.PI * p) / rill)))
        if (s > 0) {
          f.tri(A, B, C, [np, nq, nq])
          f.tri(A, C, D, [np, nq, np])
        } else {
          f.tri(B, A, D, [nq, np, np])
          f.tri(B, D, C, [nq, np, nq])
        }
      }
    }
    if (!panes) continue
    // Lights in the north slope, set like the dark squares of a chessboard.
    const mid = (2 * a + ((b - a) * (2 * r + 1)) / rows) / 2
    for (let x = from + 2.2 + (r % 2) * 1.45; x < to - 1.4; x += 2.9) {
      const l = x - 0.5,
        e = x + 0.5
      const P = (X: number, d: number, up = 0.055): XYZ => [X, top(d) + up, s * d]
      f.use('zinc', 0x8d9092)
      f.bar(P(l, mid - 0.5), P(e, mid - 0.5), 0.05, 0.05)
      f.bar(P(l, mid + 0.5), P(e, mid + 0.5), 0.05, 0.05)
      for (const X of [l, x, e]) f.bar(P(X, mid - 0.5), P(X, mid + 0.5), 0.04, 0.05)
      f.use('plaster', 0x171b1c)
      f.quad(
        P(e, mid + 0.5, 0.035),
        P(l, mid + 0.5, 0.035),
        P(l, mid - 0.5, 0.035),
        P(e, mid - 0.5, 0.035),
      )
      f.use('pane', 0xcfdad8)
      f.quad(P(e, mid + 0.5, 0.06), P(l, mid + 0.5, 0.06), P(l, mid - 0.5, 0.06), P(e, mid - 0.5, 0.06))
    }
  }
}
function roof(f: Form) {
  const l = -over,
    r = long + over,
    foot = half + 0.32
  const under = (d: number) => eave + 0.02 + rise * (half - d)
  for (const s of both) {
    // Boarded underside, dark where the verge hangs over.
    f.use('plaster', 0x6f6857)
    const S = (x: number, d: number, up: number): XYZ => [x, under(d) + up, s * d]
    if (s > 0) f.quad(S(l, 0, 0), S(r, 0, 0), S(r, foot, 0), S(l, foot, 0))
    else f.quad(S(r, 0, 0), S(l, 0, 0), S(l, foot, 0), S(r, foot, 0))
    f.use('plaster', 0x8d8674)
    f.box((l + r) / 2, under(foot) - 0.01, s * foot, r - l, 0.17, 0.03, 0.006)
    sheets(f, s, l - 0.03, r + 0.03, s < 0 ? 0.05 : 0, foot + 0.05, 0, s < 0)
    // Verge: a board, two fillets, and small blocks that carry the lamps.
    for (const x of [l, r]) {
      const e = x < 1 ? -1 : 1
      f.use('plaster', 0x59513f)
      f.bar(S(x, 0, 0.06), S(x, foot, 0.06), 0.035, 0.24)
      f.use('plaster', 0x6d6452)
      f.bar(S(x + e * 0.03, 0, 0.15), S(x + e * 0.03, foot, 0.15), 0.04, 0.05)
      f.use('plaster', 0x463f32)
      f.bar(S(x + e * 0.025, 0, -0.02), S(x + e * 0.025, foot, -0.02), 0.03, 0.035)
      const n = 57
      for (let i = 0; i < n; i++) {
        const d = ((i + 0.5) / n) * foot
        const [px, py, pz] = S(x + e * 0.05, d, -0.02)
        f.use('plaster', 0x4c473c)
        f.box(px, py - 0.03, pz, 0.05, 0.06, 0.05)
        f.use('plaster', 0xf1efe6)
        f.at(px + e * 0.035, py, pz, 0, () => {
          const ball: number[][] = []
          for (let j = 0; j <= 6; j++) {
            const a = (j / 6) * Math.PI
            ball.push([-0.046 * Math.cos(a), 0.042 * Math.sin(a)])
          }
          f.lathe(0, 0, ball, 9)
        })
      }
    }
  }
  // Raised cap along the ridge, open on both sides to air the hall. It stops
  // short of the gables, and boards close its ends.
  const start = 2.9,
    end = long - 2.9,
    w = 1.7,
    lift = 0.42
  for (const s of both) {
    sheets(f, s, start, end, 0, w, lift, false)
    const y = under(w) + lift
    f.use('plaster', 0x8a8474)
    f.box((start + end) / 2, y - 0.02, s * w, end - start, 0.16, 0.03, 0.005)
    f.use('plaster', 0x332f28)
    const U = (x: number, d: number): XYZ => [x, under(d) + lift + 0.1, s * d]
    if (s > 0) f.quad(U(start, 0), U(end, 0), U(end, w), U(start, w))
    else f.quad(U(end, 0), U(start, 0), U(start, w), U(end, w))
    for (let x = start + 0.1; x < end; x += 2.57) {
      f.use('plaster', 0x6c6658)
      f.box(x, under(w - 0.25) + 0.15, s * (w - 0.25), 0.09, lift, 0.09)
    }
  }
  for (const [x, e] of [
    [start, -1],
    [end, 1],
  ]) {
    f.at(x, 0, 0, e < 0 ? 90 : 270, () => {
      f.use('plaster', 0x9d9888)
      f.slab(
        [
          [-w, under(w) + 0.15],
          [w, under(w) + 0.15],
          [w, under(w) + lift + 0.1],
          [0, under(0) + lift + 0.1],
          [-w, under(w) + lift + 0.1],
        ],
        0,
        0.03,
        [],
        true,
      )
    })
  }
}
// Long sides: posts every 4.1 m on the plan, small windows between them
// (A47150S) and the three plain doors that the plan draws.
function side(f: Form, south: boolean) {
  const way = south ? 1 : -1
  const gaps = hall.doors[south ? 'south' : 'north']
    .map(([a, b]) => (way > 0 ? [a, b] : [-b, -a]))
    .sort((p, q) => p[0] - q[0])
  const first = way > 0 ? 0 : -long
  let from = first
  const last = way > 0 ? long : 0
  for (const [a, b] of [...gaps, [last, last]]) {
    if (a > from) wall(f, from, a, from, [from === first ? corner : 0, a === last ? corner : 0])
    if (b > a) {
      const c = (a + b) / 2,
        w = b - a
      f.use('plaster', 0x6d5a2c)
      f.box(c, 2.45, -0.02, w, eave - 2.45, 0.05)
      boards(f, a, b, 2.5, () => eave, ochre)
      f.use('plaster', slate)
      for (const e of both) f.box(c + e * (w / 2 - 0.04), 0, 0.04, 0.09, 2.5, 0.08, 0.006)
      f.box(c, 2.42, 0.04, w, 0.1, 0.08, 0.006)
      f.use('plaster', 0x9c8354)
      for (const e of both) {
        f.box(c + e * (w / 4 - 0.02), 0.04, -0.02, w / 2 - 0.1, 2.36, 0.04, 0.005)
        f.use('plaster', 0x9c8354, 0.9)
        for (const y of [0.18, 1.3])
          f.box(c + e * (w / 4 - 0.02), y, 0.004, w / 2 - 0.34, 0.95, 0.012, 0.004)
        f.use('plaster', 0x9c8354)
      }
    }
    from = b
  }
  // Windows, one to every second bay.
  const bay = long / 15
  for (let i = 0; i < 15; i += 2) {
    const u = way * (i + 0.5) * bay
    if (gaps.some(([a, b]) => u > a - 0.7 && u < b + 0.7)) continue
    f.use('plaster', 0x1c1d1a)
    f.box(u, 1.35, 0.03, 1, 1.15, 0.02)
    f.use('plaster', 0xe5e0d2)
    for (const e of both) f.box(u + e * 0.5, 1.3, 0.055, 0.06, 1.25, 0.05, 0.005)
    for (const y of [1.29, 2.49]) f.box(u, y, 0.055, 1.12, 0.06, 0.06, 0.005)
    f.box(u, 1.35, 0.055, 0.05, 1.14, 0.045, 0.005)
    for (const e of both) glazed(f, u + e * 0.25, 1.35, 0.055, 0.44, 1.14, 2, 3)
  }
}

// Boards on the west front: the way to the orchids, the nursery that lent the
// trees, and a card on the middle door. Smaller print on the plate is lost.
function notices(f: Form) {
  const words = (text: string, x: number, y: number, w: number, h: number, s: number, z: number) => {
    for (const [outer, ...inner] of spread(text, x, y, w, h, s))
      f.slab(
        outer.map(([a, b]) => [a, b]),
        z,
        0.002,
        inner.map((c) => c.map(([a, b]) => [a, b])),
      )
  }
  f.at(0, 0, 0, 90, () => {
    f.use('plaster', 0xd9d6cc)
    f.box(3.68, 1.87, 0.1, 0.88, 0.17, 0.018, 0.003)
    f.use('plaster', 0x2c2a28)
    words('ORCHIDÉES', 3.62, 1.905, 0.6, 0.095, 0.017, 0.109)
    f.box(4.03, 1.948, 0.11, 0.1, 0.011, 0.002)
    f.tri([4.115, 1.953, 0.111], [4.07, 1.98, 0.111], [4.07, 1.927, 0.111])
    f.use('plaster', 0xd9d6cc)
    f.box(0.13, 1.72, -0.24, 0.27, 0.3, 0.006)
    f.at(5.62, turf, 0.95, -4, () => {
      f.use('plaster', 0x9a917e)
      f.box(0, 0, -0.02, 0.055, 0.6, 0.035, 0.004)
      f.use('plaster', 0xd9d6cc)
      f.box(0, 0.36, 0, 0.42, 0.62, 0.02, 0.003)
      f.use('plaster', 0x2c2a28)
      words('PÉPINIÈRES', 0, 0.895, 0.27, 0.032, 0.006, 0.011)
      words('CROUX', -0.055, 0.795, 0.24, 0.075, 0.014, 0.011)
      for (const [p, q] of [
        [
          [0.084, 0.845],
          [0.071, 0.832],
        ],
        [
          [0.071, 0.832],
          [0.095, 0.797],
        ],
        [
          [0.084, 0.845],
          [0.09, 0.834],
        ],
        [
          [0.09, 0.834],
          [0.072, 0.81],
        ],
        [
          [0.072, 0.81],
          [0.08, 0.797],
        ],
        [
          [0.08, 0.797],
          [0.096, 0.815],
        ],
      ])
        f.bar([p[0], p[1], 0.012], [q[0], q[1], 0.012], 0.005, 0.002)
      words('FILS', 0.152, 0.795, 0.1, 0.05, 0.009, 0.011)
      words('A.BROCHET', 0, 0.735, 0.26, 0.036, 0.007, 0.011)
      f.box(0, 0.65, 0.011, 0.38, 0.004, 0.002)
      // A second board below, its print too small for the plate.
      f.use('plaster', 0xd9d6cc)
      f.box(0.01, 0.1, 0, 0.4, 0.235, 0.018, 0.003)
    })
  })
}

export function horticulture() {
  const f = new Form(140)
  f.at(0, 0, 0, 90, () => {
    front(f, true)
    doors(f)
  })
  f.at(long, 0, 0, 270, () => {
    front(f, false)
    doors(f)
  })
  f.at(0, 0, half, 0, () => side(f, true))
  f.at(0, 0, -half, 180, () => side(f, false))
  roof(f)
  // Stems of the clipped trees, and the dark posts before the beds (A46205).
  // The slack wire between the posts is left out.
  for (const [x, z, y0, y1, r] of stems) {
    f.use('wood', 0x4d4336, f.vary(0.1))
    const lean = () => 0.05 * (f.random() - 0.5)
    f.tube(
      [
        [x, y0, z],
        [x + lean(), y0 + 0.45 * (y1 - y0), z + lean()],
        [x, y1, z],
      ],
      (t) => r * (1.15 - 0.3 * t),
      7,
    )
  }
  // The kerbs of the two side streets are in kerbs.ts.
  notices(f)
  // Narrow boards close the corners.
  f.use('plaster', ochre, 0.9)
  for (const x of [0.01, long - 0.01])
    for (const s of both) f.box(x, 0, s * (half - 0.01), 0.1, eave - 0.02, 0.1, 0.006)
  for (const { x, z } of mullions) {
    f.use('wood', 0x3a332b, f.vary(0.1))
    f.at(
      x,
      0,
      z,
      8 * (f.random() - 0.5),
      () => f.box(0, 0, 0, 0.075, 0.78 + 0.05 * f.random(), 0.075, 0.01),
      0.03 * (f.random() - 0.5),
    )
  }
  return f
}
// The painted panel hangs a finger behind the carving, on the west front.
export function flowers() {
  const { in: w, sill, inSide, inPeak } = frame
  painting(
    'horticulture',
    [
      [-w, 0],
      [w, 0],
      [w, inSide - sill],
      [0, inPeak - sill],
      [-w, inSide - sill],
    ],
    0,
    sill,
    portal.front - sunk + 0.006,
    { tone: 0xb9b5ae },
  )
}
