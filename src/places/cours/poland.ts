import { raise } from '../../kit/flags/mast.ts'
import * as T from 'three'
import {
  common,
  hollow,
  parquet,
  plank,
  sawn,
  whittled,
  without,
  type Laying,
  type Ring,
} from '../../kit/joinery.ts'
import { marbleFace } from './marble.ts'
import { crown, eagle } from './polishCourtRelief.ts'
import { capping, flashing, zinc, zincDeck } from './roof.ts'
import { group } from '../../kit/kit.ts'
import { polishPlan, polishWalk } from './plan.ts'
import { painting } from '../../kit/paintings.ts'
import { Form, type XYZ } from './form.ts'

// République polonaise, Józef Czajkowski. Fitted jointly to A45677 (avenue
// front), A45411S (rear gate) and A45678S (court). x runs right across the
// front, z = 0 is the lettered face and the building recedes along -z.
// The 10.34 m plan width sets the scale. See research/atlas/cours-la-reine.md.
export const poland = {
  half: 5.17,
  front: 4.56,
  ...polishPlan,
}
const plaster = 0xeeebe5,
  bright = 0xf4f1eb,
  shade = 0xd6d2ca,
  bronze = 0x6d6148,
  gilt = 0xb48c45,
  leaded = 0x6b7376,
  iron = 0x1d2120
const floor = 0.34,
  head = 4.05,
  top = 5.3

// Folded pilasters. Each ridge runs up to the lintel and the valleys stop
// short in a small shaded triangle, visible above all four groups.
function folds(
  f: Form,
  from: number,
  to: number,
  count: number,
  z: number,
  y0: number,
  y1: number,
  deep = 0.13,
) {
  const w = (to - from) / count
  f.use('plaster', plaster)
  for (let i = 0; i < count; i++) {
    const l = from + i * w,
      r = l + w,
      m = (l + r) / 2,
      low = y1 - 0.2
    const ridge = z + deep
    f.quad([l, y0, z], [m, y0, ridge], [m, y1, ridge], [l, low, z])
    f.quad([m, y0, ridge], [r, y0, z], [r, low, z], [m, y1, ridge])
    f.use('metal', bronze)
    f.tri([l, low, z + 0.004], [m, y1, ridge], [l, y1, z + 0.004])
    f.tri([r, low, z + 0.004], [r, y1, z + 0.004], [m, y1, ridge])
    f.use('plaster', plaster)
  }
}

// One course of overlapping scales. The face sweeps forward to a thin lip.
// Neighbours part at the top around a small dark reveal, and a raised facet
// rises to meet it from below. The raking light on those facets carries the
// whole pattern in A45677 and A45678S.
function scales(f: Form, count: number, pitch: number, y: number, z: number, h: number, lip = 0.2) {
  const steps = 14,
    part = 0.7
  const reach = (t: number) => lip * (0.35 * t + 0.65 * t ** 2.2)
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * pitch
    const edge = (s: number, t: number) => {
      const end = (i === 0 && s < 0) || (i === count - 1 && s > 0)
      if (end) return 1 + 0.36 * t ** 3
      return t < part ? 1 : 1 - 0.34 * ((t - part) / (1 - part))
    }
    const point = (s: number, t: number): XYZ => [
      x + (s * pitch * edge(s, t)) / 2,
      y + h * t - (t === 1 ? 0.03 * (1 - s * s) : 0),
      z + reach(t) + 0.018 * Math.cos((s * Math.PI) / 2),
    ]
    f.use('plaster', bright, f.vary(0.02))
    const across = [-1, -0.6, -0.2, 0.2, 0.6, 1]
    for (let j = 0; j < steps; j++)
      for (let k = 1; k < across.length; k++)
        f.quad(
          point(across[k - 1], j / steps),
          point(across[k], j / steps),
          point(across[k], (j + 1) / steps),
          point(across[k - 1], (j + 1) / steps),
        )
    for (let k = 1; k < across.length; k++) {
      const p = point(across[k - 1], 1),
        q = point(across[k], 1)
      f.quad(p, q, [q[0], q[1], z - 0.12], [p[0], p[1], z - 0.12])
    }
    if (i === count - 1) continue
    const X = x + pitch / 2,
      peak = y + h * part
    const crest: XYZ = [X, peak, z + reach(part) + 0.03],
      foot: XYZ = [X, y, z + 0.035]
    f.tri([X - pitch * 0.34, y, z + 0.004], foot, crest)
    f.tri(foot, [X + pitch * 0.34, y, z + 0.004], crest)
    f.use('metal', bronze)
    const l: XYZ = [X - pitch * 0.23, y + h - 0.012, z + reach(1) - 0.075],
      r: XYZ = [X + pitch * 0.23, y + h - 0.012, z + reach(1) - 0.075]
    f.tri(crest, r, l)
  }
  const w = count * pitch
  f.use('plaster', shade)
  f.box(0, y, z - 0.22, w - 0.05, h - 0.06, 0.38)
  capping(f, 0, y + h - 0.045, z - 0.25, w - 0.09, 0.32)
}

// Paired casements. Gathered voile hangs behind with two woven chevrons.
function casement(f: Form, x: number, y: number, w: number, h: number, z: number, panes = 4) {
  f.use('plaster', bright)
  const frame = 0.115
  f.box(x - w / 2 + frame / 2, y, z + 0.01, frame, h, 0.12, 0.008)
  f.box(x + w / 2 - frame / 2, y, z + 0.01, frame, h, 0.12, 0.008)
  f.box(x, y + h - 0.13, z + 0.01, w, 0.13, 0.12, 0.008)
  f.box(x, y, z + 0.01, w, 0.17, 0.12, 0.008)
  const iw = w - 2 * frame,
    ih = h - 0.3
  for (let i = 1; i < panes; i++) f.box(x, y + 0.17 + (ih * i) / panes - 0.016, z, iw, 0.032, 0.07)
  // Voile hangs in narrow folds close behind the glass, darker where it is gathered twice.
  // Two zigzags are woven into its foot, each a pair of pale cords, with a closer weave
  // between them. A45677 at 2000 pixels.
  const foot = y + 0.17,
    left = x - iw / 2,
    n = 15
  const slip = f.random() * 0.2
  for (let i = 0; i < n; i++) {
    const deep = 0.5 + 0.5 * Math.sin(i * 2.1 + slip * 30),
      wide = iw / n
    f.use('glass', 0x59625f, 0.62 + 0.36 * deep + (f.random() > 0.84 ? 0.5 : 0))
    f.quad(
      [left + i * wide, foot, z],
      [left + (i + 1) * wide, foot, z],
      [left + (i + 1) * wide, foot + ih, z],
      [left + i * wide, foot + ih, z],
    )
  }
  const pitch = 0.4,
    rise = [0.27, 0.82],
    swing = 0.25
  // Up and down between 0 and 1, the upper row half a step behind the lower.
  const wave = (u: number, k: number) =>
    Math.abs((((((u + slip) / pitch + k / 2) % 1) + 1) % 1) - 0.5) * 2
  const steps = 24
  for (let i = 0; i < steps; i++) {
    const [u0, u1] = [i, i + 1].map((k) => (k * iw) / steps)
    const at = (u: number, k: number, d: number): XYZ => [
      left + u,
      foot + rise[k] + swing * wave(u, k) + d,
      z + 0.003,
    ]
    f.use('glass', 0x767f7a)
    f.quad(at(u0, 0, 0), at(u1, 0, 0), at(u1, 1, 0), at(u0, 1, 0))
    f.use('plaster', 0xa9aea8)
    for (const k of [0, 1])
      for (const d of [-0.035, 0.02]) {
        const up = ([p, q, r]: XYZ): XYZ => [p, q, r + 0.002]
        f.quad(up(at(u0, k, d)), up(at(u1, k, d)), up(at(u1, k, d + 0.022)), up(at(u0, k, d + 0.022)))
      }
  }
}

// Stylised iron ears of corn. Broad curled leaves on four crossed sheets.
const stem = [
  [0, 0.012],
  [0.1, 0.02],
  [0.35, 0.04],
  [0.58, 0.036],
  [0.66, 0.062],
  [0.76, 0.074],
  [0.81, 0.05],
]
export function finial(f: Form, x: number, y: number, z: number, h: number, ball = false) {
  f.use('metal', iron)
  f.lathe(
    x,
    z,
    [
      ...stem,
      // The spire alone carries a ball.
      ...(ball
        ? [
            [0.83, 0.012],
            [0.94, 0.01],
            [0.95, 0.026],
            [0.98, 0.03],
            [1, 0],
          ]
        : [[0.9, 0]]),
    ].map(([up, r]) => [y + h * up, h * r]),
    7,
  )
  // Three ranks of leaves rise from the stem, broadest in the middle, and curl
  // over at the tip. A45677 shows them against the sky.
  for (const [j, [at, reach, count]] of [
    [0.06, 0.17, 6],
    [0.25, 0.215, 6],
    [0.45, 0.185, 6],
  ].entries())
    for (let k = 0; k < count; k++)
      f.at(x, y + h * at, z, (k * 360) / count + j * 30, () => {
        const r = h * reach
        const spine = [
          [0, 0, 0.36],
          [0.3, 0.26, 0.4],
          [0.58, 0.6, 0.34],
          [0.8, 0.92, 0.28],
          [0.98, 0.98, 0.24],
          [1.08, 0.8, 0.2],
          [1, 0.66, 0.06],
        ]
        const edge = (side: number) =>
          spine.map(([u, v, w], i) => {
            const [a, b] = [spine[Math.max(0, i - 1)], spine[Math.min(spine.length - 1, i + 1)]]
            const l = Math.hypot(b[0] - a[0], b[1] - a[1])
            return [
              r * (u - (side * w * (b[1] - a[1])) / l / 2),
              r * (v + (side * w * (b[0] - a[0])) / l / 2),
            ]
          })
        f.slab([...edge(-1), ...edge(1).reverse()], -h * 0.011, h * 0.022, [], true)
      })
}

const circle = (r: number, a: number, y: number): XYZ => [
  r * Math.sin((a * Math.PI) / 180),
  y,
  r * Math.cos((a * Math.PI) / 180),
]
// The lantern stands on a lead kerb over an open well, so the dome of the hall
// shows through the glass. See dome().
const kerb = 3.65
// IGN's oblique aerial of 24 May 1925 (A-144_0025) shows two pale grey slopes
// meeting on a ridge and a light kerb round the lantern, with nothing else on it.
function roof(f: Form, inside: number, from: number, to: number, rim: number) {
  const c = poland.tower,
    corner = kerb * Math.tan(Math.PI / 8)
  zincDeck(f, {
    half: inside,
    from,
    to,
    // The hall's ceiling lies close under it, so the gutter runs just below the
    // coping and the slope is slight. The ridge stands where it always did.
    y: 5.25,
    pitch: 0.031,
    opening: {
      at: (z) => {
        const d = Math.abs(z - c)
        return d > kerb ? 0 : Math.min(kerb, kerb + corner - d)
      },
      turns: [kerb, corner, -corner, -kerb].map((d) => c + d),
    },
  })
  for (const s of [-1, 1])
    capping(f, s * (inside + rim / 2), 5.27, (from + to) / 2, rim, from - to + 2 * rim)
  for (const z of [from + rim / 2, to - rim / 2]) capping(f, 0, 5.27, z, 2 * inside - 0.05, rim)
  for (let k = 0; k < 8; k++)
    f.at(0, 0, c, k * 45, () => {
      f.use('zinc', flashing, f.vary(0.05))
      f.box(0, 5.26, kerb - 0.1, 2 * corner, 0.38, 0.2, 0.012)
      f.use('zinc', zinc)
      f.box(0, 5.64, kerb - 0.13, 2 * corner + 0.02, 0.035, 0.34, 0.01)
      // Apron dressed over the first rolls.
      f.quad(
        [-corner, 5.56, kerb + 0.002],
        [-corner - 0.1, 5.36, kerb + 0.24],
        [corner + 0.1, 5.36, kerb + 0.24],
        [corner, 5.56, kerb + 0.002],
      )
    })
  hall(f)
}

