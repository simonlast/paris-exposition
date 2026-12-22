import * as T from 'three'
import type { Form, XYZ } from './form.ts'

// The two reliefs over the court door of Poland, both read from A45678S at
// full size: the rippling crown on the coping and the eagle below it. Each is
// one modelled skin, not a stack of parts, so light runs over it unbroken.
const cream: XYZ = [0.87, 0.835, 0.75],
  gold: XYZ = [0.46, 0.335, 0.13],
  straw: XYZ = [0.72, 0.575, 0.3]
const ease = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// A skin over the unit square. `fine` names the cells that need splitting.
function skin(
  f: Form,
  [columns, rows]: [number, number],
  at: (u: number, v: number) => XYZ,
  tone: (u: number, v: number) => XYZ,
  fine: (u: number, v: number, du: number, dv: number) => boolean,
  depth = 3,
) {
  const e = 0.002
  const a = new T.Vector3(),
    b = new T.Vector3()
  const normal = (u: number, v: number) => {
    const [l, r, d, t] = [at(u - e, v), at(u + e, v), at(u, v - e), at(u, v + e)]
    a.set(r[0] - l[0], r[1] - l[1], r[2] - l[2])
    b.set(t[0] - d[0], t[1] - d[1], t[2] - d[2])
    return new T.Vector3().crossVectors(a, b).normalize()
  }
  const cell = (u: number, v: number, du: number, dv: number, level: number) => {
    if (level < depth && fine(u, v, du, dv)) {
      for (const i of [0, 1])
        for (const j of [0, 1]) cell(u + (i * du) / 2, v + (j * dv) / 2, du / 2, dv / 2, level + 1)
      return
    }
    const corners = [
      [u, v],
      [u + du, v],
      [u + du, v + dv],
      [u, v + dv],
    ]
    const c = tone(u + du / 2, v + dv / 2)
    const p = corners.map(([x, y]) => at(x, y)),
      n = corners.map(([x, y]) => normal(x, y))
    f.tri(p[0], p[1], p[2], [n[0], n[1], n[2]], undefined, [c, c, c])
    f.tri(p[0], p[2], p[3], [n[0], n[2], n[3]], undefined, [c, c, c])
  }
  for (let i = 0; i < columns; i++)
    for (let j = 0; j < rows; j++) cell(i / columns, j / rows, 1 / columns, 1 / rows, 0)
}

