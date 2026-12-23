import type { Form, XYZ } from '../cours/form.ts'

// Pierced plaster of the amusement park. Places are pixels of six bays of A48036S and A48037S laid
// over each other, 250 to the metre, from the middle of the panel. What they leave unsharp at the
// right edge repeats the left.
export const ivory = 0xf3eee2
export const shade = 0xe4dccb
export const dark = 0x2b2723
const half = Math.PI / 2
type Spot = readonly [x: number, y: number]
const at = ([x, y]: Spot): [number, number] => [(x - 383) / 250, (540 - y) / 250]

export function strokes(f: Form, points: readonly (readonly [number, number])[], z: number, w: number, d = 0.05) {
  for (let i = 1; i < points.length; i++) f.bar([points[i - 1][0], points[i - 1][1], z], [points[i][0], points[i][1], z], w, d)
}
export const curl = (x: number, y: number, r: number, from: number, turns: number, n = 14, tail = 0.25) =>
  Array.from({ length: n + 1 }, (_, i): [number, number] => {
    const t = i / n
    const a = from + turns * 2 * Math.PI * t
    const s = r * (1 - (1 - tail) * t)
    return [x + s * Math.cos(a), y + s * Math.sin(a)]
  })
// A rose: a shallow dish with one long petal wound round its bud.
export function rose(f: Form, x: number, y: number, r: number, z: number, fine: boolean) {
  f.at(x, y, z, 0, () => f.lathe(0, 0, [[0, r], [0.035, r], [0.05, r * 0.94], [0.03, r * 0.86], [0.045, 0]], fine ? 18 : 8), half)
  const n = fine ? 34 : 9
  const turns = fine ? 2.6 : 1.2
  const line = Array.from({ length: n + 1 }, (_, i): [number, number] => {
    const t = i / n
    // Five petals to a turn make its edge wave.
    const a = t * turns * 2 * Math.PI
    const s = r * (0.8 - 0.68 * t) * (1 + 0.07 * Math.cos(5 * a))
    return [x + s * Math.cos(a + x * 9), y + s * Math.sin(a + x * 9)]
  })
  strokes(f, line, z + 0.05, r * 0.15, 0.045)
}
// A flower of open rings.
export function rings(f: Form, x: number, y: number, r: number, z: number, fine: boolean, petals = 6) {
  const sides = fine ? 12 : 5
  const loop = (cx: number, cy: number, s: number) => {
    const line = (q: number) => Array.from({ length: sides }, (_, i) => [cx + s * q * Math.cos((i / sides) * 2 * Math.PI), cy + s * q * Math.sin((i / sides) * 2 * Math.PI)])
    f.slab(line(1), z, 0.05, [line(0.5)])
  }
  loop(x, y, r * 0.34)
  for (let i = 0; i < petals; i++) {
    const a = ((i + 0.5) / petals) * 2 * Math.PI
    loop(x + r * 0.66 * Math.cos(a), y + r * 0.66 * Math.sin(a), r * 0.36)
  }
}

// A folded leaf, with its point `long` away from its stalk.
function leaf(f: Form, x: number, y: number, turn: number, long: number, z: number) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const p = (u: number, v: number, w: number): XYZ => [x + long * (u * c - v * s), y + long * (u * s + v * c), z + w]
  f.quad(p(-0.5, 0, 0.03), p(0, -0.27, 0.02), p(0.5, 0, 0.03), p(0, 0, 0.065))
  f.quad(p(-0.5, 0, 0.03), p(0, 0, 0.065), p(0.5, 0, 0.03), p(0, 0.27, 0.02))
}