// The hall has a ceiling of its own inside the tower. La Construction moderne,
// 28 June 1925, describes it: an eight-sided dome, moderately low, of small
// bevelled panes; under it a frieze of eight panels with long white facets,
// touched with gold; between the panels, over each column, a tall narrow gilt
// strip with an ornament of thin ribboned leaves round six pine cones of cut
// crystal. Plate 154 there shows the lower half and gave the measures, in units
// of the model: frieze 1.1 high, eight facets a panel, dome of 12 panes a face
// in rows of four between heavier bars, leaning in by 15 degrees at the foot and
// 23 above. The tower stands lower here, so the frieze is 1.0 high. The plate
// stops at the third row of bars. Above it the curve goes on to a small ring.
const frieze = { foot: 5.52, head: 6.52, r: 3.03 }
function dome(f: Form) {
  const tan = Math.tan(Math.PI / 8)
  const steps: XYZ[] = []
  let r = frieze.r - 0.1,
    y = frieze.head + 0.2
  steps.push([0, y, r])
  for (const [length, lean] of [
    [0.97, 15],
    [0.95, 25],
    [0.9, 42],
    [0.9, 60],
  ]) {
    y += length * Math.cos((lean * Math.PI) / 180)
    r -= length * Math.sin((lean * Math.PI) / 180)
    steps.push([0, y, r])
  }
  const rim = 0.16
  steps.push([0, y + 0.12, rim])
  f.at(0, 0, poland.tower, 0, () => {
    for (let k = 0; k < 8; k++)
      f.at(0, 0, 0, k * 45, () => {
        // Every sheet faces the hall. Drawn in this order, the tower is painted
        // behind the dome from inside and before it from outside.
        for (let i = 1; i < steps.length; i++) {
          const [, y0, r0] = steps[i - 1],
            [, y1, r1] = steps[i]
          const across = i < 4 ? 12 : 6,
            rows = 4
          const slip = 40 * k + 7 * i
          const at = (c: number, t: number): XYZ => {
            const z = r0 + (r1 - r0) * t
            return [z * tan * (2 * (c / across) - 1), y0 + (y1 - y0) * t, z]
          }
          f.use('lattice', 0xffffff)
          const inner: XYZ = [5 / 6, 1, 5 / 6]
          for (let c = 0; c < across; c++) {
            const chart = (c: number, t: number) => [
              (c + slip + t * rows) / 2,
              (c + slip - t * rows) / 2,
            ]
            const corners: [number, number][] = [
              [c, 0],
              [c, 1],
              [c + 1, 1],
              [c + 1, 0],
            ]
            for (const pick of [
              [0, 1, 2],
              [0, 2, 3],
            ]) {
              const [p, q, s] = pick.map((n) => corners[n])
              f.tri(
                at(...p),
                at(...q),
                at(...s),
                undefined,
                [p, q, s].flatMap((o) => chart(...o)),
                [inner, inner, inner],
              )
            }
          }
          f.use('metal', iron)
          // Turned to the hall as a whole: a thin sunlit edge would break up into sparks.
          f.steady([0, -0.6, -1], 0.95, () => {
            f.bar(at(0, 0), at(0, 1), i < 4 ? 0.085 : 0.05, 0.06)
            f.bar(at(across / 2, 0), at(across / 2, 1), i < 4 ? 0.045 : 0.03, 0.045)
            if (i > 1) f.bar(at(0, 0), at(across, 0), 0.05, 0.045)
          })
        }
        // Black oak above and below the frieze.
        const half = frieze.r * tan
        const mitre = ([x, y, z]: XYZ): XYZ => [(x * z) / frieze.r, y, z]
        f.use('oak', bog)
        plank(f, [-half, half], [beam + 0.3, frieze.foot], [frieze.r - 0.1, frieze.r + 0.2], {
          round: 0.006,
          shape: mitre,
        })
        plank(f, [-half, half], [frieze.head, frieze.head + 0.1], [frieze.r - 0.12, frieze.r + 0.03], {
          round: 0.006,
          shape: mitre,
        })
        plank(
          f,
          [-half, half],
          [frieze.head + 0.1, frieze.head + 0.23],
          [frieze.r - 0.17, frieze.r - 0.03],
          { round: 0.006, shape: mitre },
        )
        // The back of the frieze, which the lowest glass of the tower shows.
        f.use('metal', 0x2b2925)
        f.quad(
          [half, frieze.foot, frieze.r + 0.02],
          [half, frieze.head, frieze.r + 0.02],
          [-half, frieze.head, frieze.r + 0.02],
          [-half, frieze.foot, frieze.r + 0.02],
        )
        facets(f, half)
      })
    for (let k = 0; k < 8; k++)
      f.at(0, 0, 0, (k + 0.5) * 45, () => cones(f, frieze.r / Math.cos(Math.PI / 8)))
    // Blocks inside the mitres, where a hairline of daylight came through.
    f.use('oak', bog)
    for (let k = 0; k < 8; k++)
      f.at(0, 0, 0, (k + 0.5) * 45, () => {
        const out = (t: number) => t / Math.cos(Math.PI / 8)
        f.box(0, frieze.head + 0.01, out(frieze.r - 0.04), 0.1, 0.08, 0.07)
        f.box(0, frieze.head + 0.11, out(frieze.r - 0.095), 0.1, 0.11, 0.07)
        f.box(0, beam + 0.31, out(frieze.r + 0.05), 0.1, frieze.foot - beam - 0.32, 0.2)
      })
    const [, crown] = steps[steps.length - 1]
    f.use('metal', iron)
    f.lathe(
      0,
      0,
      [
        [crown - 0.05, 0],
        [crown - 0.05, 0.19],
        [crown + 0.03, 0.19],
        [crown + 0.03, 0],
      ],
      16,
    )
  })
}

// Straight on the frame of either door stands a triangle of glass, 1.9 m wide, its
// point 3.70 above the floor (GARVEST-1925). Bars fan out from the middle of
// its foot over a mesh of small bevelled panes set along both slopes (plate 154
// of La Construction moderne).
function impost(f: Form, z: number) {
  const foot = floor + 2.72,
    wide = 1,
    tall = 0.96,
    n = 8
  const at = (x: number, y: number, out = 0): XYZ => [x * wide, foot + y * tall, z - out]
  // Counted along the left slope and then down the right one.
  const mesh = (i: number, j: number): [number, number] => [(i + j) / n - 1, (i - j) / n]
  for (let i = 0; i < n; i++)
    for (let j = 0; j <= i; j++) {
      const ring = [mesh(i, j), mesh(i + 1, j), mesh(i + 1, j + 1)]
      if (j < i) ring.push(mesh(i, j + 1))
      const mid = ring.reduce(([x, y], [u, v]) => [x + u / ring.length, y + v / ring.length], [0, 0])
      // Daylight from the next room shows only in the panes at the top.
      const lit = mid[1] > 0.66
      f.use(
        lit ? 'milk' : 'glaze',
        lit ? 0x596160 : [0x55625e, 0x3a4643, 0x727d78, 0x47514b][(3 * i + 5 * j) % 4],
        f.vary(0.12),
      )
      // Each pane is ground to a flat field that leans its own way.
      const lean = 0.008 + 0.006 * f.random()
      const field = ring.map(([x, y], k): XYZ =>
        at(x + (mid[0] - x) * 0.24, y + (mid[1] - y) * 0.24, 0.006 + (k % 2 ? lean : 0)),
      )
      for (let k = 1; k < field.length - 1; k++) f.tri(field[0], field[k], field[k + 1])
      for (let k = 0; k < ring.length; k++) {
        const m = (k + 1) % ring.length
        f.quad(at(...ring[k]), at(...ring[m]), field[m], field[k])
      }
    }
  f.use('metal', 0x6b716c)
  for (let i = 1; i < n; i++) {
    f.bar(at(...mesh(i, 0), 0.008), at(...mesh(i, i), 0.008), 0.009, 0.012)
    f.bar(at(...mesh(i, i), 0.008), at(...mesh(n, i), 0.008), 0.009, 0.012)
  }
  f.use('oak', bog)
  f.worn(0.3, () => {
    for (const [x, y] of [
      [-0.68, 0.32],
      [-0.34, 0.66],
      [0, 1],
      [0.34, 0.66],
      [0.68, 0.32],
    ])
      f.bar(at(0, 0, 0.018), at(x, y, 0.018), 0.022, 0.03)
    for (const s of [-1, 1]) f.bar(at(s * 1.005, -0.01, 0.02), at(0, 1, 0.02), 0.055, 0.06)
    f.bar(at(-1.005, -0.01, 0.022), at(1.005, -0.01, 0.022), 0.06, 0.06)
  })
}

// Eight long facets side by side, each a ridge that ends in a small gilt point
// at the foot and at the head, where the end of the ridge slopes back.
function facets(f: Form, half: number) {
  const margin = 0.13,
    n = 8,
    w = (2 * (half - margin)) / n,
    deep = 0.075,
    hip = 0.17
  const { foot, head, r } = frieze
  for (let i = 0; i < n; i++) {
    const a = -half + margin + i * w,
      b = a + w,
      m = a + w / 2
    f.use('plaster', 0xe2ded6, f.vary(0.03))
    const low: XYZ = [m, foot + hip, r - deep],
      high: XYZ = [m, head - hip, r - deep]
    f.quad([b, foot, r], low, high, [b, head, r])
    f.quad([a, foot, r], [a, head, r], high, low)
    f.tri([a, foot, r], low, [b, foot, r])
    f.tri([a, head, r], [b, head, r], high)
    f.use('metal', gilt)
    for (const [[x, y, z], s] of [
      [low, 1],
      [high, -1],
    ] as [XYZ, number][])
      f.at(x, y, z, 0, () => {
        // A small pyramid astride the ridge, with its long end along it.
        const top: XYZ = [0, 0, -0.045],
          ring: XYZ[] = [
            [0.032, 0, 0.02],
            [0, s * 0.09, 0.006],
            [-0.032, 0, 0.02],
            [0, -s * 0.035, 0.012],
          ]
        for (let j = 0; j < 4; j++) {
          const [p, q] = [ring[j], ring[(j + 1) % 4]]
          if (s > 0) f.tri(top, p, q)
          else f.tri(top, q, p)
        }
      })
  }
}

// The ornament over a column: a gilt strip that turns the corner, six cones of
// cut crystal in pairs, and thin yellow leaves that rise and curl round them.
function cones(f: Form, r: number) {
  const { foot, head } = frieze,
    turn = Math.PI / 8,
    wide = 0.13
  f.use('metal', 0x7a5f30)
  const out: [number, number] = [wide * Math.cos(turn), -wide * Math.sin(turn)]
  for (const s of [-1, 1]) {
    const edge = (y: number): XYZ => [s * out[0], y, r - 0.012 + out[1]],
      fold = (y: number): XYZ => [0, y, r - 0.012]
    const pts: [XYZ, XYZ, XYZ, XYZ] = [fold(foot), edge(foot), edge(head), fold(head)]
    if (s > 0) f.quad(pts[3], pts[2], pts[1], pts[0])
    else f.quad(...pts)
  }
  for (let row = 0; row < 3; row++)
    for (const s of [-1, 1]) {
      const y = foot + 0.13 + row * 0.19,
        x = s * (0.062 - 0.008 * row)
      f.use('glaze', 0x87928f, f.vary(0.12))
      f.at(x, y, r - 0.13, row * 23, () =>
        f.lathe(
          0,
          0,
          [
            [0, 0.004],
            [0.02, 0.034],
            [0.045, 0.05],
            [0.055, 0.042],
            [0.08, 0.047],
            [0.09, 0.037],
            [0.115, 0.036],
            [0.125, 0.024],
            [0.165, 0.002],
          ],
          9,
        ),
      )
    }
  // Thin ribbons on edge. From the floor they are dark loops that stand well
  // off the wall, three ranks to a side, over a spray of leaves at the foot.
  const ribbon = (line: XYZ[], broad: number) => {
    for (let j = 1; j < line.length; j++) {
      const [a, b] = [line[j - 1], line[j]],
        [u, v] = [j - 1, j].map(
          (k) => broad * Math.sin(Math.PI * (0.12 + (0.84 * k) / (line.length - 1))),
        )
      const p: XYZ = [a[0], a[1], a[2] - u],
        q: XYZ = [a[0], a[1], a[2] + u],
        c: XYZ = [b[0], b[1], b[2] + v],
        d: XYZ = [b[0], b[1], b[2] - v]
      f.quad(p, q, c, d)
      const back = ([x, y, z]: XYZ): XYZ => [x + 0.003 * Math.sign(x || 1), y, z]
      f.quad(back(d), back(c), back(q), back(p))
    }
  }
  const tall = head - foot
  for (const s of [-1, 1]) {
    for (let rank = 0; rank < 3; rank++)
      for (const [wide, deep, up] of [
        [0.165, 0.1, 0],
        [0.115, 0.17, 0.03],
        [0.075, 0.21, -0.02],
      ]) {
        const from = foot + (0.05 + 0.29 * rank + up) * tall,
          reach = (0.33 + 0.03 * f.random()) * tall
        f.use('metal', 0x6d5a28, f.vary(0.12))
        const line: XYZ[] = []
        for (let k = 0; k <= 12; k++) {
          const t = k / 12
          // Out from the stem, round the cone, and back in with the tip curled under.
          const a = t * Math.PI * 1.22,
            loop = Math.min(a, Math.PI),
            tip = Math.max(0, a - Math.PI)
          line.push([
            s * (0.012 + wide * Math.sin(loop) + 0.09 * tip),
            from + (reach / 2) * (1 - Math.cos(loop)) - 0.07 * tip,
            r - 0.03 - deep * (0.35 + 0.65 * Math.sin(loop)),
          ])
        }
        ribbon(line, 0.02)
      }
    for (let i = 0; i < 5; i++) {
      const a = 0.25 + i * 0.27
      f.use('metal', 0x6d5a28, f.vary(0.12))
      ribbon(
        [0, 0.35, 0.7, 1].map((t): XYZ => [
          s * (0.01 + 0.17 * t * Math.sin(a)),
          foot + 0.015 + 0.15 * t * Math.cos(a) + 0.02 * t * t,
          r - 0.05 - 0.1 * t,
        ]),
        0.011,
      )
    }
  }
  f.use('metal', 0x4c4021)
  f.tube(
    [
      [0, foot + 0.01, r - 0.06],
      [0, foot + 0.5 * tall, r - 0.08],
      [0, head - 0.06, r - 0.06],
    ],
    0.009,
    6,
  )
}

