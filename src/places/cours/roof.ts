import type { Form, XYZ } from './form.ts'

// Low roofs in rolled zinc. The 1925 aerial photographs give their tone and
// slopes. The sheet width, the rolls and the box gutter are too small to see
// there and follow ordinary Paris practice of the time. The dark flashing at
// the edge is in A45678S.
export const zinc = 0x939ca0,
  flashing = 0x565e61
export type Deck = {
  half: number // from the ridge to the inside of the coping
  from: number
  to: number // the ridge runs along z, from > to
  y: number // surface of the gutter
  pitch?: number
  // Half width of an opening at a given z, and the z where its outline turns.
  opening?: { at: (z: number) => number; turns: number[] }
}
const gutter = 0.2
export function zincDeck(f: Form, { half, from, to, y, pitch = 0.062, opening }: Deck) {
  const eave = half - gutter
  const height = (x: number) => y + 0.07 + (eave - x) * pitch
  const stops = [from, to, ...(opening?.turns ?? [])].sort((a, b) => b - a)
  const seams: number[] = [from]
  for (let i = 1; i < stops.length; i++) {
    const n = Math.max(1, Math.round((stops[i - 1] - stops[i]) / 0.64))
    for (let k = 1; k <= n; k++) seams.push(stops[i - 1] + ((stops[i] - stops[i - 1]) * k) / n)
  }
  const inner = (z: number) => opening?.at(z) ?? 0
  for (const s of [-1, 1]) {
    const at = (x: number, z: number, lift = 0): XYZ => [s * x, height(x) + lift, z]
    const sheet = (a: XYZ, b: XYZ, c: XYZ, d: XYZ) =>
      s > 0
        ? f.quad(a, b, c, d, [a[0], a[2], b[0], b[2], c[0], c[2], d[0], d[2]])
        : f.quad(d, c, b, a, [d[0], d[2], c[0], c[2], b[0], b[2], a[0], a[2]])
    for (let i = 1; i < seams.length; i++) {
      const [z0, z1] = [seams[i - 1], seams[i]]
      const [a, b] = [inner(z0 - 1e-4), inner(z1 + 1e-4)]
      const long = eave - Math.min(a, b)
      // Sheets are two metres long. Each laps the next with a small drip.
      const laps = Math.max(1, Math.round(long / 2)),
        shift = laps > 1 && i % 2 ? 0.12 : -0.12
      for (let k = 0; k < laps; k++) {
        const t = (j: number) => (j === 0 ? 0 : j === laps ? 1 : (j + shift) / laps)
        const x = (from: number, q: number) => from + (eave - from) * t(q)
        f.use('zinc', zinc, f.vary(0.11))
        const step = 0.012 * (laps - 1 - k)
        // Sheets belly slightly between the rolls.
        const m = (z0 + z1) / 2,
          c = (a + b) / 2,
          belly = 0.004 + 0.011 * f.random()
        const [p, q, r, u] = [
          at(x(a, k), z0, step),
          at(x(a, k + 1), z0, step),
          at(x(b, k + 1), z1, step),
          at(x(b, k), z1, step),
        ]
        const [g, h] = [at(x(c, k), m, step - belly), at(x(c, k + 1), m, step - belly)]
        sheet(p, q, h, g)
        sheet(g, h, r, u)
        if (k < laps - 1) {
          f.use('zinc', 0x4f5659)
          const drop = 0.02
          sheet(q, [q[0], q[1] - drop, q[2]], [r[0], r[1] - drop, r[2]], r)
        }
      }
      // A capped roll over each joint, with a blunt stop at the gutter.
      if (i === seams.length - 1) continue
      const l = inner(z1)
      if (eave - l < 0.05) continue
      f.use('zinc', zinc, f.vary(0.07))
      roll(f, at(l, z1, 0.004), at(eave + 0.02, z1, 0.004))
    }
    // Box gutter behind the coping, fouled along its floor.
    f.use('zinc', 0x4a5052)
    const w = (from - to) / 2,
      z = (from + to) / 2
    f.quad(
      ...ordered(
        s,
        [s * eave, y, z + w],
        [s * half, y, z + w],
        [s * half, y, z - w],
        [s * eave, y, z - w],
      ),
    )
    f.use('zinc', 0x767e81)
    f.box(s * eave, y, z, 0.012, 0.075, 2 * w)
    f.box(s * (half - 0.006), y, z, 0.012, 0.16, 2 * w)
    for (let q = to + 2.4; q < from; q += 6.2) {
      f.use('metal', 0x15191a)
      f.lathe(
        s * (half - gutter / 2),
        q,
        [
          [y + 0.004, 0.055],
          [y + 0.006, 0],
        ],
        12,
      )
      f.use('zinc', flashing)
      f.box(s * (half - gutter / 2), y + 0.03, q, 0.13, 0.008, 0.13)
    }
  }
  // The ridge breaks around the opening.
  f.use('zinc', zinc, 1.03)
  let start = from
  const gaps = opening ? [Math.max(...opening.turns), Math.min(...opening.turns)] : []
  for (const end of [...gaps.slice(0, 1), to]) {
    roll(f, [0, height(0) + 0.012, start], [0, height(0) + 0.012, end], 0.052)
    start = gaps[1] ?? to
  }
}
const ordered = (s: number, a: XYZ, b: XYZ, c: XYZ, d: XYZ): [XYZ, XYZ, XYZ, XYZ] =>
  s > 0 ? [a, b, c, d] : [d, c, b, a]