// Four tiers of five, four, three and one scale. Only the outer ends curl
// forward into free lips. Between them the surface runs on into the next tier,
// with a small gilt hollow wherever two scales part.
export function crown(f: Form, base: number, front: number) {
  const pitch = 0.655,
    counts = [5, 4, 3, 1],
    tall = [0.475, 0.475, 0.475, 0.6],
    back = 0.17
  let y0 = base
  counts.forEach((n, t) => {
    const h = tall[t],
      z0 = front - back * t
    const half = (s: number) => ((n - 1) * pitch) / 2 + (pitch / 2) * (0.8 + 0.36 * s ** 2.4)
    const next = counts[t + 1]
    const inner = next ? ((next - 1) * pitch) / 2 + (pitch / 2) * 0.8 : 0
    const hollows = next ? Array.from({ length: n - 1 }, (_, i) => (i - (n - 2) / 2) * pitch) : []
    const low = 0.6,
      high = 0.95,
      wide = 0.235 * pitch
    // How far inside a hollow, from 0 at its rim, or a negative number outside.
    const sunk = (x: number, s: number) => {
      const r = (s - low) / (high - low)
      if (r > 1) return (1 - r) * wide
      let best = -9
      for (const q of hollows) best = Math.max(best, r * wide - Math.abs(x - q))
      return best
    }
    const place = (u: number, share: number) => {
      const s = Math.max(0, share)
      const x = (u - 0.5) * 2 * half(s)
      const free = next ? ease(inner - 0.1, inner + 0.1, Math.abs(x)) : 1
      const lip = 0.2 * (0.2 * s + 0.8 * s ** 2.6)
      // Low ribs under each scale, which pass into those of the next tier.
      const rib = (even: boolean) => Math.cos((2 * Math.PI * x) / pitch + (even ? Math.PI : 0))
      const swell = 0.024 * (rib(n % 2 === 0) * (1 - s) + (next ? rib(next % 2 === 0) : 0) * s)
      const k = sunk(x, s)
      const dip = k > 0 ? 0.9 * k : 0
      // The top edge sags a little across every free scale.
      const sag = free * 0.03 * s ** 6 * Math.cos((Math.PI * x) / pitch + (n % 2 ? 0 : Math.PI / 2)) ** 2
      return [x, y0 + h * s - sag, z0 + free * lip - (1 - free) * back * s + swell - dip] as XYZ
    }
    f.use('plaster', 0xffffff)
    skin(
      f,
      [n * 9, 7],
      place,
      (u, s) => (sunk((u - 0.5) * 2 * half(s), s) > 0 ? gold : cream),
      (u, s, du, ds) => {
        const x = (u + du / 2 - 0.5) * 2 * half(s)
        return hollows.length > 0 && Math.abs(sunk(x, s + ds / 2)) < du * 2 * half(s) + ds * 0.35
      },
    )
    // Top and end faces give the lips their thickness.
    const m = n * 9
    f.use('plaster', 0xe9e1cf)
    for (let i = 0; i < m; i++) {
      const [p, q] = [place(i / m, 1), place((i + 1) / m, 1)]
      if (Math.max(Math.abs(p[0]), Math.abs(q[0])) < inner - 0.1) continue
      f.quad(p, q, [q[0], q[1], z0 - 0.3], [p[0], p[1], z0 - 0.3])
    }
    for (const u of [0, 1])
      for (let j = 0; j < 7; j++) {
        const [p, q] = [place(u, j / 7), place(u, (j + 1) / 7)]
        const [r, s]: XYZ[] = [
          [q[0], q[1], z0 - 0.3],
          [p[0], p[1], z0 - 0.3],
        ]
        if (u) f.quad(p, s, r, q)
        else f.quad(p, q, r, s)
      }
    y0 += h
  })
  // A closing back, seen only from the roof.
  y0 = base
  counts.forEach((n, t) => {
    f.use('plaster', 0xcac3b4)
    f.box(0, y0, front - back * t - 0.32, n * pitch * 0.8, tall[t] - 0.01, 0.06)
    y0 += tall[t]
  })
  // The one gilt V in the coping below.
  f.use('metal', 0xffffff)
  f.tri(
    [-0.085, base - 0.012, front + 0.175],
    [0, base - 0.19, front + 0.175],
    [0, base - 0.012, front + 0.15],
    undefined,
    undefined,
    [gold, gold, gold],
  )
  f.tri(
    [0, base - 0.012, front + 0.15],
    [0, base - 0.19, front + 0.175],
    [0.085, base - 0.012, front + 0.175],
    undefined,
    undefined,
    [gold, gold, gold],
  )
}