// Zofia Stryjeńska's The Twelve Months, copied by tools/polish_hall.py. Six of
// the eight walls carry two months each. No open photograph shows September
// and October, so that wall has her wreaths and pilasters on blue, and no figures.
const months: Record<number, string> = {
  1: 'may',
  2: 'march',
  3: 'january',
  5: 'november',
  6: 'september',
  7: 'july',
}
export function hallPaintings() {
  // The cameras of A73293 and A45684S, solved on the pillars and corners, both
  // see the paint 3.9 wide, and from the panelling to the ceiling.
  const w = 3.9,
    h = ceiling - floor - rail
  const outline: [number, number][] = [
    [-w / 2, 0],
    [w / 2, 0],
    [w / 2, h],
    [-w / 2, h],
  ]
  for (const [k, name] of Object.entries(months))
    group(0, 0, poland.tower, -Number(k) * 45, () =>
      group(0, 0, wall - 0.03, 180, () =>
        painting('polish-' + name, outline, 0, ceiling - h, 0, { tone: 0x5b4c33 }),
      ),
    )
  // Over and beside the doors, open round the frame and its gable. The plate of
  // the garden side shows flowers there. Nobody photographed the other.
  const frame = 2.72 - rail
  const round: [number, number][] = [
    [-w / 2, 0],
    [-1.02, 0],
    [-1.02, frame],
    [0, frame + 0.96],
    [1.02, frame],
    [1.02, 0],
    [w / 2, 0],
    [w / 2, h],
    [-w / 2, h],
  ]
  for (const [k, name] of [
    [0, 'front'],
    [4, 'garden'],
  ] as const)
    group(0, 0, poland.tower, -k * 45, () =>
      group(0, 0, wall - 0.03, 180, () =>
        painting('polish-door-' + name, round, 0, ceiling - h, 0, { tone: 0x8a7440 }),
      ),
    )
}

// The salon d'honneur below the lantern, from A45684S, A45685S and A73293:
// carved black columns under the corners of the tower, an aisle with a grey
// ceiling on black beams, dark panelling and a patterned floor of parquet.
// The two colour plates, solved together on pillars, corners, floor and rail with
// the wall where the section's plan has it, put the ceiling 4.86 above the floor,
// give or take 0.05. That is all that fits under the coping.
const wall = 4.86,
  ceiling = 5.2,
  beam = ceiling - 0.12
// The panelling is 1.18 m high: both photographs show the floor 14 cm closer to
// the paintings than the first measurement had it.
const rail = 1.18
// The pillars stand 3.65 m from the middle and the beams on them reach a little
// inside the lantern's kerb. A73293 and A45684S agree on this within 0.16 m.
const ring = 3.65
// Black oak, raised from the Vistula after centuries under water. The section's
// own catalogue names it for the eight columns.
const bog = 0x191a1c,
  // The carved pillars are waxed and dusty, and show their cuts by a soft sheen.
  waxed = 0x27292d,
  limed = 0x9c8a6b
