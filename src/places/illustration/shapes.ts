import { Color, ShapeUtils, Vector2 } from 'three'
import { flat, Painted, type Ink, type Point } from '../../geometry/painted.ts'
import { Shape } from '../honour/shape.ts'
import { setLine } from '../../kit/signs/block.ts'
import { poly, type Form } from '../../kit/signs/pen.ts'
import { romanLine } from '../../kit/signs/roman.ts'
import { bay, body, deck, eight, heights, platform, post, roof } from './plan.ts'

// The pavilion of L'Illustration in its own paint. Colours of the roof and posts are those of the
// plate, a night picture, taken a little back to daylight. The door is all from its print.
const tau = 2 * Math.PI
type Facet = { x: number; z: number; turn: number; wide: number }
const facets = (plan: [number, number][]): Facet[] =>
  plan.map(([x, z], i) => {
    const [p, q] = plan[(i + 1) % plan.length]
    const wide = Math.hypot(p - x, q - z)
    // The way out of a side is to the right of its line, seen from above.
    const a = Math.atan2(-(q - z), p - x)
    return { x: (x + p) / 2, z: (z + q) / 2, turn: (-a * 180) / Math.PI, wide }
  })
const each = (
  w: { at: Painted['at'] },
  plan: [number, number][],
  y: number,
  fn: (f: Facet, i: number) => void,
) => facets(plan).forEach((f, i) => w.at(f.x, y, f.z, f.turn, () => fn(f, i)))

// A round bar along a line, for bronze and wire.
export function cord(w: Painted, ink: Ink, line: Point[], r: number, n = 6) {
  const ring = (i: number): Point[] => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const [dx, dy] = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]
    return Array.from({ length: n + 1 }, (_, k) => {
      const t = (tau * k) / n
      const [p, q] = [r * Math.cos(t), r * Math.sin(t)]
      return [line[i][0] + dy * p, line[i][1] - dx * p, line[i][2] + q]
    })
  }
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [ring(i), ring(i + 1)]
    for (let k = 0; k < n; k++) w.quad(ink, a[k], b[k], b[k + 1], a[k + 1])
  }
}
const arc = (x: number, y: number, z: number, r: number, from: number, to: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i): Point => {
    const t = from + ((to - from) * i) / n
    return [x + r * Math.cos(t), y + r * Math.sin(t), z]
  })
function disc(w: Painted, ink: Ink, x: number, y: number, z: number, r: number, deep: number, n = 24) {
  for (let i = 0; i < n; i++) {
    const at = (k: number, d: number): Point => [
      x + r * Math.cos((tau * k) / n),
      y + r * Math.sin((tau * k) / n),
      z + d,
    ]
    w.tri(ink, [x, y, z + deep], at(i, deep), at(i + 1, deep))
    w.quad(ink, at(i, 0), at(i + 1, 0), at(i + 1, deep), at(i, deep))
  }
}
function letters(w: Painted, ink: Ink, forms: Form[], z: number) {
  for (const form of forms) {
    const [outer, ...rest] = form.map((c) => c.map(([x, y]) => new Vector2(x, y)))
    if (ShapeUtils.isClockWise(outer)) outer.reverse()
    for (const c of rest) if (!ShapeUtils.isClockWise(c)) c.reverse()
    const all = [outer, ...rest].flat()
    for (const t of ShapeUtils.triangulateShape(outer, rest))
      w.tri(ink, ...t.map((i): Point => [all[i].x, all[i].y, z]))
  }
}

