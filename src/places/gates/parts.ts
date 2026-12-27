import type { Form } from '../cours/form.ts'
export const both = [-1, 1] as const

// White iron gate after A47114: square posts, thin rods in four storeys and a
// strip of close mesh up the middle that rises above the top rail.
export function grille(f: Form, l: number, r: number, h: number, strip: number, paint = 0xd8d6cd) {
  const w = r - l,
    m = (l + r) / 2,
    rail = h - 0.47
  f.use('metal', paint)
  for (const x of [l, r]) f.box(x, 0, 0, 0.06, rail + 0.02, 0.06, 0.008)
  const n = Math.max(3, Math.round(w / 0.14))
  for (let i = 1; i < n; i++) {
    const x = l + (w * i) / n
    if (strip && Math.abs(x - m) < 0.16) continue
    f.box(x, 0.06, 0, 0.018, rail - 0.06, 0.018)
  }
  for (const y of [0.06, 0.86, 1.58, rail]) f.box(m, y, 0, w, 0.03, 0.03)
  // Rods passed over the top rail, joined by a high bar.
  const a = strip ? 0.24 : 0.3 * w
  for (const s of both) f.box(m + s * a, 0.06, 0, 0.026, h - 0.06, 0.026)
  f.box(m, h - 0.03, 0, 2 * a, 0.03, 0.026)
  if (!strip) return
  for (const s of both) f.box(m + s * 0.125, 0.06, 0, 0.026, rail - 0.12, 0.026)
  for (let i = 0; i <= 9; i++) f.box(m, 0.08 + (i * (rail - 0.2)) / 9, 0, 0.25, 0.022, 0.024)
  for (let i = 1; i < 6; i++) f.box(m - 0.125 + (i * 0.25) / 6, 0.08, 0, 0.007, rail - 0.2, 0.007)
  for (let y = 0.12; y < rail - 0.12; y += 0.042) f.box(m, y, 0, 0.25, 0.007, 0.007)
}

// Dark iron turnstile. Four posts under a flat case, three tubular arms.
export function turnstile(f: Form, x: number, y: number, z: number, turn: number) {
  f.at(x, y, z, turn, () => {
    f.use('metal', 0x2a2826)
    for (const i of both) for (const j of both) f.box(i * 0.17, 0, j * 0.17, 0.045, 1.02, 0.045)
    f.box(0, 0.99, 0, 0.52, 0.11, 0.46, 0.015)
    f.box(0, 0.12, 0, 0.36, 0.04, 0.36)
    f.lathe(
      0,
      0,
      [
        [0.1, 0.05],
        [1, 0.05],
      ],
      10,
    )
    f.use('metal', 0x6f6a60)
    for (let i = 0; i < 3; i++) {
      const a = 0.4 + (i * 2 * Math.PI) / 3
      const p = (r: number, h: number) => [r * Math.cos(a), h, r * Math.sin(a)] as const
      f.tube(
        [p(0.05, 0.84), p(0.58, 0.84), p(0.62, 0.8), p(0.62, 0.56), p(0.58, 0.52), p(0.05, 0.52)],
        0.016,
        6,
      )
    }
  })
}

// A side hall of the esplanade: roughcast walls, a string course below the
// parapet and a low hipped roof with two clerestory steps. The street end and
// the roof are seen in A47114, the long walls are inferred.
export type Hall = {
  left: number
  right: number
  front: number
  back: number
  wing: number
  door: [number, number, number]
}
export function hall(f: Form, { left, right, front, back, wing, door }: Hall) {
  const wall = 0xe4ddd0,
    top = 8.1,
    line = 7.05,
    t = 0.3
  const w = right - left,
    d = front - back,
    x = (left + right) / 2,
    z = (front + back) / 2
  const [dl, dr, dh] = door
  f.use('plaster', wall)
  for (const s of [0, 180])
    f.at(x, 0, z, s, () => {
      const k = s ? -1 : 1
      const a = k > 0 ? dl - x : x - dr,
        b = k > 0 ? dr - x : x - dl
      f.slab(
        [
          [-w / 2, 0],
          [a, 0],
          [a, dh],
          [b, dh],
          [b, 0],
          [w / 2, 0],
          [w / 2, top],
          [-w / 2, top],
        ],
        d / 2 - t,
        t,
        [],
        true,
      )
    })
  if (wing > right) f.box((wing + right) / 2, 0, front - t / 2, wing - right, top, t)
  // Long walls in seven bays with raised panels.
  for (const s of both) {
    const X = s > 0 ? right : left
    f.use('plaster', wall)
    f.box(X - (s * t) / 2, 0, z, t, top, d - 0.02)
    for (let i = 0; i <= 7; i++)
      f.box(X + s * 0.06, 0, back + 0.35 + (i * (d - 0.7)) / 7, 0.14, top - 0.3, 0.5, 0.015)
    f.use('stone', 0xaaa396)
    f.box(X + s * 0.07, 0, z, 0.18, 0.5, d)
  }
  f.use('plaster', 0xefe9de)
  const course = (y: number, h: number, o: number) => {
    f.box(x, y, front + o / 2 - 0.1, w + 2 * o, h, o + 0.2)
    f.box(x, y, back - o / 2 + 0.1, w + 2 * o, h, o + 0.2)
    for (const s of both) f.box((s > 0 ? right : left) + (s * o) / 2 - s * 0.1, y, z, o + 0.2, h, d)
  }
  course(line, 0.09, 0.07)
  course(top, 0.08, 0.05)
  // Inside: a boarded floor, a flat ceiling and the stalls of the plan, five a
  // side, with a low island down the middle.
  f.use('wood', 0x8b7760)
  f.box(x, 0, z, w - 0.6, 0.1, d - 0.6)
  f.use('plaster', 0xd9d0c0)
  f.box(x, 5.4, z, w - 0.6, 0.2, d - 0.6)
  for (const s of both)
    for (let i = 1; i < 6; i++)
      f.box((s > 0 ? right : left) - s * 2.35, 0.1, back + (i * d) / 6, 4.1, 5.3, 0.16)
  f.use('wood', 0x6f5a44)
  f.box((dl + dr) / 2, 0.1, z, 3.2, 0.85, d * 0.62, 0.05)
  f.use('plaster', 0xcfc3ac)
  f.box((dl + dr) / 2, 0.95, z, 2.7, 1.3, d * 0.55, 0.03)
  roof(f, left, right, front, back, top)
}