function hall(f: Form) {
  const tan = Math.tan(Math.PI / 8)
  for (let k = 0; k < 8; k++) {
    f.at(0, 0, poland.tower, k * 45, () => {
      const half = wall * tan,
        inner = ring * tan,
        open = k % 4 === 0
      // The stepped beam between two columns, three boards deep. Sunlight
      // catches the upper edge of each.
      const long = (ring - 0.15) * tan - 0.002
      // Mitred at the corners, where the block covers the joint.
      const shape = ([x, y, z]: XYZ): XYZ => [(x * z) / (ring - 0.15), y, z]
      f.use('oak', bog)
      plank(f, [-long, long], [beam, beam + 0.055], [ring - 0.41, ring - 0.18], { round: 0.004, shape })
      plank(f, [-long, long], [beam + 0.055, beam + 0.2], [ring - 0.44, ring - 0.18], {
        round: 0.005,
        shape,
      })
      plank(f, [-long, long], [beam + 0.2, beam + 0.34], [ring - 0.49, ring - 0.15], {
        round: 0.005,
        shape,
      })
      // Close the ledge between the beam and the kerb above it.
      f.use('oak', bog)
      f.box(0, beam + 0.3, (ring + kerb) / 2 - 0.1, 2 * kerb * tan, 0.17, kerb - ring + 0.12)
      f.use('plaster', 0xa5a199)
      f.quad(
        [-inner, ceiling, ring - 0.2],
        [inner, ceiling, ring - 0.2],
        [half, ceiling, wall],
        [-half, ceiling, wall],
      )
      // Boards over it that run on past the wall inside the roof. The sun in here
      // is soft by 30 cm, so a ceiling that ends at the wall lets it in there.
      f.use('wood', 0x2b2622)
      const past = wall + 0.3
      f.quad(
        [-inner, ceiling + 0.035, ring - 0.2],
        [inner, ceiling + 0.035, ring - 0.2],
        [past * tan, ceiling + 0.035, past],
        [-past * tan, ceiling + 0.035, past],
      )
      // A rough wall behind the panels turns every corner in one piece.
      f.use('plaster', 0x4c352c)
      const outer = half + 0.12
      const back = wall + 0.1
      // Up to the zinc, or the sun finds a way in along the ceiling.
      const crest = ceiling + (open ? 0.09 : 0.045)
      // Over the doors each layer is one piece from corner to corner. The upright
      // end of a shorter one drew a hairline through the paint before it.
      const over = floor + 2.68
      if (open) {
        for (const s of [-1, 1])
          f.box((s * (outer + 1)) / 2, floor - lap, back, outer - 1, over - floor + lap, 0.16)
        f.box(0, over, back, 2 * outer, crest - over, 0.16)
        // The hallway from the front is pale plaster on this side as well.
        if (!k) {
          f.use('plaster', shade)
          for (const s of [-1, 1]) f.box(s * 1.34, floor, wall + 0.187, 0.64, over - floor, 0.014, 0.001)
          f.box(0, over, wall + 0.187, 3.32, head - over + lap, 0.014, 0.001)
          f.use('plaster', 0x4c352c)
        }
      } else f.box(0, floor - lap, back, 2 * outer, crest - floor + lap, 0.16)
      const side = open ? half - 1 : 2 * half
      for (const x of open ? [half - side / 2, side / 2 - half] : [0]) {
        dado(f, x, side)
        f.use('plaster', 0x4c352c)
        f.box(x, floor + rail, wall, side, (open ? over : ceiling) - floor - rail, 0.04)
      }
      // The walls across from each other in the middle hold a table, not a bench.
      if (!open) f.at(0, floor, wall - 0.03, 180, () => (k % 4 === 2 ? table(f) : bench(f)))
      f.use('oak', bog)
      if (open) {
        f.use('plaster', 0x7d6650)
        f.box(0, over, wall, 2 * half, ceiling - over, 0.04)
        impost(f, wall - 0.026)
      }
      const [from, to]: XYZ[] = [
        [half, beam + 0.05, wall],
        [inner, beam + 0.05, ring - 0.2],
      ]
      // Nobody polishes the wood in the corners, so it hardly shines.
      f.worn(0.15, () => {
        f.board([to[0] - from[0], 0, to[2] - from[2]], () => f.bar(from, to, 0.16, 0.14))
        plank(f, [half - 0.08, half + 0.02], [floor, beam], [wall - 0.08, wall + 0.02], {
          grain: 'y',
          round: 0.004,
        })
      })
    })
    const turn = ((k + 0.5) * Math.PI) / 4,
      r = (ring - 0.3) / Math.cos(Math.PI / 8)
    f.use('oak', waxed, f.vary(0.12))
    f.at(r * Math.sin(turn), 0, poland.tower + r * Math.cos(turn), ((k + 0.5) * 45 + 180) % 360, () =>
      column(f, floor, beam),
    )
    // A square block over each column stops the beams, in both plates.
    f.use('oak', bog, f.vary(0.1))
    const block = 0.235
    f.at(r * Math.sin(turn), 0, poland.tower + r * Math.cos(turn), ((k + 0.5) * 45 + 180) % 360, () =>
      f.worn(0.2, () =>
        plank(f, [-block, block], [beam + 0.002, beam + 0.352], [-0.12, 0.3], {
          grain: 'y',
          round: 0.008,
        }),
      ),
    )
    // A small glass bowl under the ceiling of every bay.
    f.at(0, 0, poland.tower, k * 45, () => {
      const [z, y] = [(wall + ring - 0.2) / 2, ceiling]
      const lamp = (low: number, high: number, a: number, b: number) =>
        f.lathe(
          0,
          z,
          [
            [y - low, a],
            [y - high, b],
          ],
          20,
        )
      f.use('metal', 0x2a2723)
      lamp(0.03, 0, 0.115, 0.115)
      f.use('metal', 0x4b463d)
      for (let i = 0; i < 6; i++) {
        const [a, b] = [(i * Math.PI) / 12, ((i + 1) * Math.PI) / 12]
        lamp(
          0.03 + 0.1 * Math.sin(b),
          0.03 + 0.1 * Math.sin(a),
          0.108 * Math.cos(b),
          0.108 * Math.cos(a),
        )
      }
    })
  }
  f.at(0, 0, poland.tower, 0, () => hallFloor(f))
  // Glazed double doors stand open into the hall at either end. A45684S shows a
  // leaf of the front pair and GARVEST-1925 both of the garden pair, folded
  // further back.
  for (const [turn, ajar] of [
    [0, 97],
    [180, 114],
  ])
    f.at(0, 0, poland.tower, turn, () => {
      f.use('oak', bog, f.vary(0.1))
      for (const s of [-1, 1])
        plank(
          f,
          [s * 0.995 - 0.035, s * 0.995 + 0.035],
          [floor + 0.02, floor + 2.72],
          [wall - 0.07, wall + 0.2],
          { grain: 'y', round: 0.004, bow: 0 },
        )
      plank(f, [-0.9602, 0.9602], [floor + 2.6, floor + 2.72], [wall - 0.068, wall + 0.198], {
        round: 0.004,
        bow: 0,
      })
      for (const s of [-1, 1])
        f.at(s * 0.95, floor + 0.03, wall - 0.1, s > 0 ? ajar - 180 : -ajar, () => leaf(f))
    })
}
// One leaf from its hinge along x: four rows of clear glass, in each two slanting
// bars that rise from the middle.
function leaf(f: Form) {
  const [w, h, d] = [0.9, 2.54, 0.024]
  const rows = [0.17, 0.73, 1.28, 1.83, h - 0.16]
  const board = (x: number[], y: number[], grain: 'x' | 'y', z = d) => {
    f.use('oak', bog, f.vary(0.12))
    plank(f, [x[0], x[1]], [y[0], y[1]], [-z, z], { grain, round: 0.003 })
  }
  f.worn(0.65, () => {
    for (const x of [0, w - 0.105]) board([x, x + 0.105], [0, h], 'y')
    board([0.1052, w - 0.10502], [0, rows[0]], 'x', d - 0.001)
    board([0.1052, w - 0.10502], [rows[4], h], 'x', d - 0.001)
    for (const y of rows.slice(1, 4)) board([0.1052, w - 0.10502], [y - 0.014, y + 0.014], 'x', 0.017)
    board([w / 2 - 0.014, w / 2 + 0.014], [rows[0], rows[4]], 'y', 0.016)
  })
  for (const i of [0, 1, 2, 3])
    for (const s of [-1, 1]) {
      f.use('oak', bog, f.vary(0.12))
      const [from, to]: XYZ[] = [
        [w / 2, rows[i], 0],
        [w / 2 + s * (w / 2 - 0.105), rows[i + 1], 0],
      ]
      f.board([to[0] - from[0], to[1] - from[1], 0], () => f.bar(from, to, 0.026, 0.028))
    }
  f.use('pane', 0xb9c2bd)
  f.quad([0.105, rows[0], 0], [w - 0.105, rows[0], 0], [w - 0.105, rows[4], 0], [0.105, rows[4], 0])
  // A turned nickel knob on either side.
  f.use('metal', 0x55524c)
  for (const s of [-1, 1]) knob(f, w - 0.055, 1.01, s * d, s)
}
// Rings of a turned knob, standing out along z.
function knob(f: Form, x: number, y: number, z: number, s: number) {
  const cut = [
    [0, 0.031],
    [0.006, 0.03],
    [0.009, 0.013],
    [0.03, 0.012],
    [0.036, 0.024],
    [0.047, 0.031],
    [0.058, 0.027],
    [0.063, 0.012],
    [0.064, 0],
  ]
  const n = 18
  const at = (i: number, j: number): XYZ => {
    const a = (i * 2 * Math.PI * s) / n
    return [x + cut[j][1] * Math.cos(a), y + cut[j][1] * Math.sin(a), z + s * cut[j][0]]
  }
  for (let j = 0; j < cut.length - 1; j++)
    for (let i = 0; i < n; i++) f.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1))
}
// Boards of a wall are tongued into each other. Butted edges let light through.
const seam = 0.0006
// Black panelling of upright boards between a rail and a plinth.
function dado(f: Form, x: number, side: number) {
  const [l, r] = [x - side / 2, x + side / 2]
  f.use('oak', bog)
  const n = Math.max(1, Math.round(side / 0.29))
  for (let i = 0; i < n; i++) {
    const at = (j: number) => l + (side * j) / n
    f.use('oak', bog, f.vary(0.16))
    plank(
      f,
      [at(i) - seam, at(i + 1) + seam],
      [floor + 0.15, floor + rail - 0.12],
      [wall - 0.03, wall],
      {
        grain: 'y',
        round: 0.002,
        bow: 0,
      },
    )
  }
  f.use('oak', bog, 0.5)
  // Close the hairs between the boards. Daylight would shine through.
  f.box(x, floor, wall + 0.012, side, rail - 0.02, 0.03)
  f.use('oak', bog)
  f.worn(0.4, () => plank(f, [l, r], [floor, floor + 0.2], [wall - 0.055, wall], { round: 0.004 }))
  plank(f, [l, r], [floor + rail - 0.15, floor + rail - 0.02], [wall - 0.055, wall], { round: 0.003 })
  f.worn(0.65, () =>
    plank(f, [l, r], [floor + rail - 0.02, floor + rail + 0.005], [wall - 0.085, wall], {
      round: 0.006,
    }),
  )
}
// Eight-sided shaft. A73293, A45684S and A45685S show every face cut into a row
// of twelve sunk pyramids over a plain foot, then a string of beads and a
// plain collar. A face is 38 hundredths as wide as a pyramid is tall.
function column(f: Form, y0: number, y1: number) {
  const R = 0.168,
    half = R * Math.sin(Math.PI / 8),
    apothem = R * Math.cos(Math.PI / 8),
    tan8 = Math.tan(Math.PI / 8)
  const foot = y0 + 0.31,
    neck = y1 - 0.25,
    tall = (neck - foot) / 12
  // One trunk, whittled by hand, so no crest is quite level.
  const level = Array.from(
    { length: 13 },
    (_, k) => foot + k * tall + (k % 12 ? 0.006 * (f.random() - 0.5) : 0),
  )
  const face = (i: number, out: number) => {
    const a = (i * Math.PI) / 4,
      [c, s] = [Math.cos(a), Math.sin(a)]
    return (u: number, v: number, w: number): XYZ => [
      s * (apothem + out - w) + c * u,
      v,
      c * (apothem + out - w) - s * u,
    ]
  }
  f.board([0, 1, 0], () => {
    for (let i = 0; i < 8; i++) {
      const at = face(i, 0)
      for (let k = 0; k < 12; k++) hollow(f, [-half, half], [level[k], level[k + 1]], 0.031, at)
      const plain = (low: number, high: number, w = half, spot = at) =>
        f.quad(spot(-w, low, 0), spot(w, low, 0), spot(w, high, 0), spot(-w, high, 0))
      f.worn(0.2, () => plain(y0, y0 + 0.05))
      f.worn(0.4, () => plain(y0 + 0.05, foot))
      // The head, from the far column of A73293: a plain band, a skirt of rings
      // that flares over it, a slimmer block, and a row of points under the beam.
      plain(neck, neck + 0.045)
      const course = (y: number, out: number): [XYZ, XYZ] => {
        const w = half + out * tan8,
          spot = face(i, out)
        return [spot(-w, y, 0), spot(w, y, 0)]
      }
      const steps: [number, number][] = [
        [0.045, 0],
        [0.047, -0.008],
        [0.112, -0.016],
        [0.114, -0.007],
        [0.124, -0.007],
        [0.126, -0.014],
        [0.214, -0.014],
        [0.216, -0.034],
        [y1 - neck, -0.034],
      ]
      steps.slice(1).forEach(([y, out], k) => {
        const [y0, before] = steps[k]
        const [a, b] = course(neck + y0, before),
          [d, c] = course(neck + y, out)
        f.worn(k === 1 || k > 5 ? 0.05 : 0.5, () => f.quad(a, b, c, d))
      })
      const top = face(i, -0.014),
        w = half - 0.014 * tan8
      for (let n = 0; n < 3; n++) {
        const [l, r] = [w * ((2 * n) / 3 - 1), w * ((2 * n + 2) / 3 - 1)],
          m = (l + r) / 2
        const [a, b, c, d] = [
          top(l, neck + 0.214, 0),
          top(r, neck + 0.214, 0),
          top(m, y1 - 0.003, 0.004),
          top(m, neck + 0.214, 0.019),
        ]
        f.tri(a, b, c)
        f.tri(b, d, c)
        f.tri(d, a, c)
      }
    }
  })
  // Carved rings with a bar between them, left paler than the shaft.
  f.use('oak', 0x55544e)
  f.board([0, 1, 0], () => {
    for (let i = 0; i < 8; i++) {
      const [low, high] = [face(i, 0.006), face(i, -0.012)]
      const at = (u: number, v: number, w: number): XYZ => {
        const t = (v - neck - 0.045) / 0.07,
          [a, b] = [low(u, v, w), high(u, v, w)]
        return [a[0] + (b[0] - a[0]) * t, v, a[2] + (b[2] - a[2]) * t]
      }
      for (let b = 0; b < 2; b++) {
        const u = half * (b - 0.5)
        ringlet(f, at, u, neck + 0.078, 0.02, 0.029)
        bead(f, at, u + half / 2, neck + 0.08, 0.0044, 0.027)
      }
    }
  })
}
// An open oval ring, half sunk in the face.
function ringlet(
  f: Form,
  at: (u: number, v: number, w: number) => XYZ,
  u: number,
  v: number,
  w: number,
  h: number,
) {
  const [n, m, r] = [14, 5, 0.0058]
  const point = (i: number, j: number, k = 1) => {
    const a = (i * 2 * Math.PI) / n,
      b = (j * Math.PI) / m
    const out = -Math.cos(b) * r * k
    return at(u + Math.cos(a) * (w - r + out), v + Math.sin(a) * (h - r + out), -Math.sin(b) * r * k)
  }
  const normal = (i: number, j: number) =>
    new T.Vector3(...point(i, j, 2)).sub(new T.Vector3(...point(i, j))).normalize()
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const four = [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ] as const
      const [a, b, c, d] = four.map(([x, y]) => point(x, y))
      const [e, g, o, q] = four.map(([x, y]) => normal(x, y))
      // Which way round depends on the face, so let the normals decide.
      const turned = new T.Vector3(...b)
        .sub(new T.Vector3(...a))
        .cross(new T.Vector3(...c).sub(new T.Vector3(...a)))
        .dot(e)
      if (turned > 0) {
        f.tri(a, b, c, [e, g, o])
        f.tri(a, c, d, [e, o, q])
      } else {
        f.tri(a, c, b, [e, o, g])
        f.tri(a, d, c, [e, q, o])
      }
    }
}
function bead(
  f: Form,
  at: (u: number, v: number, w: number) => XYZ,
  u: number,
  v: number,
  w: number,
  h: number,
) {
  const n = 8,
    rings = 3
  const point = (i: number, j: number) => {
    const a = (i * 2 * Math.PI) / n,
      b = (j * Math.PI) / 2 / rings
    const [x, y, z] = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)]
    const p = at(u + x * w, v + y * h, -z * w),
      q = at(u + x * w * 2, v + y * h + (y * w * w) / h, -z * w * 2)
    return { p, n: new T.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize() }
  }
  for (let j = 0; j < rings; j++)
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)]
      f.tri(a.p, b.p, c.p, [a.n, b.n, c.n])
      f.tri(a.p, c.p, d.p, [a.n, c.n, d.n])
    }
}