// Steps of the platform, the black foot under the glass, the flat roof and what it rests on.
export function solids() {
  const g = new Shape()
  g.prism(deck(), -0.1, platform.rise, true)
  g.prism(deck(platform.step), platform.rise, platform.top, true)
  return g.geometry()
}
export function foot() {
  const g = new Shape()
  g.prism(eight(-0.02), platform.top, heights.sill, true)
  for (const [x, z] of eight())
    lathe(g, x, z, [
      [0.215, platform.top],
      [0.215, 0.6],
      [0.205, 0.615],
      [0.1, 0.615],
    ])
  return g.geometry()
}
function lathe(g: Shape, x: number, z: number, section: number[][], n = 40) {
  for (let k = 1; k < section.length; k++) {
    const row = ([r, y]: number[]) =>
      Array.from({ length: n + 1 }, (_, i) => [
        x + r * Math.sin((tau * i) / n),
        y,
        z + r * Math.cos((tau * i) / n),
      ])
    g.sheet([row(section[k - 1]), row(section[k])])
  }
}
// Fluted shafts on a round foot, one at every corner of the body.
export function columns() {
  const g = new Shape()
  const flutes = 14,
    n = flutes * 8
  for (const [x, z] of eight()) {
    lathe(g, x, z, [
      [0.196, 0.615],
      [0.203, 0.63],
      [0.196, 0.647],
      [0.184, 0.65],
      [0.18, 0.67],
    ])
    const row = (y: number) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const q = Math.abs(((i / 8) % 1) * 2 - 1)
        const r = 0.176 - 0.017 * Math.sqrt(Math.max(0, 1 - (1 - q) ** 2 / 0.72))
        const a = (tau * i) / n
        return [x + r * Math.sin(a), y, z + r * Math.cos(a)]
      })
    g.sheet([row(0.66), row(1.8), row(heights.glass + 0.02)])
  }
  return g.geometry()
}

// Pale silk hangs close behind the glass, so the panes are light and mirror the avenue.
const silk = (seed: number): Ink => {
  const c = new Color()
  return ([x, y]) => {
    const f = 0.5 + 0.5 * Math.sin(x * 61 + seed + 1.3 * Math.sin(x * 23 + seed))
    const l = 0.5 + 0.1 * f - 0.05 * Math.max(0, 1.2 - y)
    return c.setRGB(l, 0.955 * l, 0.84 * l)
  }
}
function pane(w: Painted, ink: Ink, x0: number, x1: number, y0: number, y1: number, z: number) {
  const n = Math.max(1, Math.round((x1 - x0) / 0.02))
  for (let i = 0; i < n; i++) {
    const [a, b] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n]
    w.quad(ink, [a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z])
  }
}
export function glass() {
  const w = new Painted()
  each(w, eight(-0.05), 0, ({ wide }, i) => {
    if (i === 6) return
    pane(w, silk(i * 7), -wide / 2, wide / 2, heights.sill, heights.glass, 0)
  })
  // The window with three sides to the west.
  const x = -body.x - bay.out
  const line: [number, number][] = [
    [-body.x, -bay.half],
    [x, 0],
    [-body.x, bay.half],
  ]
  for (const [i, f] of facets(line).slice(0, 2).entries())
    w.at(f.x, 0, f.z, f.turn, () => pane(w, silk(50 + i), -f.wide / 2, f.wide / 2, 0.95, 2.5, 0))
  w.at(-body.x + 0.05, 0, 0, 90, () =>
    pane(w, silk(9), -body.side, body.side, heights.sill, heights.glass, 0),
  )
  return w.done('glazed illustration panes')
}

// One bronze door of Edgar Brandt's, standing on its sill, outwards to +z.
const bronze = flat(0x2f271c),
  bright = flat(0x67573b),
  worn = flat(0x43382a)
