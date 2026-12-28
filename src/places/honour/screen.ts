import { ShapeUtils, Vector2 } from 'three'
import { Shape } from './shape.ts'

type P = [number, number]
// The openings of one unit of the openwork, traced on the darkest quarter of all its repeats and
// their mirrors in A47920, laid flat with the solved camera. x = 0 is the axis of a stem. Metres.
// The crown stands on the axis, all others also mirrored.
// prettier-ignore
const holes: P[][] = [
  [[0.000, 0.122], [0.055, 0.113], [0.107, 0.080], [0.142, 0.033], [0.152, -0.020], [0.135, -0.075], [0.095, -0.145], [0.060, -0.230], [0.043, -0.312], [0.035, -0.390], [-0.035, -0.390], [-0.043, -0.312], [-0.060, -0.230], [-0.095, -0.145], [-0.135, -0.075], [-0.152, -0.020], [-0.142, 0.033], [-0.107, 0.080], [-0.055, 0.113]], // crown
  [[0.228, -0.140], [0.275, -0.150], [0.312, -0.182], [0.330, -0.230], [0.330, -0.338], [0.275, -0.362], [0.212, -0.415], [0.158, -0.492], [0.110, -0.593], [0.062, -0.680], [0.052, -0.660], [0.070, -0.505], [0.092, -0.370], [0.125, -0.245], [0.158, -0.180], [0.193, -0.150]], // leaf
  [[0.398, -0.415], [0.440, -0.430], [0.470, -0.468], [0.482, -0.520], [0.482, -0.657], [0.415, -0.672], [0.333, -0.703], [0.255, -0.750], [0.185, -0.820], [0.133, -0.900], [0.095, -0.935], [0.090, -0.910], [0.117, -0.800], [0.163, -0.675], [0.225, -0.552], [0.290, -0.468], [0.345, -0.427]], // arch
  [[-0.388, 0.552], [-0.310, 0.540], [-0.245, 0.505], [-0.198, 0.448], [-0.165, 0.360], [-0.147, 0.263], [-0.138, 0.163], [-0.163, 0.105], [-0.210, 0.030], [-0.225, -0.050], [-0.245, -0.050], [-0.260, 0.075], [-0.275, 0.170], [-0.305, 0.250], [-0.350, 0.297], [-0.412, 0.325], [-0.475, 0.323], [-0.542, 0.295], [-0.600, 0.240], [-0.645, 0.170], [-0.693, 0.095], [-0.710, 0.105], [-0.690, 0.215], [-0.650, 0.328], [-0.590, 0.435], [-0.520, 0.507], [-0.455, 0.542]], // band
  [[-0.450, 0.263], [-0.393, 0.250], [-0.347, 0.215], [-0.318, 0.152], [-0.305, 0.062], [-0.300, -0.105], [-0.510, -0.105], [-0.527, -0.077], [-0.512, -0.025], [-0.522, 0.035], [-0.565, 0.077], [-0.613, 0.090], [-0.590, 0.150], [-0.555, 0.215], [-0.507, 0.253]], // inner
  [[-0.713, -0.058], [-0.685, -0.020], [-0.640, 0.005], [-0.590, 0.007], [-0.570, -0.013], [-0.580, -0.043], [-0.620, -0.060], [-0.670, -0.065]], // eye
  [[-0.715, -0.302], [-0.693, -0.250], [-0.642, -0.207], [-0.575, -0.182], [-0.512, -0.188], [-0.485, -0.215], [-0.500, -0.260], [-0.547, -0.292], [-0.615, -0.310], [-0.680, -0.325]], // lens
  [[-0.557, -0.360], [-0.495, -0.360], [-0.440, -0.340], [-0.395, -0.307], [-0.367, -0.302], [-0.385, -0.330], [-0.435, -0.360], [-0.500, -0.378], [-0.550, -0.378]], // slit
  [[-0.720, -0.480], [-0.700, -0.443], [-0.655, -0.415], [-0.600, -0.410], [-0.583, -0.430], [-0.615, -0.460], [-0.585, -0.482], [-0.545, -0.480], [-0.555, -0.510], [-0.605, -0.512], [-0.670, -0.512], [-0.710, -0.510]], // bud
  [[-0.713, -0.562], [-0.650, -0.557], [-0.547, -0.562], [-0.555, -0.667], [-0.620, -0.695], [-0.670, -0.735], [-0.710, -0.795], [-0.743, -0.875], [-0.767, -0.935], [-0.775, -0.905], [-0.770, -0.800], [-0.755, -0.675], [-0.735, -0.593]], // foot
]
// The highest tier ends otherwise, in two rows of small arches with crests under the coping (A47920,
// A46137S). These take the place of all but the first three openings there.
// prettier-ignore
const crest: P[][] = [
  [[0.545, -0.36], [0.53, -0.3], [0.535, -0.235], [0.555, -0.19], [0.592, -0.158], [0.64, -0.147], [0.69, -0.156], [0.725, -0.186], [0.748, -0.235], [0.76, -0.3], [0.768, -0.39], [0.72, -0.378], [0.66, -0.37], [0.6, -0.364]],
  [[0.63, -0.66], [0.615, -0.6], [0.617, -0.53], [0.63, -0.485], [0.658, -0.455], [0.693, -0.447], [0.725, -0.465], [0.748, -0.51], [0.762, -0.6], [0.772, -0.72], [0.77, -0.85], [0.745, -0.79], [0.7, -0.725]],
  [[0.722, -0.05], [0.727, -0.02], [0.741, 0.012], [0.764, 0.04], [0.794, 0.058], [0.825, 0.065], [0.856, 0.058], [0.886, 0.04], [0.909, 0.012], [0.923, -0.02], [0.928, -0.05], [0.918, -0.095], [0.88, -0.13], [0.845, -0.21], [0.805, -0.21], [0.77, -0.13], [0.732, -0.095]],
  [[0.318, -0.05], [0.323, -0.02], [0.337, 0.012], [0.36, 0.04], [0.389, 0.058], [0.42, 0.065], [0.451, 0.058], [0.48, 0.04], [0.503, 0.012], [0.517, -0.02], [0.522, -0.05], [0.514, -0.1], [0.49, -0.13], [0.47, -0.16], [0.46, -0.22], [0.455, -0.3], [0.405, -0.3], [0.4, -0.22], [0.388, -0.16], [0.36, -0.13], [0.328, -0.1]],
  // The crowns stand free: between them one sees through under the coping.
  [[0.075, 0.11], [0.345, 0.11], [0.31, 0.085], [0.275, 0.062], [0.24, 0.045], [0.21, 0.04], [0.18, 0.045], [0.145, 0.062], [0.11, 0.085]],
  [[0.487, 0.11], [0.757, 0.11], [0.722, 0.085], [0.687, 0.062], [0.652, 0.045], [0.622, 0.04], [0.592, 0.045], [0.557, 0.062], [0.522, 0.085]],
]
export const opening = { half: 4.24, foot: 1.74, head: 6.95 }
// A stem every 82.5 cm, the first and the last at the edges of the frame (A46137S). The units of
// neighbours stand half a tier apart.
const pitch = 0.825,
  tier = 2.6,
  middle = 4.24