// The parquet by Rudolf Brothers of Warsaw, read off A73293 and A45684S by
// laying both on the plan. The two agree once one is mirrored. The strip
// down the middle carried a grey runner in July 1925, so what lies under it is
// not known, and neither is the width of a block. The rest is repeated by
// symmetry, and the shapes along the axis are partly inferred.
function hallFloor(f: Form) {
  // Read off both photographs, laid flat with the floor at its right height.
  const y = floor + 0.02
  const g = (k: number) => 1.623 + 0.427 * k
  // The benches keep daylight off the boards beneath them, and nobody sweeps
  // there either.
  const hidden = (x: number, z: number) => {
    let dark = 0
    for (const k of [1, 2, 3, 5, 6, 7]) {
      const a = (k * Math.PI) / 4,
        out = wall - 0.03 - (x * Math.sin(a) + z * Math.cos(a)),
        side = Math.abs(x * Math.cos(a) - z * Math.sin(a))
      const ends = T.MathUtils.smoothstep(1.34 - side, 0, 0.32),
        front = T.MathUtils.smoothstep(0.84 - out, 0, 0.3)
      if (out > -0.1) dark = Math.max(dark, ends * front)
    }
    // A season of visitors has scuffed the polish in patches.
    const scuff =
      Math.sin(2.1 * x + 1.3 * Math.sin(1.7 * z)) * Math.sin(1.9 * z + 1.1 * Math.sin(2.3 * x)) +
      0.6 * Math.sin(5.3 * x + 2 * z) * Math.sin(4.7 * z - 1.6 * x)
    return (0.5 - 0.13 * T.MathUtils.smoothstep(scuff, -0.2, 0.9)) * (1 - dark)
  }
  type Field = { at: [number, number][]; lay: Laying }
  const strips = (colour: number, turn: number): Laying => ({ colour, turn, width: 0.068, length: 0.74 })
  const pale = 0x756b58,
    mid = 0x574d40,
    brown = 0x473e34,
    dark = 0x252422
  const chequer: Laying = { colour: brown, turn: 45, width: 0.135, length: 0.135, chequer: true }
  // One eighth of the floor, from the x axis to the diagonal.
  const shapes: Field[] = [
    {
      at: [
        [g(0), g(0)],
        [g(1), g(0)],
        [g(1), g(1)],
        [g(0), g(1)],
      ],
      // Pieces that cross the diagonal are laid along or across it, so that
      // their two halves join without a mitre.
      lay: strips(pale, 45),
    },
    {
      at: [
        [g(1), g(1)],
        [g(1), g(0)],
        [g(2), g(0)],
      ],
      lay: strips(brown, 90),
    },
    {
      at: [
        [g(1), g(1)],
        [g(2), g(0)],
        [g(2), g(1)],
      ],
      lay: strips(pale, 0),
    },
    {
      at: [
        [g(1), g(2)],
        [g(1), g(1)],
        [g(2), g(1)],
      ],
      lay: strips(brown, 135),
    },
    {
      at: [
        [g(1), g(2)],
        [g(2), g(1)],
        [g(2), g(2)],
      ],
      lay: strips(pale, 135),
    },
    {
      at: [
        [g(2), g(1)],
        [g(2), g(0)],
        [g(3), g(0)],
      ],
      lay: strips(mid, 90),
    },
    {
      at: [
        [g(2), g(1)],
        [g(3), g(0)],
        [g(3), g(1)],
      ],
      lay: strips(dark, 0),
    },
    {
      at: [
        [1.72, 1.1],
        [2.6, 1.05],
        [3.15, 1.42],
        [g(2), g(0)],
      ],
      lay: strips(dark, 24),
    },
    {
      at: [
        [g(2), g(0)],
        [1.72, 1.1],
        [1.45, 1.17],
      ],
      lay: strips(mid, 27),
    },
    {
      at: [
        [g(2), g(0)],
        [1.45, 1.17],
        [g(0), g(0)],
      ],
      lay: strips(brown, 90),
    },
    {
      at: [
        [2.6, 1.05],
        [3.2, 0.8],
        [3.15, 1.42],
      ],
      lay: strips(mid, 62),
    },
    {
      at: [
        [4.0, 1.1],
        [3.66, 0],
        [4.36, 0],
      ],
      lay: strips(pale, 90),
    },
    {
      at: [
        [3.65, 1.6],
        [4.3, 1.75],
        [4.4, 2.3],
        [3.85, 2.18],
      ],
      lay: strips(dark, 18),
    },
    // One pale band runs from column to column past the feet of each bench.
    {
      at: [
        [2.72, 2.72],
        [3.85, 2.18],
        [4.4, 2.3],
        [3.44, 3.44],
      ],
      lay: strips(pale, 157),
    },
  ]
  const edge = Array.from({ length: 8 }, (_, i): [number, number] => {
    const a = ((i + 0.5) * Math.PI) / 4,
      r = (wall + 0.02) / Math.cos(Math.PI / 8)
    return [r * Math.sin(a), r * Math.cos(a)]
  })
  const wedge: [number, number][] = [
    [0, 0],
    [6, 0],
    [6, 6],
  ]
  const field = common(wedge, edge)!
  // Each piece gives way to those before it. Two boards in one place would flicker.
  let rest = [field.slice()]
  const grown = shapes.map((s) => {
    const mine = rest.map((left) => common(left, s.at)).filter((piece) => piece !== undefined)
    rest = without(rest, [...s.at])
    return { lay: s.lay, pieces: mine }
  })
  const lay = (pieces: (readonly [number, number])[][], how: Laying) => {
    for (const swap of [false, true])
      for (const sx of [1, -1])
        for (const sz of [1, -1]) {
          const to = ([x, z]: readonly [number, number]): readonly [number, number] =>
            swap ? [sx * z, sz * x] : [sx * x, sz * z]
          const t = (how.turn * Math.PI) / 180,
            [u, v] = to([Math.cos(t), Math.sin(t)])
          parquet(
            f,
            y,
            pieces.map((p) => p.map(to)),
            {
              ...how,
              turn: (Math.atan2(v, u) * 180) / Math.PI,
            },
            hidden,
          )
        }
  }
  for (const { pieces, lay: how } of grown) if (pieces.length) lay(pieces, how)
  lay(rest, chequer)
  runner(f, y)
}
// Wool drugget from door to door, as wide as the passage. It lies a little
// uneven, and a summer of visitors has marked it along the way they walked.
function runner(f: Form, y: number) {
  const half = 1.14,
    long = wall + 0.02,
    [nx, nz] = [20, 90]
  const lift = (x: number, z: number) =>
    y +
    0.007 +
    0.0016 * Math.sin(2.3 * z + 1.7 * Math.sin(1.9 * x)) +
    0.0012 * Math.sin(5.1 * z - 3.3 * x) +
    0.0009 * Math.sin(13 * x + 2 * Math.sin(z))
  const wander = (z: number) => 0.008 * Math.sin(0.9 * z + 1) + 0.004 * Math.sin(3.7 * z)
  const at = (i: number, j: number): XYZ => {
    const z = long * ((2 * j) / nz - 1),
      x = half * ((2 * i) / nx - 1) + wander(z)
    return [x, lift(x, z), z]
  }
  f.use('drugget', 0x56534f)
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const [a, b, c, d] = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]
      const n = [a, b, c, d].map(([x, , z]) => {
        const e = 0.02
        return new T.Vector3(
          lift(x - e, z) - lift(x + e, z),
          2 * e,
          lift(x, z - e) - lift(x, z + e),
        ).normalize()
      })
      f.tri(a, b, c, [n[0], n[1], n[2]])
      f.tri(a, c, d, [n[0], n[2], n[3]])
    }
    for (const i of [0, nx]) {
      const [a, b] = i ? [at(i, j + 1), at(i, j)] : [at(i, j), at(i, j + 1)]
      f.quad([a[0], y - 0.002, a[2]], [b[0], y - 0.002, b[2]], b, a)
    }
  }
}

// Three folded storeys on an octagon of posts. The valleys sit inside the
// line of posts, so every bay is two leaning triangles and a clear diamond.
// The spire ends 21 m up, as three photographs give it for the length on the
// plans. The section's catalogue says 23.
function tower(f: Form) {
  const tiers = [
    { r: 3.637, valley: 2.337, foot: 5.2, eave: 10.744, low: 5.2 },
    { r: 2.27, valley: 1.46, foot: 12.053, eave: 15.107, low: 10.744 },
    { r: 1.208, valley: 0.779, foot: 15.983, eave: 18.408, low: 15.107 },
  ]
  f.at(0, 0, poland.tower, 0, () => {
    for (const [i, t] of tiers.entries()) {
      const above = tiers[i + 1] ?? { r: 0.407, foot: 18.903 }
      const inner = tiers[i - 1]?.valley ?? t.valley
      for (let k = 0; k < 8; k++) {
        const a = k * 45 + 22.5
        const post = (n: number, y: number) => circle(t.r, a + n * 45, y)
        const v = circle(t.valley, a + 22.5, t.eave),
          foot = circle(inner, a + 22.5, i ? t.low : t.foot)
        const ends: [XYZ, XYZ][] = [
          [post(0, t.foot), post(0, t.eave)],
          [post(1, t.foot), post(1, t.eave)],
        ]
        // Lozenges about 10 by 23 cm: some seventeen cross the broad diamond of
        // the middle storey on A45411S.
        const cell = 0.093
        // Each bay starts its lozenges elsewhere, so that the near and far sides
        // do not weave a regular pattern.
        const slip = f.random()
        // Corners of a facet of glass, each with its place among the iron ribs.
        // The ribs are narrower than a pixel from the ground, so the glass draws
        // them. They run on through the diamond, parallel to its upper sides.
        const pane = (...at: [XYZ, XYZ][]) => {
          f.use('lattice', 0xffffff)
          const u = (s: XYZ) => Math.hypot(s[0] - ends[0][0][0], s[2] - ends[0][0][2]) / cell
          const [c0, c1, c2] = at.map(([s]) => s)
          const uv = [c0, c1, c2].flatMap((s) => [u(s) + slip, (s[1] - t.foot) / (cell * 2.2)])
          f.tri(
            c0,
            c1,
            c2,
            undefined,
            uv,
            at.map(([, tint]) => tint),
          )
        }
        const [[p, pTop], [q, qTop]] = ends
        pane([p, [0, 1, 0]], [v, [1, 1, 0]], [pTop, [0.5, 1, 0.5]])
        pane([qTop, [0.5, 1, 0.5]], [v, [1, 1, 0]], [q, [0, 1, 0]])
        pane([q, [0, 1, 1]], [v, [0, 1, 0]], [p, [1, 1, 0]])
        if (i) {
          const mid: XYZ = [(p[0] + q[0]) / 2, p[1], (p[2] + q[2]) / 2]
          const low = 0.5 * (1 + (t.foot - t.low) / (t.eave - t.foot))
          pane([p, [1, 0, 0]], [foot, [low, 0, low]], [mid, [0.5, 1, 0.5]])
          pane([mid, [0.5, 1, 0.5]], [foot, [low, 0, low]], [q, [0, 0, 1]])
        }
        // Main bars between the facets. The glass draws those along the zinc.
        const out = circle(1, a + 22.5, 0.2),
          corner = circle(1, a, 0.2)
        f.use('metal', iron)
        const w = 0.062 - 0.012 * i
        f.steady(out, 0.9, () => {
          for (const [p, q] of ends) {
            f.bar(p, v, w)
            f.bar(v, q, w * 0.9)
          }
        })
        f.use('metal', 0x9aa09a)
        f.steady(corner, 0.75, () => f.tube(ends[0].slice() as XYZ[], 0.062 - 0.01 * i, 6))
        // Zinc fall from each valley to the storey above.
        const apex = circle(above.r, a, above.foot)
        const next = circle(above.r, a + 45, above.foot)
        f.use('zinc', leaded, 0.95 + 0.1 * f.random())
        f.tri(ends[0][1], v, apex)
        f.use('zinc', leaded, 0.95 + 0.1 * f.random())
        f.tri(v, ends[1][1], next)
        // The same sheets from below. Without them the sky stood open in the
        // hall between one storey and the next.
        // They are dull: a low sun through the glass opposite made them look like holes.
        const under = ([x, y, z]: XYZ): XYZ => [x * 0.99, y - 0.03, z * 0.99]
        f.use('zinc', leaded, 0.22)
        f.tri(under(v), under(ends[0][1]), under(apex))
        f.tri(under(ends[1][1]), under(v), under(next))
        if (i === tiers.length - 1) f.tri(under(next), under(v), under(apex))
        // Between two falls the glass of the next storey comes down to the
        // valley. Only the spire has no glass there. Zinc in the same plane
        // would flicker through it.
        if (i === tiers.length - 1) f.tri(v, next, apex)
        f.use('metal', 0x424b47)
        f.steady(out, 0.9, () => {
          f.bar(ends[0][1], v, 0.075, 0.055)
          f.bar(v, ends[1][1], 0.075, 0.055)
        })
        f.steady(corner, 0.9, () => f.bar(ends[0][1], apex, 0.05))
        const [x, y, z] = ends[0][1]
        f.steady(corner, 0.65, () => finial(f, x, y - 0.165, z, [1.37, 1.06, 0.84][i]))
      }
    }
    f.use('zinc', leaded)
    for (let k = 0; k < 8; k++) {
      const p = circle(0.407, k * 45 + 22.5, 18.904),
        q = circle(0.407, k * 45 + 67.5, 18.904)
      f.use('zinc', leaded, k % 2 ? 0.92 : 1.06)
      f.tri(p, q, [0, 20.851, 0])
      f.tri([q[0] * 0.95, q[1], q[2] * 0.95], [p[0] * 0.95, p[1], p[2] * 0.95], [0, 20.75, 0])
    }
    finial(f, 0, 20.674, 0, 1.64, true)
  })
}

