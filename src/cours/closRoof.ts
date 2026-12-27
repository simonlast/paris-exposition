import { Form, type XYZ } from './form.ts'

// The roof of Le Clos-Normand. Two air photographs from different sides,
// A-144_0025 of 24 May and D-117_0024 of 9 October 1925, show it: a steep hipped
// roof that rises from the terrace, a flat-topped dormer along either slope, a
// small one in the west hip, then a lower roof with two pairs of white chimneys
// at its end. One set of measures puts every corner within 2 pixels on both.
// Inferred: the covering, plain flat tiles; the number of lights in the north
// dormer; the plain east gable.
export const closRoof = {
  // West eave, ends of the ridge, half the width between the eaves.
  west: -3.9,
  ridge: [1, 8.3],
  half: 4.9,
  eave: 3.75,
  peak: 10.9,
  low: { x1: 14.3, peak: 8.6 },
  dormer: { x: [0.4, 7.4], out: 3.4, top: 8.02 },
  light: { x: -1.9, half: 0.75, top: 7.75 },
  chimneys: { x: 13.75, z: [-3.1, -1.7, 2.2, 3.4], top: 9.6 },
}
const lime = 0xeae2d1
const joinery = 0xd9d2c1
const tones = [0x8d7868, 0x7f6c5e, 0x9a8370, 0x85756a, 0x766558, 0x927a66]

type Slope = {
  out: number
  rise: [number, number]
  // Ends of a course at a distance `d` from the ridge, on plan.
  row: (d: number) => [number, number]
  open?: (x: number, d: number) => boolean
}
// One slope in a frame with x along the eave and z out, from the ridge at z = 0.
function slope(f: Form, { out, rise: [low, high], row, open }: Slope) {
  const drop = (high - low) / out,
    c = Math.hypot(1, drop)
  const at = (x: number, d: number, h = 0): XYZ => [x, high - drop * d + h / c, d + (h * drop) / c]
  f.use('wood', 0x3a3029)
  const [[a, b], [p, q]] = [row(0), row(out)]
  f.quad(at(p, out), at(q, out), at(b, 0), at(a, 0))
  const n = Math.round((out * c) / 0.19),
    step = (out + 0.09) / n
  for (let i = 1; i <= n; i++) {
    const foot = i * step,
      top = foot - step * 1.12
    const [l, r] = row(foot - step / 2)
    const weather = f.vary(0.05)
    let x = l - 0.17 * (i % 2 ? 0.5 : 0.02)
    while (x < r) {
      const u = Math.max(l, x),
        v = Math.min(r, x + 0.172)
      x += 0.175
      if (v - u < 0.02 || open?.((u + v) / 2, foot - step / 2)) continue
      const h = 0.024 + 0.008 * f.random(),
        end = foot + 0.01 * (f.random() - 0.5)
      f.use('tile', tones[Math.floor(f.random() * tones.length)], weather * f.vary(0.09))
      const [e0, e1] = [at(u, end, h), at(v, end, h + 0.004 * (f.random() - 0.5))]
      f.quad(e0, e1, at(v, Math.max(0, top), 0.004), at(u, Math.max(0, top), 0.004))
      f.quad(at(u, end, -0.002), at(v, end, -0.002), e1, e0)
    }
  }
}
// Half-round tiles that close a ridge or a hip.
function capping(f: Form, a: XYZ, b: XYZ) {
  const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.36)
  const at = (t: number, up: number): XYZ => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t + up,
    a[2] + (b[2] - a[2]) * t,
  ]
  for (let i = 0; i < n; i++) {
    f.use('tile', tones[Math.floor(f.random() * tones.length)], 0.95 * f.vary(0.08))
    f.tube([at(i / n, 0.012), at((i + 1.08) / n, 0.028)], 0.1, 8)
  }
}
// A dormer with a flat top, in the frame of its slope: front at z, from a to b.
function dormer(
  f: Form,
  a: number,
  b: number,
  z: number,
  foot: number,
  top: number,
  back: number,
  count: number,
) {
  const mid = (a + b) / 2,
    [sill, head] = [Math.max(foot + 0.14, top - 1.3), top - 0.3],
    bay = (b - a - 0.2) / count
  f.use('limewash', lime)
  f.slab(
    [
      [a, foot - 0.15],
      [b, foot - 0.15],
      [b, top - 0.1],
      [a, top - 0.1],
    ],
    z - 0.16,
    0.16,
    Array.from({ length: count }, (_, i) => {
      const c = a + 0.1 + (i + 0.5) * bay
      return [
        [c - bay * 0.36, sill],
        [c + bay * 0.36, sill],
        [c + bay * 0.36, head],
        [c - bay * 0.36, head],
      ]
    }),
  )
  // The cheeks run back into the slope, which cuts them off.
  for (const x of [a + 0.08, b - 0.08])
    f.box(x, foot - 0.15, (z - 0.1 + back) / 2, 0.16, top - 0.1 - foot + 0.15, z - 0.1 - back, 0.004)
  for (let i = 0; i < count; i++) {
    const c = a + 0.1 + (i + 0.5) * bay,
      w = bay * 0.72
    f.use('plaster', 0x4a443b)
    f.box(c, sill - 0.02, z - 0.17, w + 0.04, head - sill + 0.04, 0.02)
    f.use('pane', 0xdfe8e6)
    f.box(c, sill, z - 0.1, w, head - sill, 0.006)
    f.use('wood', joinery)
    for (const x of [c - w / 2 + 0.03, c, c + w / 2 - 0.03])
      f.box(x, sill, z - 0.08, 0.055, head - sill, 0.05, 0.004)
    for (const y of [sill, sill + (head - sill) * 0.62, head - 0.05])
      f.box(c, y, z - 0.081, w, 0.05, 0.045, 0.004)
    f.box(c, sill - 0.05, z + 0.03, w + 0.08, 0.05, 0.12, 0.006)
  }
  f.use('limewash', lime)
  f.box(mid, top - 0.24, (z + 0.18 + back) / 2, b - a + 0.3, 0.24, z + 0.18 - back, 0.012)
  f.use('zinc', 0xa9a696)
  f.box(mid, top - 0.005, (z + 0.2 + back) / 2, b - a + 0.34, 0.03, z + 0.2 - back, 0.006)
}