// One thick plate, pierced. Outwards it is flat, with ribs 7 cm across that run together into
// broad stems (A47920). The openings widen towards the avenue, where each rib is a narrow rounded
// rod (A46137S). The coping stands about 20 cm before either face, by its shadow line in both.
const deep = 0.1
const steps = [
  { z: deep, wider: 0 },
  { z: 0.025 - deep, wider: 0.013 },
  { z: -deep, wider: 0.022 },
]

const area = (ring: P[]) =>
  ring.reduce((sum, [x, y], i) => {
    const [u, v] = ring[(i + 1) % ring.length]
    return sum + (x * v - u * y) / 2
  }, 0)
// What of an opening lies inside the frame, a centimetre clear of it.
function framed(ring: P[]) {
  const { half, foot, head } = opening
  const edges = [
    ([x]: P) => half - 0.01 - x,
    ([x]: P) => x + half - 0.01,
    ([, y]: P) => y - foot - 0.01,
    ([, y]: P) => head - 0.01 - y,
  ]
  for (const inside of edges)
    ring = ring.flatMap((b, i) => {
      const a = ring[(i + ring.length - 1) % ring.length]
      const [p, q] = [inside(a), inside(b)]
      const cut: P = [a[0] + ((b[0] - a[0]) * p) / (p - q), a[1] + ((b[1] - a[1]) * p) / (p - q)]
      return p >= 0 === q >= 0 ? (q >= 0 ? [b] : []) : q >= 0 ? [cut, b] : [cut]
    })
  return ring
}
// One point more on every side of an outline, on a curve through its neighbours. Sharp corners stay.
const rounded = (ring: P[]) =>
  ring.flatMap((b, i): P[] => {
    const n = ring.length
    const [a, c, d] = [ring[(i + n - 1) % n], ring[(i + 1) % n], ring[(i + 2) % n]]
    const bend = (p: P, q: P, r: P) => {
      const [u, v, x, y] = [q[0] - p[0], q[1] - p[1], r[0] - q[0], r[1] - q[1]]
      return Math.abs(Math.atan2(u * y - v * x, u * x + v * y))
    }
    if (bend(a, b, c) > 1 || bend(b, c, d) > 1) return [b]
    const mid = (k: 0 | 1) => (9 * (b[k] + c[k]) - a[k] - d[k]) / 16
    return [b, [mid(0), mid(1)]]
  })