// Half round of zinc over a wooden batten.
function roll(f: Form, a: XYZ, b: XYZ, r = 0.034) {
  const d = [b[0] - a[0], b[2] - a[2]],
    l = Math.hypot(d[0], d[1]),
    n = [-d[1] / l, d[0] / l]
  const ring = (p: XYZ): XYZ[] =>
    [
      [-1.15, 0],
      [-0.82, 0.75],
      [0, 1.2],
      [0.82, 0.75],
      [1.15, 0],
    ].map(([u, v]) => [p[0] + n[0] * u * r, p[1] + v * r, p[2] + n[1] * u * r])
  const [p, q] = [ring(a), ring(b)]
  for (let i = 1; i < p.length; i++) f.quad(p[i - 1], p[i], q[i], q[i - 1])
  for (const [e, flip] of [
    [p, false],
    [q, true],
  ] as const)
    for (let i = 2; i < e.length; i++) flip ? f.tri(e[0], e[i - 1], e[i]) : f.tri(e[0], e[i], e[i - 1])
}
// Dressed zinc over a coping or wall head, turned down in a drip on both sides.
export function capping(f: Form, x: number, y: number, z: number, w: number, d: number, sheet = 1.9) {
  const along = w > d,
    long = Math.max(w, d),
    n = Math.max(1, Math.round(long / sheet))
  for (let i = 0; i < n; i++) {
    const c = ((i + 0.5) / n - 0.5) * long
    f.use('zinc', flashing, f.vary(0.08))
    f.box(
      along ? x + c : x,
      y - 0.022,
      along ? z : z + c,
      along ? long / n - 0.004 : w + 0.05,
      0.036,
      along ? d + 0.05 : long / n - 0.004,
      0.006,
    )
    if (!i) continue
    const e = c - long / n / 2
    f.box(
      along ? x + e : x,
      y + 0.01,
      along ? z : z + e,
      along ? 0.04 : w + 0.052,
      0.011,
      along ? d + 0.052 : 0.04,
    )
  }
}

export type Ribbed = {
  from: number
  to: number // along the ridge, from > to
  y: number // underside at the eaves
  rise: number
  hip: number // length of the sloping ends
  edge: (side: number, z: number) => number // eave on either side of the ridge
  turns: number[] // z where the outline bends or steps
}
// Dark sheets with a rib at every joint, thin at the eaves.
export function ribbedRoof(f: Form, { from, to, y, rise, hip, edge, turns }: Ribbed) {
  const dark = 0x7a7973,
    thick = 0.06
  const stops = [from, from - hip, to + hip, to, ...turns].sort((a, b) => b - a)
  const seams: number[] = [from]
  for (let i = 1; i < stops.length; i++) {
    const n = Math.max(1, Math.round((stops[i - 1] - stops[i]) / 0.62))
    for (let k = 1; k <= n; k++) seams.push(stops[i - 1] + ((stops[i] - stops[i - 1]) * k) / n)
  }
  const cut = (from + to) / 2
  const wide = (s: number, z: number) => (z > cut ? edge(s, from - 1e-3) : edge(s, to + 1e-3))
  for (const s of [-1, 1]) {
    // Slopes ignore the recesses, so the sheets stay flat beside them.
    const full = Math.max(edge(s, from - 1e-3), edge(s, to + 1e-3))
    const top = (x: number, z: number) => {
      const end = Math.min(from - z, z - to) / hip
      return y + thick + rise * Math.max(0, Math.min(1, end, (full - x) / full))
    }
    const flip = (a: XYZ, b: XYZ, c: XYZ, d: XYZ) => (s > 0 ? f.quad(a, b, c, d) : f.quad(b, a, d, c))
    for (let i = 1; i < seams.length; i++) {
      const [z0, z1] = [seams[i - 1], seams[i]]
      if (z0 - z1 < 1e-3) continue
      const [a, b] = [edge(s, z0 - 1e-3), edge(s, z1 + 1e-3)]
      const ridge = (z: number) => full * (1 - Math.min(1, (from - z) / hip, (z - to) / hip))
      const [p, q] = [Math.min(a, ridge(z0)), Math.min(b, ridge(z1))]
      f.use('zinc', dark, f.vary(0.09))
      const v = (x: number, z: number): XYZ => [s * x, top(x, z), z]
      if (p > 0.01 || q > 0.01) flip(v(0, z0), v(p, z0), v(q, z1), v(0, z1))
      flip(v(p, z0), v(a, z0), v(b, z1), v(q, z1))
      // Ribs stop at the hips. The ends carry their own, running the other way.
      f.use('zinc', dark, 1.25 * f.vary(0.06))
      if (i < seams.length - 1 && b - q > 0.1 && Math.abs(edge(s, z1 - 1e-3) - b) < 0.2)
        roll(f, v(q, z1), v(b, z1), 0.03)
      if (b > full - 2 || a > full - 2) {
        // Thin edge and its underside.
        f.use('metal', 0x1c1b1a)
        flip([s * a, y, z0], [s * b, y, z1], v(b, z1), v(a, z0))
        const wall = Math.min(a, b) - 0.9
        flip([s * wall, y, z0], [s * wall, y, z1], [s * b, y, z1], [s * a, y, z0])
      }
    }
    for (const [z, d] of [
      [from, -1],
      [to, 1],
    ]) {
      const w = wide(s, z)
      f.use('zinc', dark, 1.25)
      for (let x = 0.31; x < w - 0.1; x += 0.62)
        roll(
          f,
          // Not to the very edge, which A45691 shows as one thin dark line.
          [s * x, top(x, z + d * 0.12), z + d * 0.12],
          [s * x, y + thick + (rise * (full - x)) / full, z + d * hip * (1 - x / full)],
          0.03,
        )
      f.use('metal', 0x1c1b1a)
      f.box((s * w) / 2, y, z + d * 0.02, w, thick, 0.04)
      f.box((s * w) / 2, y - 0.01, z + d * 0.5, w, 0.02, 1)
    }
  }
}