// Ways into the hall from both doors. Their length follows from the plan. No
// photograph shows their walls, so they stay plain. Every part runs a few
// centimetres into the next: where two only met, daylight drew bright seams.
const lap = 0.08
function passages(f: Form) {
  const near = poland.tower + wall,
    far = poland.tower - wall
  // Rough floor and roof boards that nobody sees. They close the space around
  // the rooms, since the sheets of zinc outside have no underside.
  const front = -0.7,
    rear = poland.court + 0.02
  const rough = (from: number, to: number, w: number, y: number, h: number) =>
    f.box(0, y, (from + to) / 2, w, h, from - to)
  f.use('wood', 0x2b2622)
  rough(-0.9, rear, 2 * poland.half - 0.4, 0.2, floor - 0.23)
  rough(-0.9, poland.tower + kerb + 0.1, 2 * poland.half - 0.5, 5.212, 0.03)
  rough(poland.tower - kerb - 0.1, rear, 2 * poland.half - 0.5, 5.212, 0.03)
  const lined = (x: number, from: number, to: number, height: number, wash: number, tiled = false) => {
    const z = (from + to) / 2,
      d = from - to
    for (const s of [-1, 1]) {
      f.use('plaster', wash)
      f.box(s * (x + 0.08), floor - lap, z, 0.16, height - floor + 2 * lap, d)
      f.use('oak', bog)
      const span = (from: number, to: number) => (s > 0 ? [from, to] : [-to, -from])
      const n = Math.round(d / 0.29)
      for (let i = 0; i < n; i++)
        plank(
          f,
          span(x - 0.03, x + 0.01),
          [floor + 0.15, floor + 1.12],
          [to + (d * i) / n - seam, to + (d * (i + 1)) / n + seam],
          { grain: 'y', round: 0.002, bow: 0 },
        )
      f.worn(0.4, () =>
        plank(f, span(x - 0.055, x + 0.02), [floor, floor + 0.2], [to, from], {
          grain: 'z',
          round: 0.004,
        }),
      )
      plank(f, span(x - 0.055, x + 0.02), [floor + 1.1, floor + 1.21], [to, from], { grain: 'z' })
      f.worn(0.65, () =>
        plank(f, span(x - 0.08, x + 0.02), [floor + 1.21, floor + 1.235], [to, from], {
          grain: 'z',
          round: 0.006,
        }),
      )
    }
    f.use('plaster', wash)
    f.box(0, height, z, 2 * x + 0.32 + lap, 0.16, d)
    if (!tiled) {
      f.use('stone', 0x75706a)
      f.box(0, floor - 0.02, z, 2 * x + lap, 0.03, d)
      return
    }
    // Pale and dark triangles, seen past the sill in A45678S.
    const rows = Math.round(d / 0.6),
      deep = d / rows,
      half = x + lap / 2
    for (let i = 0; i < rows; i++)
      for (const [k, s] of [-1, 1].entries()) {
        const [l, r] = s < 0 ? [-half, 0] : [0, half],
          back = to + i * deep,
          y = floor + 0.01
        const [p, q, u, v]: XYZ[] = [
          [l, y, back + deep],
          [r, y, back + deep],
          [r, y, back],
          [l, y, back],
        ]
        f.use('stone', 0x8f8a80, f.vary(0.04))
        if ((i + k) % 2) f.tri(p, q, u)
        else f.tri(p, q, v)
        f.use('stone', 0x4c4e50, f.vary(0.04))
        if ((i + k) % 2) f.tri(p, u, v)
        else f.tri(q, u, v)
      }
  }
  f.use('stone', 0x75706a)
  f.box(0, floor - 0.02, -0.42, 1.7, 0.03, 0.9)
  // The ends stop in the thickness of the hall wall and of the door walls.
  lined(1.64, front - 0.14, near - 0.015, head, shade)
  // Nothing but darkness shows behind the garden door in A45678S.
  lined(1.14, far + 0.015, rear, 3.3, 0x57493d, true)
}
// Oak table under the March wall. A73293 shows its right end: a thick top,
// a rail along the floor and a leg notched like the bench posts. The other end
// is outside the plate, so its length and depth are inferred. A45684S has the
// corner of a second one across the hall.
function table(f: Form) {
  const [long, deep, top] = [1.05, 0.5, 0.92]
  const oak = () => f.use('oak', limed, f.vary(0.09))
  f.worn(0.85, () => {
    oak()
    plank(f, [-long, long], [top - 0.055, top], [0.271, deep + 0.02], { round: 0.005 })
    oak()
    plank(f, [-long, long], [top - 0.055, top - 0.0008], [0.02, 0.2695], { round: 0.004 })
  })
  for (const z of [0.09, deep - 0.05]) {
    oak()
    plank(f, [-long + 0.12, long - 0.12], [top - 0.15, top - 0.056], [z - 0.018, z + 0.018], {
      round: 0.003,
    })
    oak()
    f.worn(0.4, () =>
      plank(f, [-long + 0.12, long - 0.12], [0.05, 0.13], [z - 0.022, z + 0.022], { round: 0.005 }),
    )
    for (const s of [-1, 1]) {
      oak()
      const rings: Ring[] = [
        [0, 0.066, 0.05, 0.012],
        [0.15, 0.066, 0.05, 0.012],
      ]
      for (let i = 1; i <= 6; i++)
        rings.push([
          0.15 + i * 0.062,
          i % 2 ? 0.046 : 0.062,
          i % 2 ? 0.036 : 0.047,
          i % 2 ? 0.018 : 0.006,
        ])
      rings.push([top - 0.056, 0.058, 0.047, 0.006])
      whittled(f, s * (long - 0.12), z, rings)
    }
  }
}
// Oak bench of the hall, designed by Karol Stryjeński and made by Martens and
// Daab in Warsaw. Measured on A73293 and A45684S against the painted wall:
// 2.4 m long, four faceted posts 72 cm apart, and an arch behind every post.
function bench(f: Form) {
  const seat = 0.4,
    posts = [-1.08, -0.36, 0.36, 1.08]
  const oak = () => f.use('oak', limed, f.vary(0.09))
  const long = 1.2
  // Two boards make the seat, with a hair of daylight between them.
  f.worn(0.85, () => {
    oak()
    plank(f, [-long, long], [seat - 0.036, seat], [0.302, 0.604], { round: 0.005, bow: 0.002 })
    oak()
    plank(f, [-long, long], [seat - 0.036, seat - 0.0008], [0.03, 0.3005], { round: 0.003, bow: 0.002 })
  })
  oak()
  plank(f, [-long + 0.004, long - 0.004], [seat - 0.2, seat - 0.038], [0.556, 0.598], { round: 0.004 })
  for (const s of [-1, 1]) {
    oak()
    const x = s * (long - 0.026)
    plank(f, [x - 0.02, x + 0.02], [seat - 0.2, seat - 0.038], [0.04, 0.5545], {
      grain: 'z',
      round: 0.004,
    })
  }
  // Short eight-sided feet, trimmed at both ends.
  for (const x of posts)
    for (const z of [0.5, 0.09]) {
      oak()
      f.worn(z > 0.3 ? 0.3 : 0.05, () =>
        whittled(f, x, z, [
          [0, 0.046, 0.046, 0.026],
          [0.045, 0.067, 0.067, 0.036],
          [seat - 0.244, 0.067, 0.067, 0.036],
          [seat - 0.199, 0.048, 0.048, 0.026],
        ]),
      )
    }
  // Each upright cut to a zigzag, square at the peaks and eight-sided between.
  for (const x of posts) {
    oak()
    const rings: Ring[] = []
    const step = 0.0735
    // The end posts stay square up to the arm that is let into them.
    const plain = Math.abs(x) > 1 ? 6 : 10
    if (plain < 10) rings.push([seat, 0.056, 0.053, 0.004], [seat + 0.268, 0.056, 0.053, 0.004])
    for (let k = plain; k >= 0; k--) {
      const y = seat + 0.735 - k * step + (k && k < 10 ? 0.012 * (f.random() - 0.5) : 0)
      const cut = 0.004 * f.random()
      rings.push(k % 2 ? [y, 0.051 + cut, 0.048 + cut, 0.024] : [y, 0.059, 0.056, 0.004])
    }
    whittled(f, x, 0.118, rings)
  }
  // Three back boards. Their edges curve in to leave an arch behind each post.
  for (let k = 0; k < 3; k++) {
    const [a, b] = [posts[k], posts[k + 1]]
    const curve = Array.from({ length: 13 }, (_, i) => {
      const t = (i / 12) * (Math.PI / 2)
      return [0.236 * Math.sin(t), seat + 0.19 + 0.365 * Math.cos(t)]
    })
    // Cut from a fork of the tree: the grain fans out from the foot on both sides.
    const m = (a + b) / 2
    oak()
    for (const s of [-1, 1]) {
      const at = (u: number, y: number): [number, number] => [m + s * (0.36 - u), y]
      sawn(
        f,
        [
          at(0, seat + 0.63),
          ...curve.map(([u, y]) => at(u, y)),
          at(0.236, seat),
          at(0.36, seat),
          at(0.36, seat + 0.63),
        ],
        0.06,
        0.042,
        { grain: [0.2 * s, 1, 0], round: 0.0004 },
      )
    }
  }
  for (const s of [-1, 1]) {
    const x = s * 1.115
    oak()
    whittled(f, x, 0.52, [
      [seat, 0.036, 0.036, 0.012],
      [seat + 0.06, 0.044, 0.044, 0.02],
      [seat + 0.14, 0.05, 0.05, 0.024],
      [seat + 0.235, 0.033, 0.033, 0.01],
    ])
    oak()
    f.worn(0.95, () =>
      plank(f, [x - 0.058, x + 0.058], [seat + 0.235, seat + 0.267], [0.105, 0.605], {
        grain: 'z',
        round: 0.006,
      }),
    )
  }
}

function front(f: Form) {
  const { front: b, half } = poland
  // Pavilion shell. The wings stand 84 cm behind the lettered block.
  f.use('plaster', plaster)
  const long = -poland.court - 0.84
  const deep = 4.4
  for (const s of [-1, 1])
    f.box(s * (half - 0.15), 0, -0.84 - deep - (long - deep) / 2, 0.3, 5.12, long - deep, 0.02)
  // Both cross walls open onto the hall, on the axis of the two doors.
  const pierced = (z: number, gap: number, height: number) => {
    for (const s of [-1, 1]) f.box((s * (half + gap)) / 2, 0, z, half - gap, 5.12, 0.3)
    f.box(0, height + 0.05, z, 2 * gap, 5.07 - height, 0.3)
  }
  // The lintels stay 2 cm above the ceiling of the passage, which hides them.
  pierced(-0.84 - deep - 0.15, 1.7, head + 0.02)
  pierced(poland.court + 0.15, 0.87, 3.19)
  for (const s of [-1, 1])
    f.box((s * (half + 1.7)) / 2, 0, -0.84 - deep / 2, half - 1.7, 5.12, deep, 0.02)
  // Above the hallway ceiling, whose underside would share its plane.
  f.box(0, head + 0.05, -0.84 - deep / 2, 3.42, 5.07 - head, deep)
  f.use('plaster', bright)
  const rim = 0.36
  for (const s of [-1, 1])
    f.box(s * (half + 0.06 - rim / 2), 5.06, -0.84 - long / 2, rim, 0.2, long + 0.12, 0.02)
  for (const z of [-0.78 - rim / 2, poland.court - 0.06 + rim / 2])
    f.box(0, 5.06, z, 2 * (half + 0.06 - rim), 0.2, rim, 0.02)
  roof(f, half + 0.06 - rim, -0.78 - rim, poland.court - 0.06 + rim, rim)
  f.use('stone', shade)
  // A base course round the walls only, open at both doors. As one solid block
  // its top lay in the plane of the hall floor.
  for (const s of [-1, 1]) {
    f.box(s * (half - 0.14), 0, -0.84 - long / 2, 0.42, 0.36, long + 0.14, 0.015)
    f.box((s * (half - 0.35 + 1.64)) / 2, 0, -0.98, half - 0.35 - 1.64, 0.36, 0.42, 0.015)
    f.box((s * (half - 0.35 + 1.14)) / 2, 0, poland.court + 0.14, half - 0.35 - 1.14, 0.36, 0.42, 0.015)
  }
  for (const s of [-1, 1]) {
    f.use('stone', bright)
    f.box(s * 4.13, 0, 0.5, 0.94, floor + 0.17, 1.42, 0.018)
    f.use('plaster', plaster)
    f.box(s * (b - 0.12), floor, -0.45, 0.24, head - floor, 0.86, 0.012)
  }
  // Three broad treads between the plinths.
  f.use('stone', 0xe0dcd4)
  for (let i = 0; i < 3; i++) f.box(0, (i * floor) / 3, 0.72 - i * 0.24, 7.3, floor / 3, 1.6, 0.012)
  // Wall behind the casements, around the open doorway.
  f.use('plaster', plaster)
  for (const s of [-1, 1]) {
    f.box(s * (b / 2 + 0.42), floor, -0.3, b - 0.86, head - floor, 0.2)
    folds(f, s > 0 ? 3.42 : -4.44, s > 0 ? 4.44 : -3.42, 3, -0.16, floor, head)
    folds(f, s > 0 ? 1.15 : -1.9, s > 0 ? 1.9 : -1.15, 2, -0.16, floor, head)
    for (const x of [2.26, 3.05]) casement(f, s * x, floor + 0.05, 0.76, head - floor - 0.12, -0.13)
    // Door leaves folded back against the reveals.
    f.use('plaster', bright)
    f.box(s * 0.99, floor + 0.02, -0.07, 0.42, head - floor - 0.12, 0.05, 0.008)
    f.use('plaster', shade)
    f.box(s * 0.99, floor + 0.16, -0.055, 0.28, head - floor - 0.42, 0.034)
    f.use('plaster', plaster)
    f.box(s * 0.99, floor + 2.03, -0.02, 0.29, 0.24, 0.03, 0.006)
    f.use('metal', bronze)
    f.bar([s * 0.83, floor + 1.35, -0.02], [s * 0.93, floor + 1.35, -0.02], 0.02)
  }
  passages(f)
  f.use('glass', 0x8d958f)
  f.box(0, head - 0.57, -0.12, 1.5, 0.58, 0.02)
  f.use('plaster', bright)
  f.box(0, head - 0.6, -0.1, 1.5, 0.045, 0.05)
  f.box(0, head - 0.57, -0.1, 0.04, 0.58, 0.05)
  // Lintel and its flat coping.
  f.use('plaster', bright)
  f.box(0, head, -0.42, 2 * b, 1.01, 0.84, 0.016)
  f.box(0, head + 1.03, -0.42, 2 * b + 0.05, top - head - 1.03, 0.88, 0.016)
  f.use('plaster', 0x918877)
  f.box(0, head + 1.005, -0.42, 2 * b - 0.03, 0.03, 0.8)
  f.use('plaster', bright)
  f.box(0, top, -0.42, 2 * b - 0.2, 0.05, 0.7)
  for (const [i, n] of [13, 10, 7, 4, 1].entries())
    scales(f, n, 0.655, top + 0.04 + i * 0.555, -0.2 - i * 0.24, 0.575)
}