const every = holes.map(rounded)
// The crown is slimmer up there.
const slim = holes[0].map(([x, y]): P => [0.76 * x, y > -0.1 ? y - 0.055 : y])
const highest = [slim, holes[1], holes[2], ...crest].map(rounded)
// The outline moved outwards all round, at sharp tips no further than one and a half times.
const widened = (ring: P[], by: number) =>
  ring.map(([x, y], i): P => {
    const [a, b] = [ring[(i + ring.length - 1) % ring.length], ring[(i + 1) % ring.length]]
    const unit = (u: number, v: number) => {
      const l = Math.hypot(u, v) || 1
      return [u / l, v / l]
    }
    const [p, q] = [unit(x - a[0], y - a[1]), unit(b[0] - x, b[1] - y)]
    const n = unit(-p[1] - q[1], p[0] + q[0])
    const reach = by / Math.max(0.67, -n[0] * p[1] + n[1] * p[0])
    return [x + n[0] * reach, y + n[1] * reach]
  })

// Small openings widen less, or they would run into their neighbours.
const slender = (ring: P[]) => Math.min(1, Math.sqrt(Math.abs(area(ring))) / 0.12)

// The sides between two ribs see little of the sky. A trace of this openwork
// gives them .6 of the light of the fronts, with the light that white plaster
// passes to and fro counted in. The gaps in A47920 look a little darker still.
// The light grid is far too coarse for such gaps, so honour.ts draws the sides
// on their own, in a darker tone.
export const sidesLight = 0.5
export function fountains(sides: boolean) {
  const g = new Shape()
  const { half, foot, head } = opening
  const cut: P[][] = []
  for (let i = -6; i <= 6; i++)
    for (let k = -3; k <= 3; k++) {
      const y = middle + (k + (i % 2 ? 0.5 : 0)) * tier
      const top = y > head - 0.5
      ;(top ? highest : every).forEach((hole, n) => {
        // Crown and small arch over a weak stem stand on an axis.
        for (const s of n === 0 || (top && n === 5) ? [1] : [-1, 1]) {
          const ring = framed(hole.map(([u, v]) => [i * pitch + s * u, y + v]))
          const size = area(ring)
          // Clockwise, so that the plate lies to the left of each outline.
          if (Math.abs(size) > 2e-4) cut.push(size > 0 ? ring.reverse() : ring)
        }
      })
      // A collar on each stem, towards the avenue.
      if (!sides && Math.abs(i) < 6 && y + 0.8 > foot && y + 0.8 < head - 0.05)
        g.at(i * pitch, y + 0.782, -0.075, 0, () =>
          g.block(0, 0, 0, i % 5 || !i ? 0.17 : 0.1, 0.045, 0.1),
        )
    }
  const at = steps.map(({ wider }) =>
    cut.map((ring) => (wider ? widened(ring, wider * slender(ring)) : ring)),
  )
  for (let k = 1; k < steps.length; k++) {
    if ((k === 1) !== sides) continue
    const [z, Z] = [steps[k - 1].z, steps[k].z]
    at[k - 1].forEach((ring, n) => {
      const next = at[k][n]
      ring.forEach(([x, y], i) => {
        const m = (i + 1) % ring.length
        const [a, b] = [ring[m], next[m]]
        g.quad([x, y, z], [next[i][0], next[i][1], Z], [b[0], b[1], Z], [a[0], a[1], z])
      })
    })
  }
  if (!sides)
    for (const back of [false, true]) {
      const z = back ? -deep : deep
      const rings = at[back ? 2 : 0].map((ring) => ring.map(([x, y]) => new Vector2(x, y)))
      // The frame hides a rim on the side where the openings are wider.
      const rim = back ? 0.03 : 0
      const edge = [
        [-half - rim, foot - rim],
        [half + rim, foot - rim],
        [half + rim, head + rim],
        [-half - rim, head + rim],
      ].map(([x, y]) => new Vector2(x, y))
      const points = [edge, ...rings].flat().map((p) => [p.x, p.y, z])
      for (const [a, b, c] of ShapeUtils.triangulateShape(edge, rings))
        if (back) g.tri(points[a], points[c], points[b])
        else g.tri(points[a], points[b], points[c])
    }
  return g.geometry()
}