export const door = { sill: heights.sill, high: 2.02 } as const
export function bronzeDoor() {
  const w = new Painted()
  const { high } = door
  // The frame steps down to the leaves in four mouldings.
  for (const [a, b, z] of [
    [0.55, 0.52, 0.05],
    [0.52, 0.495, 0.075],
    [0.495, 0.475, 0.058],
    [0.475, 0.455, 0.036],
  ]) {
    for (const s of [-1, 1])
      w.box(bronze, Math.min(s * a, s * b), Math.max(s * a, s * b), 0, high - 0.55 + b, -0.02, z)
    w.box(bronze, -b, b, high - 0.55 + b, high - 0.55 + a, -0.02, z)
  }
  // A row of small fluted blocks on the lintel.
  for (let i = 0; i < 27; i++) {
    const x = -0.52 + (1.04 * (i + 0.5)) / 27
    w.box(i % 2 ? bronze : worn, x - 0.0165, x + 0.0165, high, high + 0.055, 0, i % 2 ? 0.05 : 0.064)
  }
  w.box(bronze, -0.455, 0.455, 0, 0.17, -0.02, 0.016)
  for (const s of [-1, 1]) {
    // Beads round each pane.
    const [x0, x1, y0, y1] = [0.036, 0.448, 0.182, 1.915]
    const bead = (x: number, y: number) =>
      w.box(bright, x - 0.0052, x + 0.0052, y - 0.0052, y + 0.0052, 0, 0.022)
    for (let y = y0; y <= y1; y += 0.0178) for (const x of [x0, x1]) bead(s * x, y)
    for (let x = x0; x <= x1; x += 0.0178) for (const y of [y0, y1]) bead(s * x, y)
    for (const x of [x0, x1]) w.box(bronze, s * x - 0.009, s * x + 0.009, 0.17, 1.93, -0.02, 0.014)
    for (const y of [y0, y1])
      w.box(
        bronze,
        Math.min(s * x0, s * x1),
        Math.max(s * x0, s * x1),
        y - 0.009,
        y + 0.009,
        -0.02,
        0.014,
      )
    w.box(
      bronze,
      Math.min(s * 0.03, s * 0.455),
      Math.max(s * 0.03, s * 0.455),
      1.925,
      1.955,
      -0.02,
      0.03,
    )
    // The side strip: eleven ribbed discs with a pierced diamond between two of them.
    const c = s * 0.622
    for (const x of [-0.052, 0.052]) w.box(bronze, c + x - 0.01, c + x + 0.01, 0.17, 1.96, -0.02, 0.03)
    w.box(bronze, c - 0.062, c + 0.062, 0, 0.18, -0.02, 0.03)
    w.box(bronze, c - 0.062, c + 0.062, 1.955, 1.99, -0.02, 0.036)
    for (let i = 0; i < 11; i++) {
      const y = 0.262 + 0.1602 * i
      disc(w, bright, c, y, 0.012, 0.0265, 0.016)
      disc(w, worn, c, y, 0.028, 0.0085, 0.01, 12)
      for (let k = 0; k < 18; k++) {
        const t = (tau * k) / 18
        cord(
          w,
          worn,
          [
            [c + 0.012 * Math.cos(t), y + 0.012 * Math.sin(t), 0.029],
            [c + 0.025 * Math.cos(t), y + 0.025 * Math.sin(t), 0.029],
          ],
          0.0016,
          4,
        )
      }
      for (const u of [-1, 1])
        for (const v of [-1, 1]) {
          if ((i === 0 && v < 0) || (i === 10 && v > 0)) continue
          // From the disc out to the edge of the strip, half way to the next one.
          const line = Array.from({ length: 9 }, (_, k): Point => {
            const t = (Math.PI / 2) * (k / 8)
            return [c + u * (0.044 - 0.044 * Math.cos(t)), y + v * (0.02 + 0.06 * Math.sin(t)), 0.008]
          })
          cord(w, bronze, line, 0.0065, 6)
        }
    }
  }
  // The middle strip of ninety narrow plates, with a flared rib on both sides by the medallion.
  w.box(bronze, -0.034, 0.034, 0, 1.955, -0.02, 0.02)
  for (let i = 0; i < 92; i++)
    w.box(
      i % 2 ? worn : bright,
      -0.021,
      0.021,
      0.18 + i * 0.0192,
      0.18 + i * 0.0192 + 0.0135,
      0.02,
      0.031,
    )
  const mid = 1.075
  for (const s of [-1, 1])
    for (let k = 0; k < 12; k++) {
      const [a, b] = [k / 12, (k + 1) / 12].map((t) => mid - 0.345 + 0.69 * t)
      const wide = (y: number) => 0.005 + 0.006 * (Math.abs(y - mid) / 0.345) ** 6
      const x0 = s * 0.036,
        x1 = s * (0.036 + 2 * wide((a + b) / 2))
      w.box(worn, Math.min(x0, x1), Math.max(x0, x1), a, b, 0, 0.04)
    }
  // The medallion: a ring of small plates, and open loops round it with a bud between two of them.
  const r = 0.272
  cord(w, bronze, arc(0, mid, 0.014, r, 0, tau, 72), 0.013, 8)
  cord(w, bronze, arc(0, mid, 0.014, r - 0.027, 0, tau, 72), 0.006, 6)
  for (let i = 0; i < 110; i++) {
    const t = (tau * (i + 0.5)) / 110
    cord(
      w,
      bright,
      [
        [(r - 0.022) * Math.cos(t), mid + (r - 0.022) * Math.sin(t), 0.022],
        [(r - 0.004) * Math.cos(t), mid + (r - 0.004) * Math.sin(t), 0.022],
      ],
      0.0052,
      4,
    )
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const t = (s > 0 ? 0 : Math.PI) + ((i - 3) * 24.2 * Math.PI) / 180
      const c: [number, number] = [(r + 0.016) * Math.cos(t), mid + (r + 0.016) * Math.sin(t)]
      cord(w, bright, arc(c[0], c[1], 0.012, 0.052, t - 1.9, t + 1.9, 20), 0.0058, 6)
      if (i < 6) {
        const b = t + (12.1 * Math.PI) / 180
        disc(w, bright, (r + 0.026) * Math.cos(b), mid + (r + 0.026) * Math.sin(b), 0, 0.012, 0.024, 10)
      }
    }
  return w.done('cast illustration door')
}