// The panel under a crown: a fan of stems and scales, with roses and open flowers over it.
// Its foot is at y 0 and it is 2.66 m wide and 1.6 m high.
const roses: readonly (readonly [number, number, number])[] = [[303, 203, 0.215], [550, 205, 0.215], [200, 370, 0.18], [412, 310, 0.205], [522, 310, 0.195], [655, 372, 0.17]]
const open: readonly (readonly [number, number, number])[] = [[125, 195, 0.2], [437, 182, 0.24], [686, 195, 0.18], [107, 418, 0.18], [300, 336, 0.19], [606, 338, 0.18]]
export function basket(f: Form, fine: boolean) {
  f.use('plaster', ivory)
  const z = -0.08
  for (const [x, y, r] of roses) rose(f, ...at([x, y]), r * 1.12, z + 0.01, fine)
  for (const [x, y, r] of open) rings(f, ...at([x, y]), r * 1.12, z, fine)
  tangle(f, fine, z)
  // Short petals of the fan, side by side, with a dark slit between each two.
  for (let i = 0; i < 17; i++) {
    const a = Math.PI * (0.1 + (i / 16) * 0.8)
    const p = (r: number): [number, number] => [1.42 * r * Math.cos(a), -0.1 + 0.98 * r * Math.sin(a)]
    if (Math.abs(p(0.95)[0]) < 1.32) strokes(f, [p(0.74), p(0.97)], z + 0.03, 0.1, 0.08)
  }
  // Below them bands of small open daisies, close together.
  for (const [r, n, s] of [[0.62, 15, 0.12], [0.43, 13, 0.11], [0.24, 9, 0.1]] as const) {
    const arc = Array.from({ length: 13 }, (_, i): [number, number] => {
      const a = Math.PI * (0.03 + (i / 12) * 0.94)
      return [Math.max(-1.32, Math.min(1.32, 1.5 * (r + 0.07) * Math.cos(a) * 1.35)), Math.max(0.02, -0.1 + 0.98 * (r + 0.07) * Math.sin(a))]
    })
    strokes(f, arc, z + 0.015, 0.05, 0.05)
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (0.1 + (i / (n - 1)) * 0.8)
      const [x, y] = [1.5 * r * Math.cos(a) * 1.3, -0.08 + 0.98 * (r - 0.03) * Math.sin(a)]
      if (y > 0.04 && Math.abs(x) < 1.24) rings(f, x, y, s, z, fine, 5)
    }
  }
  // Scrolls and leaves that fill the corners.
  const sway = fine ? 14 : 6
  for (const s of [-1, 1]) {
    const line = (p: readonly (readonly [number, number])[], w: number) => strokes(f, p.map(([x, y]) => [s * x, y] as const), z + 0.015, w * 1.35)
    line(curl(1.1, 0.83, 0.13, 0.4, 1.1, sway), 0.055)
    line([[1.31, 1.12], [1.22, 1.06], [1.05, 1.03], [0.92, 0.95]], 0.075)
    line([[0.78, 0.92], [0.76, 1.08], [0.68, 1.2]], 0.06)
    line(curl(0.64, 1.18, 0.09, 2.6, -0.9, sway), 0.05)
    line(curl(0.67, 1.55, 0.09, 1.2, 1, sway), 0.05)
    line([[0.72, 1.45], [0.76, 1.3], [0.84, 1.22]], 0.055)
    line([[1.32, 0.68], [1.18, 0.65], [1.0, 0.72]], 0.06)
    line([[1.3, 0.3], [1.12, 0.36], [0.98, 0.5]], 0.06)
    line([[0.1, 1.24], [0.16, 1.1], [0.32, 1.06]], 0.06)
    line([[1.32, 0.12], [1.05, 0.2], [0.86, 0.1]], 0.055)
    // Leaves between the flowers.
    leaf(f, s * 0.93, 1.16, s * 0.9 + 1.57, 0.26, z)
    leaf(f, s * 0.42, 1.18, s * 0.5 + 1.57, 0.24, z)
    leaf(f, s * 1.12, 1.0, 1.57 - s * 1.2, 0.24, z)
    leaf(f, s * 0.86, 0.72, 1.57 - s * 0.9, 0.25, z)
    leaf(f, s * 0.28, 1.5, 1.57 + s * 0.8, 0.2, z)
    leaf(f, s * 1.18, 0.52, 1.57 - s * 1.35, 0.24, z)
    leaf(f, s * 0.5, 0.72, 1.57 - s * 0.4, 0.22, z)
  }
}
// Small leaves between the flowers above the fan. The plates show them only as a dense tangle with
// small dark gaps, so each one is inferred.
function tangle(f: Form, fine: boolean, z: number) {
  const flowers = [...roses, ...open].map(([x, y, r]) => [...at([x, y]), r * 1.12] as const)
  const step = fine ? 0.125 : 0.21
  for (let j = 0; j * step < 1.6; j++)
    for (let i = 0; i * step < 2.6; i++) {
      const wander = (k: number) => Math.abs(Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453) % 1
      const [x, y] = [-1.28 + (i + (j % 2) / 2) * step + (wander(0) - 0.5) * 0.07, 0.04 + j * step + (wander(1) - 0.5) * 0.07]
      const fan = Math.hypot(x / 1.42, (y + 0.1) / 0.98)
      if (Math.abs(x) > 1.29 || y > 1.56 || fan < 0.93 || wander(2) < 0.14) continue
      const [cx, cy, r] = flowers.reduce((p, q) => (Math.hypot(x - q[0], y - q[1]) - q[2] < Math.hypot(x - p[0], y - p[1]) - p[2] ? q : p))
      if (Math.hypot(x - cx, y - cy) < r * 0.92) continue
      leaf(f, x, y, Math.atan2(y - cy, x - cx) + (wander(3) - 0.5) * 1.9, step * (1.25 + 0.5 * wander(4)), z - 0.02)
    }
}
// The ledge under the panel, and the pierced point that hangs from it with a prow in the middle.
export function drop(f: Form, fine: boolean) {
  const [l, r, prow]: XYZ[] = [[-1.4, 0, 0.05], [1.4, 0, 0.05], [-0.02, 0, 0.32]]
  f.use('plaster', ivory)
  for (const [a, b] of [[l, prow], [prow, r]] as const) {
    f.bar([a[0], 0, a[2]], [b[0], 0, b[2]], 0.1, 0.07)
    f.bar([a[0], -0.13, a[2] - 0.04], [b[0], -0.13, b[2] - 0.04], 0.06, 0.05)
    f.quad([a[0], -0.13, a[2] - 0.05], [b[0], -0.13, b[2] - 0.05], [b[0], 0, b[2] - 0.05], [a[0], 0, a[2] - 0.05])
    f.quad([a[0], 0.02, a[2]], [b[0], 0.02, b[2]], [b[0], 0.02, -0.1], [a[0], 0.02, -0.1])
  }
  f.use('plaster', dark)
  for (const s of [-1, 1])
    for (const t of [0.13, 0.42, 0.71]) {
      const p = (q: number, y: number): XYZ => [s * (0.05 + 1.35 * q), y, 0.32 - 0.05 + 0.012 - 0.27 * q]
      const [a, b] = s > 0 ? [t, t + 0.18] : [t + 0.18, t]
      f.quad(p(a, -0.095), p(b, -0.095), p(b, -0.055), p(a, -0.055))
    }
  const tip: XYZ = [0.02, -0.92, 0.05]
  const top: XYZ = [-0.02, -0.17, 0.27]
  for (const s of [-1, 1]) {
    const out: XYZ = [s * 1.24, -0.17, 0.03]
    const mix = (u: number, v: number, lift = 0): XYZ => [0, 1, 2].map((i) => top[i] + (out[i] - top[i]) * u + (tip[i] - top[i]) * v + (i === 2 ? lift : 0)) as unknown as XYZ
    f.use('plaster', dark)
    if (s > 0) f.tri(mix(0, 1, -0.05), mix(1, 0, -0.05), mix(0, 0, -0.05))
    else f.tri(mix(0, 1, -0.05), mix(0, 0, -0.05), mix(1, 0, -0.05))
    f.use('plaster', s < 0 ? shade : ivory)
    f.bar(mix(1, 0), mix(0, 1), 0.09, 0.06)
    f.bar(mix(0, 0.03), mix(1, 0.03), 0.08, 0.05)
    // A palm leaf on each side: ribs that spread from the lower edge, with little arches at their ends.
    const root = [0.36, 0.5] as const
    const ends = [[0.05, 0.42], [0.06, 0.24], [0.13, 0.12], [0.25, 0.09], [0.38, 0.08], [0.51, 0.08], [0.64, 0.09], [0.76, 0.12]] as const
    ends.forEach(([u, v], i) => {
      const bend = (t: number) => mix(root[0] + (u - root[0]) * t + 0.03 * Math.sin(Math.PI * t), root[1] + (v - root[1]) * t, 0.012)
      const n = fine ? 4 : 2
      for (let k = 0; k < n; k++) f.bar(bend((k + 0.35) / (n + 0.35)), bend((k + 1.35) / (n + 0.35)), 0.04 + 0.035 * ((k + 1) / n), 0.04)
      const next = ends[i + 1]
      if (next) f.bar(mix(u, v), mix(next[0], next[1]), 0.05, 0.035)
    })
    for (const [u, v, r] of [[0.08, 0.6, 0.045], [0.18, 0.66, 0.04], [0.07, 0.75, 0.035]] as const) {
      const line = curl(u, v, r, 1, 1.2, fine ? 10 : 5, 0.3)
      for (let i = 1; i < line.length; i++) f.bar(mix(line[i - 1][0], line[i - 1][1]), mix(line[i][0], line[i][1]), 0.04, 0.03)
    }
  }
  f.use('plaster', ivory)
  f.bar(top, tip, 0.1, 0.08)
}