// Three low hipped stages with a shadow gap between them.
export function roof(f: Form, left: number, right: number, front: number, back: number, top: number) {
  const w = right - left,
    d = front - back,
    x = (left + right) / 2,
    z = (front + back) / 2
  const stage = (inset: number, y0: number, rise: number, run: number) => {
    const X = w / 2 - inset,
      Z = d / 2 - inset
    const c = (e: number, y: number) =>
      [
        [x - X + e, y, z + Z - e],
        [x + X - e, y, z + Z - e],
        [x + X - e, y, z - Z + e],
        [x - X + e, y, z - Z + e],
      ] as [number, number, number][]
    const a = c(0, y0),
      b = c(run, y0 + rise),
      g = c(0, y0 - 0.12)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      f.quad(a[i], a[j], b[j], b[i])
      f.quad(g[i], g[j], a[j], a[i])
    }
    return b
  }
  f.use('zinc', 0xa79f92)
  stage(0.3, top - 0.15, 0.75, 2.6)
  f.use('plaster', 0x5e574d)
  f.box(x, top + 0.3, z, w - 5.6, 0.55, d - 5.6)
  f.use('zinc', 0xa79f92)
  stage(2.7, top + 0.9, 0.5, 2.2)
  f.use('plaster', 0x5e574d)
  f.box(x, top + 1.2, z, w - 9.9, 0.4, d - 9.9)
  f.use('zinc', 0xa79f92)
  stage(4.8, top + 1.62, 0.75, 3.35)
}

// A curled plume of beaten metal: two leaves about a rib, scalloped at the
// edges, rising from its foot and rolling outwards at the tip.
export function plume(
  f: Form,
  x: number,
  y: number,
  z: number,
  bearing: number,
  height: number,
  width: number,
  lean: number,
  steps = 14,
) {
  const roll = 0.095 * height,
    stem = height - roll
  const path = (t: number): [number, number] => {
    if (t < 0.66) {
      const s = t / 0.66
      return [lean * s ** 2.6, stem * s]
    }
    const a = ((t - 0.66) / 0.34) * 4.3,
      r = roll * (1 - 0.13 * a)
    return [lean + roll - r * Math.cos(a), stem + r * Math.sin(a)]
  }
  f.at(x, y, z, bearing, () => {
    let last: (readonly [number, number, number])[] | undefined
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        [o, h] = path(t),
        [o1, h1] = path(Math.min(1, t + 0.01)),
        [o0, h0] = path(Math.max(0, t - 0.01))
      const l = Math.hypot(o1 - o0, h1 - h0) || 1,
        nx = -(h1 - h0) / l,
        ny = (o1 - o0) / l
      const full = Math.min(1, 0.62 + 1.1 * t) * (t > 0.84 ? 1 - 2.6 * (t - 0.84) : 1)
      const w = (width / 2) * full * (i % 2 ? 1.04 : 0.95),
        cup = 0.24 * w
      const ring = [
        [-w, h + ny * cup, o + nx * cup],
        [0, h, o],
        [w, h + ny * cup, o + nx * cup],
      ] as const
      if (last)
        for (let k = 0; k < 2; k++) {
          f.use('plaster', 0xb7b4a7, f.vary(0.1) * (t > 0.6 ? 0.72 : 1))
          f.quad(last[k], last[k + 1], ring[k + 1], ring[k])
          f.use('plaster', 0x99958a, f.vary(0.12) * (t > 0.6 ? 0.7 : 1))
          f.quad(last[k + 1], last[k], ring[k], ring[k + 1])
        }
      last = [...ring]
    }
  })
}