// The lit band with the name, over the glass: fish scales drawn with a fine gold line, dark capitals.
const amber = (seed: number): Ink => {
  const c = new Color()
  return ([x, y]) => {
    const l = 0.58 + 0.05 * Math.sin(3 * x + seed) + 0.03 * Math.sin(11 * x + 7 * y)
    return c.setRGB(l, 0.86 * l, 0.6 * l)
  }
}
const out = 0.2
export function band() {
  const w = new Painted()
  const { glass: y0, band: y1 } = heights
  const gold = flat(0x9a7434),
    ink = flat(0x2b2119),
    red = flat(0x7a2a22)
  const plan = eight(out)
  each(w, plan, 0, ({ wide }, k) => {
    const h = wide / 2
    w.quad(amber(k), [-h, y0 + 0.06, 0], [h, y0 + 0.06, 0], [h, y1, 0], [-h, y1, 0])
    const r = wide / (2 * Math.round(wide / 0.21))
    for (let j = 0; j * r * 0.92 < y1 - y0 - 0.06 - r; j++)
      for (let x = -h + (j % 2 ? 0 : r); x <= h + 0.001; x += 2 * r) {
        const line = arc(x, y0 + 0.06 + j * r * 0.92, 0.001, r, 0, Math.PI, 14).filter(
          (p) => Math.abs(p[0]) <= h + 1e-4,
        )
        if (line.length > 1) cord(w, gold, line, 0.0035, 4)
      }
    // Small blocks under the band, as over the door.
    const n = Math.round(wide / 0.062)
    w.quad(ink, [-h, y0, -out], [h, y0, -out], [h, y0, 0.01], [-h, y0, 0.01])
    w.box(ink, -h, h, y0, y0 + 0.06, -0.03, 0.008)
    for (let i = 0; i < n; i++) {
      const x = -h + (wide * (i + 0.5)) / n
      w.box(red, x - 0.02, x + 0.02, y0 + 0.004, y0 + 0.056, 0.008, 0.034)
    }
    w.box(ink, -h, h, y1 - 0.02, y1, -0.03, 0.014)
    // A cove in dark red folds up to the ceiling.
    const m = Math.round(wide / 0.05)
    for (let i = 0; i < m; i++) {
      const [a, b, c] = [i, i + 0.5, i + 1].map((t) => -h + (wide * t) / m)
      const [p, q] = [heights.soffit, 0.12]
      w.quad(red, [a, y1, 0], [b, y1, -0.02], [b, p, q], [a, p, q + 0.02])
      w.quad(red, [b, y1, -0.02], [c, y1, 0], [c, p, q + 0.02], [b, p, q])
    }
  })
  // The name runs round three sides of the front and of the back.
  const sides = facets(plan)
  for (const front of [0, 4]) {
    const three = [(front + 7) % 8, front, (front + 1) % 8].map((i) => sides[i])
    const long = 3.1
    const word = setLine("L'ILLUSTRATION", -long / 2, long / 2, 0, 0.36, { s: 0.044, t: 0.026 }, 0.32)
    for (const form of word) {
      const xs = form[0].map((p) => p[0])
      const x = (Math.min(...xs) + Math.max(...xs)) / 2
      const k = x < -three[1].wide / 2 ? 0 : x > three[1].wide / 2 ? 2 : 1
      const start = k === 1 ? 0 : (k - 1) * (three[1].wide / 2 + three[k].wide / 2)
      const f = three[k]
      w.at(f.x, y0 + 0.25, f.z, f.turn, () =>
        letters(w, ink, [form.map((c) => c.map(([a, b]) => [a - start, b] as const))], 0.006),
      )
    }
  }
  return w.done('illustration band')
}
// The one line on the glass above the door that its print shows whole enough to read.
export function motto() {
  const w = new Painted()
  const ink = flat(0x4b4030),
    h = 0.046
  // The four pieces as they lie on the print, 630 of its pixels to the metre.
  letters(w, ink, romanLine('UNIVERSELLEMENT', -0.222, 0, 0.47, h), 0)
  letters(w, ink, romanLine('L', 0.055, 0, 0.024, h), 0)
  letters(w, ink, [poly([0.073, h], [0.08, h], [0.076, 0.032])], 0)
  letters(w, ink, romanLine('ILLUSTRATION', 0.2585, 0, 0.343, h), 0)
  return w.done('illustration motto')
}