// The eagle: a shallow carving that fills its panel up to the curls. Points are
// fractions of the panel, from the bottom left. Straw-coloured ground shows
// only in the corners, beside the neck and in two lozenges beside the tail.
export function eagle(f: Form, x: number, y: number, z: number, w: number, h: number) {
  const tent = (t: number) => 1 - Math.abs(2 * (t - Math.floor(t)) - 1)
  // A field of small pyramids with four faces, u and v in cells.
  const studs = (u: number, v: number) => Math.min(tent(u), tent(v))
  const slant = (p: number, q: number) => studs(p + q, p - q)
  const seg = (u: number, v: number, a: number[], b: number[]) => {
    const [dx, dy] = [(b[0] - a[0]) * w, (b[1] - a[1]) * h]
    const [px, py] = [(u - a[0]) * w, (v - a[1]) * h]
    const t = Math.min(1, Math.max(0, (px * dx + py * dy) / (dx * dx + dy * dy)))
    return Math.hypot(px - t * dx, py - t * dy)
  }
  const height = (u: number, v: number): number => {
    const c = u - 0.485,
      a = Math.abs(c)
    // Lozenges of bare ground either side of the tail.
    const [p, q] = [a - 0.125, v - 0.19]
    if (Math.abs(p * 1.35 + q * 0.72) < 0.055 && Math.abs(p * 1.35 - q * 0.72) < 0.095) return 0
    let top = 0
    // Tail: a plain triangle spreading to the foot.
    if (v < 0.3 && a < 0.16 * (1 - v / 0.3)) return 0.62 + 0.3 * (1 - a / 0.17)
    // Breast, three pyramids wide, running up into the neck.
    if (v < 0.72 && v > 0.2 && a < 0.14 - 0.1 * ease(0.5, 0.72, v))
      return 0.6 + 0.4 * slant((c * w) / 0.27 + 0.5, ((v - 0.2) * h) / 0.27)
    if (v >= 0.6 && v < 0.95 && a < 0.035 + 0.03 * ease(0.78, 0.6, v)) return 0.85 - 6 * a
    // Head and beak: two strokes that leave the neck to the left and right.
    const beak = Math.min(
      seg(u, v, [0.485, 0.9], [0.42, 0.95]),
      seg(u, v, [0.42, 0.95], [0.37, 0.88]),
      seg(u, v, [0.485, 0.93], [0.55, 0.9]),
      seg(u, v, [0.55, 0.9], [0.6, 0.97]),
    )
    if (beak < 0.034) top = 0.7 * Math.sqrt(1 - beak / 0.034)
    // Wings under a round shoulder.
    const outer = 0.475 - a
    const r = Math.hypot((a - 0.215) / 0.255, Math.max(0, v - 0.6) / 0.385)
    const foot = -0.01 + (a > 0.4 ? (a - 0.4) * 2.6 : 0)
    const inside = v < 0.6 ? outer > 0 : r < 1 && (a > 0.215 || v < 0.985)
    if (inside && a > 0.115 + 0.03 * ease(0.62, 0.8, v) && v > foot) {
      const plain = ease(0.66, 0.74, v + 0.18 * (a - 0.2))
      const band = v < 0.2
      const cut = band
        ? slant((a * w) / 0.23, (v * h) / 0.23)
        : 0.35 + 0.65 * tent((a * w) / 0.165) * (0.3 + 0.7 * tent((v * h) / 0.17 + 0.5))
      const edge = Math.min(outer, v < 0.6 ? 1 : (1 - r) * 0.3)
      top = Math.max(top, (0.45 + 0.4 * (cut * (1 - plain) + 0.8 * plain)) * ease(-0.005, 0.03, edge))
    }
    // The curl in which each wing ends.
    const [cx, cy] = [(a - 0.175) * w, (v - 0.9) * h]
    const d = Math.hypot(cx, cy),
      turn = (Math.atan2(cy, cx) / (2 * Math.PI) + 1) % 1
    if (d < 0.075) {
      const wind = tent((d / 0.075) * 1.5 + turn)
      top = Math.max(top, 0.45 + 0.7 * wind * ease(0.078, 0.06, d))
    }
    return top
  }
  const relief = 0.042
  f.use('plaster', 0xffffff)
  skin(
    f,
    [82, 48],
    (u, v) => [x + (u - 0.5) * w, y + v * h, z + relief * height(u, v)],
    (u, v) => (height(u, v) > 0.03 ? cream : straw),
    (u, v, du, dv) => {
      // Split again only where the carving drops to the ground.
      const tops = [0, 0.5, 1].flatMap((i) => [0, 0.5, 1].map((j) => height(u + i * du, v + j * dv)))
      return Math.max(...tops) - Math.min(...tops) > 0.3
    },
    3,
  )
  f.use('plaster', 0xe9e1cf)
  for (const s of [-1, 1]) f.box(x + (s * (w + 0.03)) / 2, y - 0.02, z, 0.03, h + 0.04, 0.05)
}
