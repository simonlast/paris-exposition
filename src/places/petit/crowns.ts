import type { XYZ } from '../cours/form.ts'
import { lobe } from '../italy/mould.ts'
import { curl, tone, type Mason } from './parts.ts'
import { pavilion, slopes } from './plan.ts'

// Lead work of the two corner domes: garlands up the hips and under the crown,
// wreathed lights, the rolled cresting and its pair of finials. Read from
// Guérinet's plates 8 and 14 at about 75 pixels a metre. The slates behind are
// in backdrop/petitPalais.ts and share the rows.
const sides = [-1, 1] as const
// Half depth, half width and lean of a slope at height y. `end` is a slope that
// looks along the front.
function slope(end: boolean, y: number) {
  let i = 1
  while (i < slopes.length - 1 && slopes[i][2] < y) i++
  const [p, q] = [slopes[i - 1], slopes[i]]
  const t = (y - p[2]) / (q[2] - p[2])
  const at = (k: number) => p[k] + (q[k] - p[k]) * t
  const [out, wide] = end ? [1, 0] : [0, 1]
  return { out: at(out), wide: at(wide), lean: Math.atan2(p[out] - q[out], q[2] - p[2]) }
}
const wave = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453
  return v - Math.floor(v)
}
// A pointed leaf, folded along its rib and curling away from the lead behind.
export function leaf(
  f: Mason,
  x: number,
  y: number,
  z: number,
  a: number,
  long: number,
  wide: number,
  lift: number,
) {
  const [c, s] = [Math.cos(a), Math.sin(a)]
  const at = (u: number, v: number, w: number): XYZ => [x + u * c - v * s, y + u * s + v * c, z + w]
  const root = at(0, 0, 0)
  const rib = at(long * 0.5, 0, lift * 0.75)
  const tip = at(long, 0, lift * 0.55)
  for (const k of sides) {
    const edge = at(long * 0.42, k * wide, lift * 0.2)
    if (k > 0) (f.tri(root, rib, edge), f.tri(edge, rib, tip))
    else (f.tri(root, edge, rib), f.tri(edge, tip, rib))
  }
}
// A tuft of leaves and berries, facing +z.
function tuft(f: Mason, x: number, y: number, z: number, r: number, seed: number) {
  const turn = wave(seed) * 6.3
  for (let k = 0; k < 7; k++)
    leaf(
      f,
      x,
      y,
      z,
      turn + k * 0.9 + 0.3 * wave(seed + k),
      r * (1.05 + 0.5 * wave(seed + 3 * k)),
      r * 0.36,
      r * (0.5 + 0.5 * wave(seed + k * 5)),
    )
  for (let k = 0; k < 2; k++)
    lobe(
      f,
      x + r * 0.3 * Math.cos(turn + 3 * k),
      y + r * 0.3 * Math.sin(turn + 3 * k),
      z + r * 0.45,
      r * 0.24,
      r * 0.24,
      r * 0.24,
      6,
      1,
    )
}