export function closHighRoof(f: Form, terrace: number) {
  const { west, ridge, half, eave, peak, low, dormer: long, light, chimneys } = closRoof
  const fall = (peak - eave) / half
  const [r0, r1] = ridge
  for (const s of [1, -1])
    f.at(0, 0, 0, s > 0 ? 0 : 180, () => {
      // Turned round, the frame counts x the other way.
      const span = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a])
      const [a, b] = span(...(long.x as [number, number]))
      slope(f, {
        out: half,
        rise: [eave, peak],
        row: (d) => span(r0 + ((west - r0) * Math.min(d, half + 0.09)) / half, r1),
        open: (x, d) =>
          x > a + 0.05 && x < b - 0.05 && d < long.out - 0.05 && peak - fall * d < long.top - 0.05,
      })
      dormer(f, a, b, long.out, peak - fall * long.out, long.top, (peak - long.top) / fall - 0.12, 6)
      slope(f, {
        out: half,
        rise: [eave, low.peak],
        row: () => span(r1 - 0.02, low.x1 + 0.1),
      })
      f.use('limewash', lime)
      const [p, q] = span(west, low.x1)
      f.box((p + q) / 2, terrace - 0.1, half - 0.14, q - p, eave - terrace + 0.08, 0.24, 0.012)
    })
  f.at(r0, 0, 0, 90, () => {
    const out = r0 - west,
      steep = (peak - eave) / out,
      z = r0 - light.x
    slope(f, {
      out,
      rise: [eave, peak],
      row: (d) => [(-half * Math.min(d, out + 0.09)) / out, (half * Math.min(d, out + 0.09)) / out],
      open: (x, d) =>
        Math.abs(x) < light.half - 0.05 && d < z - 0.05 && peak - steep * d < light.top - 0.05,
    })
    dormer(
      f,
      -light.half,
      light.half,
      z,
      peak - steep * z,
      light.top,
      (peak - light.top) / steep - 0.1,
      2,
    )
    f.use('limewash', lime)
    f.box(0, terrace - 0.1, out - 0.14, 2 * half - 0.04, eave - terrace + 0.08, 0.24, 0.012)
  })
  capping(f, [r0, peak, 0], [r1 + 0.05, peak, 0])
  capping(f, [r1, low.peak, 0], [low.x1 + 0.1, low.peak, 0])
  for (const s of [-1, 1]) capping(f, [r0, peak, 0], [west, eave, s * half])
  // Ends of both roofs: the step between them and the gable to the east.
  f.use('limewash', lime)
  for (const [x, top] of [
    [r1 - 0.12, peak],
    [low.x1, low.peak],
  ])
    f.at(x, 0, 0, 270, () =>
      f.slab(
        [
          [-half + 0.04, terrace - 0.1],
          [half - 0.04, terrace - 0.1],
          [half - 0.04, eave - 0.02],
          [0, top - 0.04],
          [-half + 0.04, eave - 0.02],
        ],
        -0.1,
        0.1,
      ),
    )
  for (const z of chimneys.z) {
    f.use('limewash', lime)
    const foot = low.peak - ((low.peak - eave) * (Math.abs(z) + 0.45)) / half
    f.box(chimneys.x, foot - 0.2, z, 0.86, chimneys.top - foot + 0.2, 0.86, 0.05)
    f.box(chimneys.x, chimneys.top - 0.22, z, 1, 0.16, 1, 0.03)
    f.use('plaster', 0x2c2824)
    f.box(chimneys.x, chimneys.top - 0.02, z, 0.5, 0.03, 0.5)
  }
}