// Reeded plinth, sloping sill, coping and the ornamented uprights.
// Both faces are the same. The length runs between two shafts.
export const length = 9.5
export function frame(floors = false) {
  const g = new Shape(floors)
  const l = length,
    { half, foot, head } = opening
  g.block(0, 0, 0, l, 1.36, 0.7)
  for (const turn of [0, 180])
    g.at(0, 0, 0, turn, () => {
      g.at(0, 0, 0.35, 0, () => g.reeds(-l / 2, l / 2, 0, 1.36, 76, 0.045, 0.22))
      // The sill leans back, and carries slanting leaves.
      const n = 40,
        w = (2 * half) / n
      for (let i = 0; i < n; i++) {
        const x = -half + i * w
        const at = (u: number, t: number, o = 0) => [x + u, 1.47 + 0.24 * t, 0.37 - 0.2 * t + o]
        const lean = w * 0.55
        g.quad(at(0, 0), at(w * 0.5, 0, 0.022), at(w * 0.5 + lean, 1, 0.022), at(lean, 1))
        g.quad(at(w * 0.5, 0, 0.022), at(w, 0), at(w + lean, 1), at(w * 0.5 + lean, 1, 0.022))
      }
      for (const s of [-1, 1]) {
        g.at(0, 0, 0.3, 0, () => {
          const a = s > 0 ? half + 0.1 : -l / 2 + 0.02,
            b = s > 0 ? l / 2 - 0.02 : -half - 0.1
          g.stack(a, b, 1.5, head, 15, 0.035)
        })
      }
      g.at(0, 0, 0.38, 0, () => g.slots(-l / 2, l / 2, head + 0.05, head + 0.14, 118, 0.34, 0.03))
    })
  // Solid behind the sill, then the two ends.
  g.prism(
    [
      [-l / 2, 0.4],
      [l / 2, 0.4],
      [l / 2, -0.4],
      [-l / 2, -0.4],
    ],
    1.36,
    1.47,
    true,
  )
  g.block(0, 1.46, 0, 2 * half + 0.1, foot - 1.46, 0.32)
  for (const s of [-1, 1]) g.block((s * (half + l / 2)) / 2, 1.46, 0, l / 2 - half, head - 1.46, 0.6)
  g.prism(
    [
      [-l / 2, 0.33],
      [l / 2, 0.33],
      [l / 2, -0.33],
      [-l / 2, -0.33],
    ],
    head,
    head + 0.05,
    true,
  )
  g.block(0, head + 0.05, 0, l, 0.1, 0.7)
  g.prism(
    [
      [-l / 2, 0.42],
      [l / 2, 0.42],
      [l / 2, -0.42],
      [-l / 2, -0.42],
    ],
    head + 0.14,
    head + 0.31,
    true,
    1,
  )
  return g.geometry()
}