function face(f: Mason, end: boolean) {
  f.use('metal', tone.lead)
  // Flat lead beside the hip, edged by a roll.
  const rows = [18.4, 20, 21.4, 22.6, 23.7, 24.7, 25.6, 26.3, 26.8]
  for (const s of sides) {
    for (let i = 1; i < rows.length; i++) {
      const [a, b] = [slope(end, rows[i - 1]), slope(end, rows[i])]
      const at = (q: typeof a, y: number, w: number): XYZ => [s * (q.wide - w), y, q.out + 0.05]
      const c = [
        at(a, rows[i - 1], 1.35),
        at(a, rows[i - 1], -0.05),
        at(b, rows[i], -0.05),
        at(b, rows[i], 1.35),
      ]
      if (s > 0) f.quad(c[0], c[1], c[2], c[3])
      else f.quad(c[1], c[0], c[3], c[2])
      for (const w of [1.35, 0.12]) f.bar(at(a, rows[i - 1], w), at(b, rows[i], w), 0.09)
    }
    // Garland from the shoulder to the crown.
    for (let i = 0; i < 20; i++) {
      const y = 22.6 + i * 0.225
      const { out, wide, lean } = slope(end, y)
      f.at(
        s * (wide - 0.7),
        y,
        out + 0.07,
        0,
        () => tuft(f, 0, 0, 0, 0.19 + 0.05 * Math.sin((i / 19) * Math.PI), i + (s > 0 ? 40 : 0)),
        -lean,
      )
    }
  }
  // Two swags under the platform, tied in the middle and at the hips.
  const top = 27.15
  const { wide } = slope(end, 26.6)
  for (const s of sides)
    for (let i = 0; i < 17; i++) {
      const t = (i + 0.5) / 17
      const y = top - 0.95 * 4 * t * (1 - t) * 0.75
      const { out, lean } = slope(end, y)
      f.at(
        s * t * (wide - 0.3),
        y,
        out + 0.06,
        0,
        () => tuft(f, 0, 0, 0, 0.15 + 0.1 * Math.sin(t * Math.PI), i * 3 + s),
        -lean,
      )
    }
  // An oval light in a scrolled frame, upright on the slope.
  const y = 25.05
  const { out } = slope(end, y)
  f.at(
    0,
    y,
    out - 0.35,
    0,
    () => {
      const oval = (r: number, z: number, n = 26): XYZ[] =>
        Array.from({ length: n + 1 }, (_, i) => {
          const a = (i / n) * 2 * Math.PI
          return [0.72 * r * Math.cos(a), r * Math.sin(a), z]
        })
      f.use('metal', tone.lead)
      const [a, b] = [oval(0.78, -0.6), oval(0.78, 0.62)]
      for (let i = 0; i < 26; i++) f.quad(a[i], b[i], b[i + 1], a[i + 1])
      f.tube(oval(0.78, 0.62), 0.1, 8)
      f.tube(oval(0.62, 0.6), 0.06, 6)
      const rim = oval(0.6, 0.5)
      f.use('glass', tone.dark)
      for (let i = 0; i < 26; i++) f.tri([0, 0, 0.5], rim[i], rim[i + 1])
      f.use('metal', tone.lead)
      // Hood with a leaf on top, shoulders that curl out, and a drop of leaves.
      f.tube(
        Array.from({ length: 11 }, (_, i): XYZ => {
          const t = 0.35 + (i / 10) * (Math.PI - 0.7)
          return [0.86 * Math.cos(t), 0.3 + 0.86 * Math.sin(t), 0.72]
        }),
        0.12,
        7,
      )
      for (const s of sides) {
        f.at(s * 0.88, 0.5, 0.66, 0, () => curl(f, 0, 0, 0.24, 1.5, Math.PI / 2, -s, 0.07, 18))
        f.at(s * 0.68, -0.55, 0.66, 0, () => curl(f, 0, 0, 0.2, 1.4, -Math.PI / 2, s, 0.06, 16))
      }
      for (let i = 0; i < 4; i++) tuft(f, 0, 1.2 + i * 0.17, 0.72, 0.26 - i * 0.03, i)
    },
    0,
    0.74,
  )
  for (let i = 0; i < 8; i++) {
    const low = y - 0.72 - i * 0.14
    const { out, lean } = slope(end, low)
    f.at(0, low, out + 0.05, 0, () => tuft(f, 0, 0, 0, 0.27 - i * 0.026, i + 9), -lean)
  }
}

// A petal from its narrow root to a round end.
function petal(
  root: [number, number],
  end: [number, number],
  thin: number,
  round: number,
): [number, number][] {
  const a = Math.atan2(end[1] - root[1], end[0] - root[0])
  const [c, s] = [Math.cos(a), Math.sin(a)]
  const out: [number, number][] = [[root[0] + thin * s, root[1] - thin * c]]
  for (let i = 0; i <= 14; i++) {
    const t = a - 1.95 + (i / 14) * 3.9
    out.push([end[0] + round * Math.cos(t), end[1] + round * Math.sin(t)])
  }
  out.push([root[0] - thin * s, root[1] + thin * c])
  return out
}
// Bracketed foot, vase, four fleurs-de-lis back to back and a spike.
export function finial(f: Mason, x: number, y: number, z: number) {
  f.at(x, y, z, 0, () => {
    f.use('metal', tone.lead)
    f.box(0, 0, 0, 1.5, 0.34, 1.5, 0.04)
    f.box(0, 0.34, 0, 1.1, 0.95, 1.1, 0.03)
    f.box(0, 1.29, 0, 1.4, 0.1, 1.4, 0.03)
    f.box(0, 1.39, 0, 1.22, 0.12, 1.22, 0.03)
    for (let q = 0; q < 4; q++)
      f.at(0, 0, 0, 45 + q * 90, () => {
        // One S scroll climbs each corner of the foot.
        curl(f, 1.22, 0.3, 0.3, 1.5, Math.PI / 2, -1, 0.09, 20)
        curl(f, 0.98, 1.02, 0.24, 1.4, -Math.PI / 2, 1, 0.08, 18)
        f.tube(
          [
            [1.28, 0.58, 0],
            [1.0, 0.62, 0],
            [0.86, 0.8, 0],
            [0.98, 0.98, 0],
          ] as XYZ[],
          0.08,
          6,
        )
      })
    for (let q = 0; q < 4; q++) f.at(0, 0.72, 0, q * 90, () => tuft(f, 0, 0.1, 0.56, 0.26, q))
    f.lathe(
      0,
      0,
      [
        [1.5, 0.5],
        [1.62, 0.42],
        [1.8, 0.2],
        [2.0, 0.15],
        [2.08, 0.24],
        [2.16, 0.24],
        [2.22, 0.15],
        [2.36, 0.2],
        [2.5, 0.44],
        [2.64, 0.52],
        [2.72, 0.46],
        [2.74, 0.2],
        [3.4, 0.14],
        [4.1, 0.16],
        [4.22, 0.26],
        [4.4, 0.3],
        [4.58, 0.24],
        [4.68, 0.1],
        [4.86, 0.06],
        [4.94, 0.12],
        [5.02, 0.06],
        [5.2, 0.045],
        [5.28, 0.09],
        [5.36, 0.04],
        [5.75, 0.008],
      ],
      16,
      0.03,
      8,
    )
    for (let q = 0; q < 4; q++)
      f.at(0, 0, 0, q * 90, () => {
        // Two flat petals: the low one leans out, the tall one ends in a roll.
        f.slab(petal([0.12, 2.68], [0.72, 3.16], 0.13, 0.27), 0.04, 0.08, [], true)
        f.slab(petal([0.1, 2.8], [0.42, 4.0], 0.12, 0.23), 0.05, 0.1, [], true)
        curl(f, 0.72, 3.16, 0.22, 1.2, Math.PI / 2, -1, 0.045, 14)
        curl(f, 0.42, 4.0, 0.19, 1.4, Math.PI / 2, -1, 0.05, 16)
        for (let k = 0; k < 4; k++)
          leaf(f, 0.3 + k * 0.05, 2.75 + k * 0.1, 0.05, 1.1 - k * 0.35, 0.32, 0.09, 0.1)
        lobe(f, 0, 3.0, 0.2, 0.16, 0.34, 0.12, 8, 2)
      })
  })
}