// The hanging bunch under each blind niche: two leaves that curl up at their ends round a bud.
export function bunch(f: Form, fine: boolean) {
  f.use('plaster', ivory)
  const n = fine ? 10 : 5
  for (const s of [-1, 1]) {
    const line = (p: readonly (readonly [number, number])[], w: number, z: number) => strokes(f, p.map(([x, y]) => [s * x, y] as const), z, w, 0.06)
    line([[0, -0.52], [0.16, -0.42], [0.3, -0.27], [0.42, -0.12], [0.5, -0.02]], 0.1, 0.025)
    line(curl(0.5, 0.0, 0.085, -1.2, 0.95, n), 0.045, 0.03)
    line([[0.02, -0.4], [0.1, -0.22], [0.22, -0.08]], 0.075, 0.03)
    line([[0.1, -0.38], [0.24, -0.2], [0.34, -0.06]], 0.05, 0.035)
  }
  strokes(f, [[0, -0.5], [0, -0.04]], 0.035, 0.09, 0.06)
}

// One length of the pierced board that hangs from the edge of the deck, 3.43 by 1.08 m: crossed
// laths with a leaf in every other field, a flower wheel in the middle and leaves along the foot.
export function lace(f: Form, fine: boolean) {
  const [w, h] = [3.43, 1.08]
  const px = (x: number, y: number): [number, number] => [(x - 5) / 240, h - (y - 58) / 252]
  f.use('plaster', ivory)
  const z = 0
  f.box(w / 2 + 0.12, h - 0.095, z, w - 0.24, 0.095, 0.07)
  f.box(w / 2 + 0.12, 0, z, w - 0.24, 0.11, 0.07)
  f.box(0.12, 0, z, 0.25, h, 0.09)
  const wheel = px(432, 220)
  const clear = (p: [number, number]) => Math.hypot(p[0] - wheel[0], p[1] - wheel[1]) > 0.3
  const cross = (a: [number, number], b: [number, number]) => clear([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) && f.bar([...a, z], [...b, z], 0.062, 0.05)
  for (let i = 0; i < 6; i++) {
    const x = 115 + 130 * i
    // Down from the frame through one node to the next.
    for (const s of [-1, 1]) {
      const inside = x + s * 65 > 55 && x + s * 65 < 830
      if (inside) {
        cross(px(x, 110), px(x + s * 32, 73))
        cross(px(x, 110), px(x + s * 65, 185))
        cross(px(x + s * 65, 185), px(x + s * 18, 240))
      } else cross(px(x, 110), px(x + s * 52, 172))
    }
  }
  f.use('plaster', shade)
  const leaf = (x: number, a: number, b: number) => {
    const [p, q] = [px(x, a), px(x, b)]
    if (!clear([p[0], (p[1] + q[1]) / 2])) return
    f.quad([q[0], q[1], z + 0.012], [p[0] + 0.045, (p[1] * 2 + q[1]) / 3, z + 0.03], [p[0], p[1], z + 0.012], [p[0] - 0.045, (p[1] * 2 + q[1]) / 3, z + 0.03])
  }
  for (let i = 0; i < 6; i++) {
    leaf(115 + 130 * i, 112, 236)
    if (i < 5) leaf(180 + 130 * i, 82, 184)
  }
  f.use('plaster', ivory)
  const round = (r: number, a: number, b: number, t: number) => {
    const n = fine ? 22 : 10
    strokes(f, Array.from({ length: n + 1 }, (_, i): [number, number] => [wheel[0] + r * Math.cos(a + ((b - a) * i) / n), wheel[1] + r * Math.sin(a + ((b - a) * i) / n)]), z + 0.01, t, 0.05)
  }
  round(0.29, 0, 2 * Math.PI, 0.055)
  round(0.115, 0, 2 * Math.PI, 0.04)
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * 2 * Math.PI
    f.bar([wheel[0] + 0.12 * Math.cos(a), wheel[1] + 0.12 * Math.sin(a), z + 0.01], [wheel[0] + 0.27 * Math.cos(a), wheel[1] + 0.27 * Math.sin(a), z + 0.01], 0.05, 0.04)
  }
  const fringe: readonly (readonly [number, number, number])[] = [[97, 268, 0.12], [156, 272, 0.13], [214, 262, 0.12], [268, 262, 0.14], [325, 240, 0.13], [350, 285, 0.09], [505, 285, 0.1], [582, 252, 0.19], [650, 272, 0.12], [700, 255, 0.13], [752, 268, 0.12], [800, 275, 0.09]]
  fringe.forEach(([x, y, r], i) => {
    const [a, b] = px(x, y)
    if (i % 2) strokes(f, curl(a, b, r, i, i % 4 === 1 ? 1.1 : -1.1, fine ? 11 : 5), z + 0.005, 0.045)
    else rings(f, a, b, r, z - 0.02, fine, i === 7 ? 6 : 5)
  })
  const vine = Array.from({ length: 23 }, (_, i): [number, number] => px(62 + i * 34.6, 268 + 26 * Math.sin(i * 1.45)))
  strokes(f, vine.filter((p) => clear(p)), z, 0.04)
}
