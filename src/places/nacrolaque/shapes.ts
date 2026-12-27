import { Color } from 'three'
import { flat, Painted, type Ink, type Point as P } from '../../geometry/painted.ts'
import { cabin, core, disc, plinth, scales, trunk } from './plan.ts'

// Shapes of the Nacrolaque kiosk with their own paint. Facet 0 looks west, where the name hangs.
const side = Math.tan(Math.PI / 8)
const facet = (w: Painted, k: number, fn: () => void) => w.at(0, 0, 0, 90 + 45 * k, fn)
const hash = (x: number, y: number, z: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return s - Math.floor(s)
}
function cloud(x: number, y: number, seed: number) {
  const [i, j] = [Math.floor(x), Math.floor(y)]
  const [u, v] = [x - i, y - j].map((f) => f * f * (3 - 2 * f))
  const at = (a: number, b: number) => hash(i + a, j + b, seed)
  return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v
}
// Mother of pearl: sheets of one pale ground that differ a little, with flowing clouds in them that
// lean to rose and to green. Both photographs show the clouds and the difference between sheets;
// they are black and white, so the tint is that of the material.
function pearl(seed: number, tone = 1): Ink {
  const c = new Color()
  return ([x, y]) => {
    const wx = x + 0.32 * (cloud(x * 2.1, y * 1.6, seed + 5) - 0.5)
    const wy = y + 0.4 * (cloud(x * 1.7, y * 1.4, seed + 9) - 0.5)
    const n =
      0.55 * cloud(wx * 5, wy * 2.4, seed) +
      0.3 * cloud(wx * 13, wy * 6, seed + 1) +
      0.15 * cloud(wx * 29, wy * 15, seed + 2)
    const sheen = cloud(wx * 2.6, wy * 1.9, seed + 3) - 0.5
    // Veils of light through a greyer ground, and every sheet cut from another piece.
    const l = tone * (0.86 + 0.3 * (hash(seed, 1, 1) - 0.5)) * (0.42 + 0.95 * n ** 1.35)
    return c.setRGB(0.56 * l * (1 + 0.24 * sheen), 0.55 * l, 0.515 * l * (1 - 0.3 * sheen))
  }
}

// One oval: fifteen sheets of nacrolaque in a thin frame, five across and three high.
const bars = { across: 5, high: 3, gap: 0.014 }
export function ovals() {
  const w = new Painted()
  scales.forEach(({ apothem, half, foot, top }, ring) => {
    const mid = (foot + top) / 2,
      tall = (top - foot) / 2
    for (let k = 0; k < 8; k++)
      facet(w, k, () => {
        for (let i = 0; i < bars.across; i++)
          for (let j = 0; j < bars.high; j++) {
            const ink = pearl(1 + ring * 200 + k * 20 + i * 3 + j)
            const x0 = half * ((2 * i) / bars.across - 1) + bars.gap / 2,
              x1 = half * ((2 * (i + 1)) / bars.across - 1) - bars.gap / 2
            const y0 = foot + ((top - foot) * j) / bars.high + bars.gap / 2,
              y1 = foot + ((top - foot) * (j + 1)) / bars.high - bars.gap / 2
            const n = 7,
              m = 16
            const edge = (x: number) => tall * Math.sqrt(Math.max(0, 1 - (x / (half - 0.012)) ** 2))
            const at = (x: number, t: number): P => {
              const lo = Math.max(y0, mid - edge(x)),
                hi = Math.min(y1, mid + edge(x))
              return [x, hi > lo ? lo + (hi - lo) * t : j === 1 ? mid : j ? y0 : y1, apothem]
            }
            for (let a = 0; a < n; a++)
              for (let b = 0; b < m; b++) {
                const [p, q] = [x0 + ((x1 - x0) * a) / n, x0 + ((x1 - x0) * (a + 1)) / n]
                w.quad(ink, at(p, b / m), at(q, b / m), at(q, (b + 1) / m), at(p, (b + 1) / m))
              }
          }
      })
  })
  return w.done('glazed nacrolaque')
}