export function crowns(f: Mason) {
  const [a, b, y] = slopes[slopes.length - 1]
  for (const s of sides)
    f.at(s * pavilion.axis, 0, 0, 0, () => {
      for (let q = 0; q < 4; q++) f.at(0, 0, 0, q * 90, () => face(f, q % 2 === 1))
      f.use('metal', tone.lead)
      // Upright band, then a fat roll with a rope under it.
      f.box(0, y - 0.1, 0, 2 * b + 0.3, 0.4, 2 * a + 0.3, 0.04)
      f.box(0, y + 0.3, 0, 2 * b - 0.3, 0.75, 2 * a - 0.3, 0.03)
      const [u, v, h] = [b + 0.02, a + 0.02, y + 1.28]
      const loop: XYZ[] = [
        [-u, h, -v],
        [u, h, -v],
        [u, h, v],
        [-u, h, v],
        [-u, h, -v],
      ]
      for (let i = 0; i < 4; i++) {
        const [p, q] = [loop[i], loop[i + 1]]
        f.tube([p, q], 0.27, 10)
        const n = Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / 0.2)
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n
          f.at(
            p[0] + (q[0] - p[0]) * t,
            h - 0.3,
            p[2] + (q[2] - p[2]) * t,
            -i * 90 + 180,
            () => lobe(f, 0, 0, 0, 0.09, 0.075, 0.09, 6, 1),
            0,
          )
        }
      }
      f.box(0, h, 0, 2 * u, 0.2, 2 * v, 0.02)
      // A ribbed scroll clasps each corner, over a spray of leaves.
      for (const p of sides)
        for (const q of sides) {
          f.at(p * u, h, q * v, p * q > 0 ? (p > 0 ? 45 : -135) : p > 0 ? 135 : -45, () => {
            for (const w of [-0.16, 0, 0.16])
              f.at(w, 0.02, 0.1, 90, () => curl(f, 0, -0.1, 0.62, 1.35, Math.PI * 0.9, 1, 0.12, 24))
          })
        }
      // Acanthus spreads along both faces from every corner.
      for (let q = 0; q < 4; q++) {
        const [half, out] = q % 2 ? [v, u] : [u, v]
        f.at(0, y + 0.42, 0, q * 90, () => {
          for (const p of sides)
            for (let k = 0; k < 6; k++)
              leaf(
                f,
                p * (half - 0.3 - k * 0.14),
                0,
                out - 0.13,
                Math.PI / 2 + p * (0.1 + k * 0.17),
                0.62 - k * 0.05,
                0.15,
                0.2,
              )
        })
      }
      for (const q of sides) f.at(0, h + 0.2, q * (a - 1.7), 0, () => finial(f, 0, 0, 0), 0, 1.08)
    })
}