// The covered walks round the court, after the section's own plan, A45681S (the
// south walk, looking at the pavilion) and A45678S. Panels of dark plaster cut
// and painted with folk ornament fill the bays between white pilasters.
const walk = polishWalk
// Bays along the walk, counted from the pavilion.
const bays = [walk.start - 0.4, ...walk.posts, poland.gate + 0.6].slice(1).map((z, i) => {
  const near = i ? walk.posts[i - 1] - walk.post / 2 : walk.start - 0.4
  return { near, far: i === 3 ? z : z + walk.post / 2 }
})
function walks(f: Form) {
  const { inner, wall, floor: y0, post } = walk
  const [soffit, ceiling] = [y0 + 3.12, y0 + 3.23]
  const eaves = soffit + 0.3
  const end = poland.gate + 0.6
  const mid = (walk.start + end) / 2,
    long = walk.start - end
  // The roof reaches the wall of the hall, behind the end panels.
  const roofed = poland.court - 0.005 - end,
    cover = end + roofed / 2
  // Ground of the cut panels, and a slab of paving like its neighbours but its own piece.
  const dark = 0x25282c
  const grey = [0x9c9890, 0x97938b, 0xa19d95, 0x938f88, 0x9a968e]
  // Strips of worn grey stone, 29 cm wide, laid along the walk with broken joints. The slabs meet
  // closely: the photograph shows the joints as faint lines, broken off here and there.
  const pave = (
    from: number,
    to: number,
    at: (u: number, v: number, w: number, l: number) => number[],
    reach: number,
  ) => {
    for (let i = 0; from + i * 0.307 < to - 0.02; i++) {
      const u0 = from + i * 0.307,
        u1 = Math.min(to, u0 + 0.307)
      let v = 0
      while (v < reach - 0.01) {
        let l = 0.36 + 0.42 * f.random()
        if (reach - v - l < 0.25) l = reach - v
        f.use('stone', grey[Math.floor(f.random() * grey.length)], f.vary(0.05))
        const [x, z, w, d] = at((u0 + u1) / 2, v + l / 2, u1 - u0 - 0.0014, l - 0.0014)
        f.box(x, y0 - 0.055, z, w, 0.055, d, 0.0012)
        v += l
      }
    }
  }
  f.use('stone', 0x7d7a73)
  for (const s of [-1, 1])
    f.box((s * (inner + 0.03 + wall)) / 2, 0, mid, wall - inner - 0.03, y0 - 0.057, long, 0.01)
  const cross = walk.across + post / 2
  f.box(0, 0, (cross + end) / 2, 2 * inner + 0.06, y0 - 0.057, cross - end, 0.01)
  for (const s of [-1, 1])
    pave(0, wall - inner + 0.02, (u, v, w, l) => [s * (wall - u), walk.start - v, w, l], long)
  pave(0, cross - end + 0.02, (u, v, w, l) => [v - inner + 0.02, end + u, l, w], 2 * inner - 0.04)
  for (const s of [-1, 1]) {
    // Outer wall, no higher than the photograph lets it be: nothing shows over the roof.
    f.use('plaster', plaster)
    f.box(s * (wall + 0.12), 0, mid + 0.04, 0.24, 4.25, long + 0.08)
    capping(f, s * (wall + 0.12), 4.275, mid + 0.04, 0.3, long + 0.08)
    f.use('stone', shade)
    f.box(s * (wall + 0.15), 0, mid + 0.04, 0.24, 0.36, long + 0.08, 0.015)
    for (const [i, { near, far }] of bays.entries()) {
      const z = (near + far) / 2
      f.use('plaster', dark)
      f.box(s * (wall - 0.004), y0, z, 0.016, soffit - y0 + 0.01, near - far)
      if (i < 3) seat(f, s, z)
    }
    f.use('plaster', dark)
    f.box(
      (s * (wall + inner + post)) / 2,
      y0,
      walk.start + 0.07,
      wall - inner - post,
      soffit - y0 + 0.01,
      0.156,
    )
    // White pilasters, posts and the beams that join them.
    f.use('plaster', bright)
    const out = wall - 0.048
    f.box(s * (wall - 0.02), y0, walk.start - 0.2, 0.056, soffit - y0, 0.4, 0.006)
    f.box(s * (inner + post / 2), y0, walk.start - 0.16, post, soffit - y0, 0.48, 0.01)
    for (const z of walk.posts) {
      f.box(s * (wall - 0.02), y0, z, 0.056, soffit - y0, post, 0.006)
      f.box(s * (inner + post / 2), y0, z, post, soffit - y0, post, 0.01)
      f.box((s * (inner + post + wall)) / 2, soffit, z, wall - inner - post, 0.13, post, 0.006)
    }
    f.box(s * (wall - 0.02), soffit, mid, 0.057, 0.13, long)
    f.box((s * (inner + post + out)) / 2, soffit, walk.start - 0.024, out - inner - post, 0.13, 0.05)
    // The architrave carries the roof along the court.
    f.box(s * (inner + post / 2), soffit, cover, post + 0.02, eaves - soffit, roofed, 0.012)
    // The ceiling is the same white: in the photograph it glows with sun thrown up by the floor.
    f.use('plaster', bright)
    f.box(
      (s * (inner + post + wall)) / 2,
      ceiling,
      cover,
      wall - inner - post,
      eaves - ceiling - 0.004,
      roofed,
    )
    capping(f, (s * (inner + wall)) / 2, eaves + 0.024, cover, wall - inner, roofed)
    for (const { near, far } of bays.slice(0, 3)) lamp(f, s * (wall - 0.825), ceiling, (near + far) / 2)
  }
  // Across the gate end, one post on either side of the way in.
  f.use('plaster', bright)
  for (const x of walk.gate) f.box(x, y0, walk.across, post, soffit - y0, post, 0.01)
  f.box(0, soffit, walk.across, 2 * inner - 0.02, eaves - soffit, post + 0.02, 0.012)
  f.use('plaster', bright)
  const back = walk.across - post / 2 - 0.01
  f.box(0, ceiling, (back + end) / 2, 2 * inner - 0.02, eaves - ceiling - 0.004, back - end)
  capping(f, 0, eaves + 0.024, (cross + end) / 2, 2 * inner - 0.11, cross - end)
}

// One thick, dark, polished slab on three white consoles. Each is solid back to the wall, deep under
// the seat, and curves in to a narrower leg. The outer two stand flush with the ends (A45681S).
function seat(f: Form, side: number, z: number) {
  f.at(side * polishWalk.wall, walk.floor, z, side < 0 ? 0 : 180, () => {
    f.use('oak', 0x46341f)
    plank(f, [0.014, 0.3], [0.376, 0.444], [-1.05, 1.05], { grain: 'z', round: 0.004, bow: 0.001 })
    f.use('plaster', bright)
    for (const c of [-1, 0, 1])
      f.slab(
        [
          [0.008, 0.377],
          [0.29, 0.377],
          [0.29, 0.215],
          [0.283, 0.202],
          [0.255, 0.193],
          [0.226, 0.176],
          [0.204, 0.15],
          [0.193, 0.118],
          [0.19, 0.085],
          [0.19, 0],
          [0.008, 0],
        ],
        c * 0.997 - 0.05,
        0.1,
        [],
        true,
      )
  })
}

// A deep bowl of frosted glass, 18 cm wide, in a wide collar of stepped brass.
function lamp(f: Form, x: number, y: number, z: number) {
  f.use('metal', 0x9a8a60)
  f.lathe(
    x,
    z,
    [
      [y - 0.035, 0.087],
      [y - 0.038, 0.095],
      [y - 0.035, 0.099],
      [y - 0.029, 0.1],
      [y - 0.027, 0.106],
      [y - 0.022, 0.111],
      [y - 0.018, 0.112],
      [y - 0.016, 0.119],
      [y - 0.009, 0.127],
      [y - 0.003, 0.128],
      [y, 0.122],
    ],
    36,
  )
  f.use('glaze', 0xb9b7ae)
  f.lathe(
    x,
    z,
    Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12) * (Math.PI / 2)
      return [y - 0.03 - 0.112 * Math.cos(a) ** 0.85, 0.091 * Math.sin(a) ** 0.9]
    }),
    32,
  )
}

// The cut panels copied from A45681S and, at the end of the north walk, A45678S.
// The other bays were not photographed and keep their plain ground.
const cut = {
  // Width and height in units of the pavilion, drawn from the floor up.
  high: 2.98 / 0.945,
  side: [
    ['lwow', 2.06 / 0.945],
    ['wilno', 1.98 / 0.945],
    ['poznan', 1.98 / 0.945],
  ] as const,
}
export function walkPaintings() {
  const hang = (name: string, x: number, z: number, bearing: number, w: number, top: number) =>
    group(x, walk.floor, z, bearing, () =>
      painting(
        'polish-walk-' + name,
        [
          [-w / 2, 0],
          [w / 2, 0],
          [w / 2, top],
          [-w / 2, top],
        ],
        0,
        0.002,
        0,
        { tone: 0x3a3c38 },
      ),
    )
  for (const [i, [name, w]] of cut.side.entries())
    hang(name, 0.02 - walk.wall, (bays[i].near + bays[i].far) / 2, -90, w, cut.high)
  for (const [s, name] of [
    [-1, 'end'],
    [1, 'tulip'],
  ] as const)
    hang(
      name,
      (s * (walk.inner + walk.post + walk.wall - 0.048)) / 2,
      walk.start - 0.011,
      180,
      1.43 / 0.945,
      cut.high,
    )
}

function court(f: Form) {
  // Everything in this frame faces the open court, x to the viewer's right.
  f.at(0, 0, poland.court, 180, () => {
    f.at(0.05, 0, 0, 0, () => {
      f.use('plaster', bright)
      for (const s of [-1, 1]) f.box(s * 1.2525, 0, 0.1, 0.755, 5.0, 0.2, 0.015)
      f.box(0, 3.19, 0.1, 1.75, 1.81, 0.2)
      f.box(0, 5.0, 0.06, 3.36, 0.2, 0.36, 0.015)
      f.use('stone', shade)
      // One pale slab at the door, and a grey flag flush with the gravel. A45678S.
      f.box(0, 0, 0.31, 3.7, 0.335, 0.76, 0.012)
      f.use('stone', 0x8f8b80)
      f.box(-0.2, walk.gravel - 0.05, 0.99, 1.5, 0.065, 0.56, 0.008)
      // A thick coir mat lies before the sill.
      f.use('weave', 0x6b5836)
      f.box(0.02, 0.335, 0.44, 1.62, 0.025, 0.42, 0.008)
      f.use('plaster', bright)
      for (const s of [-1, 1]) f.box(s * 0.99, floor, 0.24, 0.24, 2.98, 0.12, 0.01)
      f.box(0, 3.18, 0.24, 2.22, 0.2, 0.12, 0.01)
      f.box(0, 3.4, 0.21, 2.3, 0.12, 0.06, 0.01)
      // The door stands open, as in the photograph taken from the hall.
      f.use('metal', 0xa3937a)
      for (const y of [0.55, 1.6, 2.7]) f.box(-0.86, y, 0.212, 0.06, 0.2, 0.03)
      eagle(f, 0, 3.66, 0.212, 2.05, 1.16)
      f.use('plaster', bright)
      // Folded triangles under the coping, either side of the panel.
      for (const s of [-1, 1])
        for (let i = 0; i < 2; i++) {
          const x = s * (1.18 + i * 0.27)
          f.tri([x - 0.135, 4.98, 0.202], [x, 4.6, 0.202], [x, 4.98, 0.26])
          f.tri([x, 4.98, 0.26], [x, 4.6, 0.202], [x + 0.135, 4.98, 0.202])
        }
      crown(f, 5.2, 0.1)
    })
  })
  walks(f)
  // Henryk Kuna's marble Rhythm on its octagonal block.
  f.at(polishWalk.statue, walk.gravel, poland.statue, 180, () => {
    const step = 0.66,
      square: XYZ[] = [
        [-step, 0, step],
        [step, 0, step],
        [step, 0, -step],
        [-step, 0, -step],
      ]
    const block = Array.from({ length: 8 }, (_, k) => circle(0.5, k * 45, 0.25))
    const up = ([x, , z]: XYZ, y: number): XYZ => [x, y, z]
    for (const [ring, low, high] of [
      [square, 0, 0.16],
      [block, 0.16, 0.677],
    ] as const)
      ring.forEach((p, k) => {
        const q = ring[(k + 1) % ring.length]
        marbleFace(f, up(p, low), up(q, low), up(q, high), up(p, high))
      })
    marbleFace(f, ...(square.map((p) => up(p, 0.16)) as [XYZ, XYZ, XYZ, XYZ]))
    // The block is solid: its top shows round the marble slab.
    for (let k = 0; k < 8; k += 2)
      marbleFace(
        f,
        up(block[0], 0.677),
        up(block[k], 0.677),
        up(block[(k + 1) % 8], 0.677),
        up(block[(k + 2) % 8], 0.677),
      )
    // She stands on it, cast from A45678S: sculptureSites.ts.
  })
  // Tubs of the laurels planted in polandGarden.ts.
  for (const [x, z] of polishWalk.tubs) f.at(x, walk.gravel, z, 0, () => tub(f, 0, 0))
  // The gravel of the court is laid in polandGarden.ts.
}