// What carries the ovals: their dark backs, the thin rims, and plain timber behind.
export function timber() {
  const w = new Painted()
  const back = flat(0x2c2822),
    rim = flat(0x8c8575),
    wood = flat(0x5a4f3f),
    roof = flat(0x55585a)
  scales.forEach(({ apothem, half, foot, top }) => {
    const mid = (foot + top) / 2,
      tall = (top - foot) / 2,
      n = 72
    const at = (i: number, grow: number, z: number): P => {
      const a = (2 * Math.PI * i) / n
      return [(half + grow) * Math.sin(a), mid + (tall + grow) * Math.cos(a), z]
    }
    const [f, b] = [apothem + 0.012, apothem - 0.05]
    for (let k = 0; k < 8; k++)
      facet(w, k, () => {
        for (let i = 0; i < n; i++) {
          w.tri(
            back,
            [0, mid, apothem - 0.006],
            at(i + 1, 0, apothem - 0.006),
            at(i, 0, apothem - 0.006),
          )
          w.tri(wood, [0, mid, b], at(i, 0, b), at(i + 1, 0, b))
          w.quad(rim, at(i + 1, 0, b), at(i, 0, b), at(i, 0, f), at(i + 1, 0, f))
          w.quad(rim, at(i + 1, 0, f), at(i, 0, f), at(i, -0.018, f), at(i + 1, -0.018, f))
          w.quad(
            rim,
            at(i + 1, -0.018, f),
            at(i, -0.018, f),
            at(i, -0.018, apothem - 0.006),
            at(i + 1, -0.018, apothem - 0.006),
          )
        }
        // Two rails along the back and a post down to the cabin.
        for (const y of [foot + (top - foot) / 3, foot + (2 * (top - foot)) / 3]) {
          const reach = half * 0.93
          w.box(wood, -reach, reach, y - 0.04, y + 0.04, b - 0.06, b)
        }
        w.box(wood, -0.05, 0.05, foot + 0.12, top - 0.12, b - 0.13, b - 0.06)
        const y = foot + (2 * (top - foot)) / 3
        w.box(wood, -0.04, 0.04, y - 0.12, y - 0.04, core.apothem - 0.05, b - 0.06)
      })
  })
  for (let k = 0; k < 8; k++)
    facet(w, k, () => {
      const a = core.apothem,
        h = a * side
      w.quad(back, [-h, cabin.top, a], [h, cabin.top, a], [h, core.top, a], [-h, core.top, a])
      const r = trunk.sleeve
      w.quad(
        roof,
        [-h, core.top, a],
        [h, core.top, a],
        [r * side, core.top + 0.08, r],
        [-r * side, core.top + 0.08, r],
      )
    })
  return w.done('nacrolaque timber')
}

// The glazed cabin: eight sides of pearl with an oval window in each, a pale rim round it.
export function walls() {
  const w = new Painted()
  const { apothem: a, foot, top, window: o } = cabin
  const h = a * side,
    mid = (o.foot + o.top) / 2,
    tall = (o.top - o.foot) / 2,
    n = 64
  for (let k = 0; k < 8; k++)
    facet(w, k, () => {
      const ink = pearl(700 + k, 0.62)
      const inner = (i: number, z: number, grow = 0): P => {
        const t = (2 * Math.PI * i) / n
        return [(o.half + grow) * Math.sin(t), mid + (tall + grow) * Math.cos(t), z]
      }
      // The same bearing carried out to the edge of the side.
      const outer = (i: number, z: number): P => {
        const t = (2 * Math.PI * i) / n
        const [s, c] = [Math.sin(t), Math.cos(t)]
        const up = c > 0 ? top - mid : mid - foot
        const q = Math.min(h / Math.max(1e-6, Math.abs(s)), up / Math.max(1e-6, Math.abs(c)))
        return [s * q, mid + c * q, z]
      }
      const mix = (p: P, q: P, t: number) => p.map((v, i) => v + (q[i] - v) * t) as P
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 4; j++) {
          const e = (m: number, t: number, z: number) => mix(inner(m, z), outer(m, z), t)
          const [s, t] = [j / 4, (j + 1) / 4]
          w.quad(ink, e(i + 1, s, a), e(i, s, a), e(i, t, a), e(i + 1, t, a))
          const back = a - 0.07
          w.quad(ink, e(i, s, back), e(i + 1, s, back), e(i + 1, t, back), e(i, t, back))
        }
      for (let i = 0; i < n; i++) {
        const metal = flat(0xb9b4a6)
        w.quad(
          metal,
          inner(i, a + 0.015, 0.012),
          inner(i + 1, a + 0.015, 0.012),
          inner(i + 1, a + 0.015, -0.014),
          inner(i, a + 0.015, -0.014),
        )
        w.quad(
          metal,
          inner(i, a + 0.015, -0.014),
          inner(i + 1, a + 0.015, -0.014),
          inner(i + 1, a - 0.07, -0.014),
          inner(i, a - 0.07, -0.014),
        )
        w.quad(
          metal,
          inner(i + 1, a, 0.012),
          inner(i, a, 0.012),
          inner(i, a + 0.015, 0.012),
          inner(i + 1, a + 0.015, 0.012),
        )
      }
    })
  return w.done('glazed nacrolaque walls')
}