// Ceiling of panes in a red grid, square posts at the corners with a lattice between, brass rails.
export function woodwork() {
  const w = new Painted()
  const red = flat(0x8b3027),
    wine = flat(0x6b2a2c),
    rust = flat(0x6b3226),
    blue = flat(0x8d9b9a),
    groove = flat(0x4c5858),
    grey = flat(0x6a6864),
    brass = flat(0xa8823c)
  const { x, z } = roof,
    y = heights.soffit
  for (const [a, b, long] of [
    [x, z, 0],
    [z, x, 1],
  ]) {
    const n = Math.round((2 * a) / 0.35)
    for (let i = 0; i <= n; i++) {
      const t = -a + (2 * a * i) / n
      const [p, q, r, s] = long ? [-b, b, t - 0.014, t + 0.014] : [t - 0.014, t + 0.014, -b, b]
      w.box(red, p, q, y - 0.03, y + 0.01, r, s)
    }
  }
  w.quad(
    grey,
    [-x, heights.top - 0.25, z],
    [x, heights.top - 0.25, z],
    [x, heights.top - 0.25, -z],
    [-x, heights.top - 0.25, -z],
  )
  const half = post.wide / 2,
    floor = platform.top
  const stand = (px: number, pz: number) => {
    w.box(blue, px - half, px + half, floor, y, pz - half, pz + half)
    for (let t = floor + 0.36; t < y - 0.1; t += 0.31)
      w.box(
        groove,
        px - half - 0.004,
        px + half + 0.004,
        t,
        t + 0.016,
        pz - half - 0.004,
        pz + half + 0.004,
      )
  }
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const [cx, cz] = [s * (x - half), t * (z - half)]
      stand(cx, cz)
      // The roll that closes the corner between two sides of the frieze.
      const [ex, ez] = [s * (x + 0.012), t * (z + 0.012)]
      w.box(rust, ex - 0.03, ex + 0.03, y, heights.top - 0.03, ez - 0.03, ez + 0.03)
      stand(cx - s * post.apart, cz)
      stand(cx, cz - t * post.apart)
      const gap = post.apart - post.wide
      for (const [mx, mz, turn] of [
        [cx - (s * post.apart) / 2, cz, 0],
        [cx, cz - (t * post.apart) / 2, 90],
      ])
        w.at(mx, 0, mz, turn, () => {
          const [y0, y1] = [floor + 0.55, y - 0.05]
          for (let i = 0; i <= 4; i++)
            w.box(
              wine,
              -gap / 2 + (gap * i) / 4 - 0.011,
              -gap / 2 + (gap * i) / 4 + 0.011,
              y0,
              y1,
              -0.014,
              0.014,
            )
          const rows = Math.round((y1 - y0) / 0.128)
          for (let j = 0; j <= rows; j++) {
            const h = y0 + ((y1 - y0) * j) / rows
            w.box(wine, -gap / 2, gap / 2, h - 0.011, h + 0.011, -0.01, 0.01)
          }
        })
    }
  // The rail before the glass, on the sides without a door.
  each(w, eight(0.03), 0, ({ wide }, i) => {
    if (i === 0 || i === 4 || i === 6) return
    const h = wide / 2 - 0.16
    cord(
      w,
      brass,
      [
        [-h, heights.sill + 0.62, 0],
        [h, heights.sill + 0.62, 0],
      ],
      0.016,
      10,
    )
  })
  // Frame of the window in the west.
  const line: [number, number][] = [
    [-body.x, -bay.half],
    [-body.x - bay.out, 0],
    [-body.x, bay.half],
  ]
  const dark = flat(0x3a3026)
  for (const f of facets(line).slice(0, 2))
    w.at(f.x, 0, f.z, f.turn, () => {
      const h = f.wide / 2
      for (const [a, b] of [
        [0.88, 0.95],
        [2.5, 2.57],
      ])
        w.box(dark, -h, h, a, b, -0.05, 0.03)
      for (const s of [-1, 1]) w.box(dark, s * h - 0.02, s * h + 0.02, 0.88, 2.57, -0.03, 0.03)
    })
  for (const [h, up] of [
    [0.88, 0],
    [2.57, 1],
  ]) {
    const [a, b, c] = line.map(([p, q]): Point => [p, h, q])
    if (up) w.tri(dark, a, b, c)
    else w.tri(dark, a, c, b)
  }
  return w.done('indoors illustration woodwork')
}
export function ceiling() {
  const w = new Painted()
  const { x, z } = roof
  w.quad(
    flat(0xaab6b6),
    [-x, heights.soffit, -z],
    [x, heights.soffit, -z],
    [x, heights.soffit, z],
    [-x, heights.soffit, z],
  )
  return w.done('glazed illustration ceiling')
}
// Eight-sided tub of planks in two woods.
export function tub() {
  const w = new Painted()
  const [a, b] = [flat(0x4a372a), flat(0x75634f)]
  const n = 16
  for (let i = 0; i < n; i++) {
    const at = (k: number, r: number, y: number): Point => {
      const t = (tau * k) / n
      return [r * Math.sin(t), y, r * Math.cos(t)]
    }
    w.quad(
      i % 4 < 2 ? a : b,
      at(i, 0.21, 0),
      at(i + 1, 0.21, 0),
      at(i + 1, 0.245, 0.36),
      at(i, 0.245, 0.36),
    )
    w.quad(a, at(i, 0.245, 0.36), at(i + 1, 0.245, 0.36), at(i + 1, 0.21, 0.36), at(i, 0.21, 0.36))
    w.quad(flat(0x33281d), at(i, 0.21, 0.33), at(i + 1, 0.21, 0.33), [0, 0.34, 0], [0, 0.34, 0])
  }
  return w.done('illustration tub')
}