// One leaf of the garden gate, by W. Gostyński of Warsaw: four large squares with
// scrolls, branches and foliage (La Construction moderne, 28 June 1925). A45411S
// gives the stem, the polished pair of ears in each square, the scrolls under
// them and the dense middle. How the side leaves branch is inferred.
function wrought(f: Form) {
  const tall = 3.36,
    side = (tall - 0.05) / 4
  f.use('metal', iron)
  for (const x of [0.022, 0.978]) f.box(x, 0, 0, 0.045, tall, 0.045)
  for (const y of [0, tall - 0.05]) f.box(0.5, y, 0, 0.92, 0.05, 0.045)
  for (let i = 1; i < 4; i++) f.box(0.5, 0.02 + i * side, 0, 0.92, 0.02, 0.022)
  f.box(0.5, 0.05, 0, 0.022, tall - 0.1, 0.026)
  // A beaten leaf with a ridge, seen from both faces.
  const blade = (x: number, y: number, turn: number, long: number, wide: number, z: number) => {
    const a = (turn * Math.PI) / 180
    const at = (u: number, v: number, lift: number): XYZ => [
      x + v * Math.sin(a) + u * Math.cos(a),
      y + v * Math.cos(a) - u * Math.sin(a),
      z + lift,
    ]
    for (const face of [-1, 1]) {
      const foot = at(0, 0, 0),
        ridge = at(0, long * 0.42, face * 0.014),
        tip = at(0, long, 0),
        left = at(-wide / 2, long * 0.46, 0),
        right = at(wide / 2, long * 0.46, 0)
      for (const [p, q] of [
        [foot, right],
        [right, tip],
        [tip, left],
        [left, foot],
      ])
        if (face > 0) f.tri(ridge, p, q)
        else f.tri(ridge, q, p)
    }
  }
  const scroll = (x: number, y: number, r: number, hand: number) =>
    f.tube(
      Array.from({ length: 23 }, (_, k): XYZ => {
        const a = (k / 22) * 3.4 * Math.PI,
          reach = r * (1 - 0.78 * (k / 22))
        return [x - hand * reach * Math.cos(a), y - reach * Math.sin(a), 0.012]
      }),
      0.0085,
      4,
    )
  for (let i = 0; i < 4; i++) {
    const y = 0.03 + i * side
    for (const s of [-1, 1]) {
      f.use('metal', iron)
      // Branches rise from the stem to the frame and carry the leaves.
      for (const [from, to] of [
        [0.02, 0.33],
        [0.4, 0.74],
      ])
        f.tube(
          [
            [0.5, y + from * side, 0],
            [0.5 + s * 0.2, y + (from + 0.1) * side, 0],
            [0.5 + s * 0.37, y + to * side, 0],
            [0.5 + s * 0.45, y + (to + 0.12) * side, 0],
          ],
          0.008,
          4,
        )
      for (const [x, up, turn, long, wide] of [
        [0.01, 0.0, 14, 0.34, 0.085],
        [0.03, 0.1, 36, 0.24, 0.075],
        [0.09, 0.14, 5, 0.25, 0.075],
        [0.01, 0.32, 14, 0.34, 0.085],
        [0.03, 0.4, 38, 0.22, 0.075],
        [0.09, 0.47, 5, 0.25, 0.075],
        [0.01, 0.64, 14, 0.29, 0.085],
        [0.1, 0.76, 8, 0.19, 0.07],
        [0.17, 0.09, 20, 0.23, 0.075],
        [0.17, 0.09, 74, 0.25, 0.08],
        [0.3, 0.2, 8, 0.21, 0.07],
        [0.3, 0.2, 58, 0.17, 0.06],
        [0.16, 0.47, 26, 0.24, 0.075],
        [0.17, 0.48, 78, 0.24, 0.08],
        [0.31, 0.6, 4, 0.22, 0.07],
        [0.31, 0.6, 62, 0.16, 0.06],
      ])
        blade(0.5 + s * x, y + up * side, s * turn, long, wide, (x * 7) % 1 > 0.5 ? 0.006 : -0.006)
      scroll(0.5 + s * 0.105, y + 0.24 * side, 0.082, s)
      // Polished ears: they catch the light in the photograph.
      f.use('metal', 0xb4b0a8)
      const ear = (t: number): XYZ => [0.5 + s * (0.012 + 0.21 * t), y + (0.62 + 0.27 * t) * side, 0.034]
      f.tube(
        [0, 0.12, 0.3, 0.6, 0.85, 1].map(ear),
        (t) => 0.008 + 0.021 * Math.sin(Math.PI * t ** 0.7),
        6,
      )
    }
    f.use('metal', 0xb4b0a8)
    f.box(0.5, y + 0.575 * side, 0.025, 0.02, 0.045, 0.02, 0.006)
  }
  f.use('metal', gilt)
  f.box(0.955, 1.24, 0.05, 0.035, 0.035, 0.05, 0.012)
}

function gate(f: Form) {
  const { half } = poland
  f.at(0, 0, poland.gate, 180, () => {
    const c = 0.26,
      w = 1.94,
      base = 0.56,
      y = 5.02
    f.use('plaster', plaster)
    const opening = 1.0
    for (const s of [-1, 1]) {
      const edge = s * half
      const inner = c + s * w
      f.box((edge + inner) / 2, 0, -0.3, Math.abs(edge - inner), y, 0.6, 0.015)
      f.use('plaster', bright)
      f.box((edge + inner) / 2, y, -0.3, Math.abs(edge - inner), 0.09, 0.68, 0.012)
      f.use('stone', shade)
      f.box((edge + inner) / 2, 0, -0.28, Math.abs(edge - inner), 0.42, 0.64, 0.012)
      // Shallow row of folded triangles under the coping.
      f.use('plaster', bright)
      const n = 7,
        p = Math.abs(edge - inner) / n
      for (let i = 0; i < n; i++) {
        const x = Math.min(edge, inner) + (i + 0.5) * p
        f.tri([x - p / 2, y, 0.002], [x, y - 0.4, 0.002], [x, y, 0.07])
        f.tri([x, y, 0.07], [x, y - 0.4, 0.002], [x + p / 2, y, 0.002])
      }
      f.use('plaster', plaster)
      f.box(c + s * (opening + (w - opening) / 2), 0, -0.24, w - opening, 4.08, 0.66, 0.01)
      f.use('plaster', bright)
      f.box(c + s * (opening + 0.11), base, 0.1, 0.22, 3.5, 0.1, 0.01)
    }
    f.box(c, 3.92, 0.1, 2.44, 0.17, 0.12, 0.01)
    f.use('plaster', bright)
    f.box(c, 4.08, -0.22, 2 * w, y - 4.08, 0.74, 0.012)
    f.slab(
      [
        [c - w, y],
        [c + w, y],
        [c, 6.95],
      ],
      -0.55,
      0.7,
      [],
      true,
    )
    // A half sun above the name. Tapered rays rise from the centre.
    for (let i = 0; i < 7; i++) {
      const a = ((i + 0.5) * Math.PI) / 7
      const reach = 1.82 / (Math.sin(a) + Math.abs(Math.cos(a)) * (1.93 / 1.94)) - 0.16
      const tip = (t: number, r: number, lift: number): XYZ => [
        c + r * Math.cos(t),
        y + 0.06 + r * Math.sin(t),
        0.152 + lift,
      ]
      const spread = 0.17
      f.use('plaster', bright)
      f.tri(tip(a, 0.2, 0), tip(a - spread, reach, 0), tip(a, reach * 0.98, 0.075))
      f.tri(tip(a, 0.2, 0), tip(a, reach * 0.98, 0.075), tip(a + spread, reach, 0))
    }
    f.use('stone', 0xded9d0)
    for (let i = 0; i < 3; i++) f.box(c, (i * base) / 3, 0.77 - i * 0.32, 5.6, base / 3, 1.4, 0.012)
    // The sill runs through the wall. One step leads down to the walk round the court.
    f.box(c, 0.1, -0.7, 1.98, base - 0.1, 0.34, 0.012)
    // Stone boxes of red geraniums at both ends of the steps.
    for (const s of [-1, 1]) {
      const x = c + s * 3.15
      f.use('stone', bright)
      f.box(x, 0, 0.95, 0.95, 0.5, 1.5, 0.015)
      f.box(x, 0.5, 0.95, 1.02, 0.1, 1.57, 0.015)
      f.use('wood', 0x3a2f20)
      f.box(x, 0.56, 0.95, 0.86, 0.045, 1.4)
    }
    // The left half is closed, the right stands open.
    const leaf = () => wrought(f)
    f.at(c - 1, base, -0.05, 0, leaf)
    f.at(c + 1, base, 0.05, 105, leaf)
  })
}
// Tapered wooden tub with two iron hoops.
function tub(f: Form, x: number, z: number) {
  f.use('wood', 0x5b4a39)
  f.lathe(
    x,
    z,
    [
      [0, 0.2],
      [0.5, 0.27],
      [0.5, 0.235],
      [0.46, 0],
    ],
    14,
  )
  f.use('metal', iron)
  for (const [y, r] of [
    [0.1, 0.218],
    [0.38, 0.258],
  ])
    f.lathe(
      x,
      z,
      [
        [y, r - 0.004],
        [y, r + 0.004],
        [y + 0.03, r + 0.008],
        [y + 0.03, r],
      ],
      14,
    )
}

// Red-brown mast before the garden gate, on the right of A45411S. The foot is
// grey granite: an octagonal step, a hollow drum, an overhanging slab and a
// fluted shoe. A long red-brown flag hangs furled against it. The picture cuts
// the mast at 9.9 m, so its height above that is a guess.
export const mast = { x: -5.26, z: polishPlan.mast, height: 13.6, step: 1.7 }
function flagMast(f: Form) {
  const granite = 0x85827b
  f.at(mast.x, 0, mast.z, 0, () => {
    // Profile as [height, radius]. Alternate corners stand in to make flutes.
    const turned = (profile: number[][], sides: number, bite = 0, phase = 0.5) => {
      const at = ([y, r]: number[], i: number): XYZ => {
        const a = ((i + phase) * 2 * Math.PI) / sides,
          R = bite && i % 2 ? r * (1 - bite) : r
        return [R * Math.sin(a), y, R * Math.cos(a)]
      }
      for (let k = 1; k < profile.length; k++)
        for (let i = 0; i < sides; i++)
          f.quad(
            at(profile[k - 1], i),
            at(profile[k - 1], i + 1),
            at(profile[k], i + 1),
            at(profile[k], i),
          )
    }
    f.use('stone', granite)
    turned(
      [
        [0, mast.step],
        [0.17, mast.step - 0.02],
        [0.2, mast.step - 0.06],
        [0.21, 0.8],
      ],
      8,
    )
    f.use('stone', granite, 0.94)
    turned(
      [
        [0.2, 0.96],
        [0.3, 0.82],
        [0.42, 0.8],
        [0.52, 0.9],
        [0.54, 1.09],
        [0.68, 1.1],
        [0.71, 1.06],
        [0.72, 0.4],
      ],
      8,
    )
    f.use('stone', granite, 1.04)
    turned(
      [
        [0.71, 0.56],
        [0.77, 0.52],
        [0.95, 0.445],
        [1.25, 0.37],
        [1.55, 0.325],
        [1.66, 0.32],
      ],
      24,
      0.09,
    )
    turned(
      [
        [1.66, 0.32],
        [1.78, 0.385],
        [1.82, 0.375],
        [1.97, 0.215],
        [2.01, 0.19],
        [2.01, 0.1],
      ],
      12,
    )
    f.use('plaster', 0x6d3f2f)
    turned(
      [
        [1.98, 0.142],
        [2.05, 0.133],
        [7, 0.125],
        [mast.height, 0.085],
        [mast.height, 0],
      ],
      18,
    )
    f.use('metal', gilt)
    turned(
      [
        [mast.height, 0.1],
        [mast.height + 0.08, 0.16],
        [mast.height + 0.2, 0.12],
        [mast.height + 0.55, 0],
      ],
      10,
    )
  })
}

// The cloth on the mast. It is the brown of the pole in A45411S and hangs to
// about 2.7 m; no other colour shows there.
export const polandFlag = () =>
  raise('calm', 'poland', mast.x, mast.height - 0.4, mast.z, 0.12, { size: 1.72, begin: 3.2 })

export function polandPavilion() {
  const f = new Form(66)
  front(f)
  dome(f)
  tower(f)
  court(f)
  gate(f)
  flagMast(f)
  return f
}