// The black stepped foot, polished like lacquer.
export function step() {
  const w = new Painted()
  const black = flat(0x070706)
  for (let k = 0; k < 8; k++)
    facet(w, k, () => {
      plinth.forEach(({ apothem: a, foot, top }, i) => {
        const h = a * side,
          b = i ? 0 : plinth[1].apothem
        w.quad(black, [-h, foot, a], [h, foot, a], [h, top, a], [-h, top, a])
        w.quad(black, [-h, top, a], [h, top, a], [b * side, top, b], [-b * side, top, b])
      })
    })
  return w.done('glazed nacrolaque foot')
}
export function base() {
  const w = new Painted()
  const { r, top } = disc
  w.turned(
    flat(0xb7b1a2),
    0,
    0,
    [
      [r, -0.1],
      [r, top - 0.012],
      [r - 0.012, top],
      [2, top],
    ],
    96,
  )
  return w.done('nacrolaque disc')
}

// Inside: a dark sleeve round the trunk, a low table round it, and the few things that both
// photographs show on it. A clock with a pale face stands on the side to the west.
export function inside() {
  const w = new Painted()
  const dark = flat(0x2a211a),
    pale = flat(0xd9d2c0),
    brown = flat(0x4a3423)
  w.turned(
    dark,
    0,
    0,
    [
      [trunk.sleeve, cabin.foot],
      [trunk.sleeve, cabin.top],
    ],
    40,
  )
  w.turned(
    dark,
    0,
    0,
    [
      [1.5, cabin.foot],
      [1.5, 0.86],
      [1.52, 0.86],
      [1.52, 0.9],
      [trunk.sleeve, 0.9],
    ],
    48,
  )
  // Ceiling, facing down.
  for (let k = 0; k < 8; k++)
    facet(w, k, () => {
      const a = cabin.apothem,
        h = a * side
      w.tri(flat(0x8d877a), [h, cabin.top, a], [-h, cabin.top, a], [0, cabin.top, 0])
      w.quad(
        flat(0x55585a),
        [-h, cabin.top + 0.01, a],
        [h, cabin.top + 0.01, a],
        [core.apothem * side, cabin.top + 0.04, core.apothem],
        [-core.apothem * side, cabin.top + 0.04, core.apothem],
      )
    })
  const top = 0.9
  facet(w, 0, () => {
    w.box(brown, -0.42, 0.08, top, top + 0.11, 0.95, 1.2)
    // The clock.
    const n = 32,
      y = top + 0.32,
      r = 0.17
    for (let i = 0; i < n; i++) {
      const at = (j: number, q: number, z: number): P => {
        const t = (2 * Math.PI * j) / n
        return [-0.17 + q * Math.sin(t), y + q * Math.cos(t), z]
      }
      w.tri(pale, [-0.17, y, 1.12], at(i + 1, r, 1.12), at(i, r, 1.12))
      w.quad(brown, at(i + 1, r, 1.02), at(i, r, 1.02), at(i, r, 1.13), at(i + 1, r, 1.13))
      w.tri(brown, [-0.17, y, 1.02], at(i, r, 1.02), at(i + 1, r, 1.02))
    }
    for (const [x, z, s] of [
      [0.42, 1.12, 1],
      [0.6, 0.98, 1.25],
    ])
      w.turned(
        pale,
        x,
        z,
        [
          [0.075 * s, top],
          [0.075 * s, top + 0.02],
          [0.02 * s, top + 0.03],
          [0.02 * s, top + 0.13 * s],
          [0.1 * s, top + 0.13 * s],
          [0.03 * s, top + 0.33 * s],
          [0, top + 0.33 * s],
        ],
        20,
      )
  })
  return w.done('nacrolaque inside')
}
