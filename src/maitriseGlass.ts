import { CylinderGeometry } from 'three'
import { box, relief, both, group } from './kit.ts'
import { foyer, glassX } from './maitriseSites.ts'
import { Facets, shade } from './maitriseGoods.ts'
import { clamp, dice } from './southKit.ts'

// Gruber's radiating glass, read from plate 193 and A47206S: a cut boss, pale
// panes with grey flames and dark cabochons, and between them raised grey
// bars edged in lead. The two lowest bars run past the door to the floor.
export const hub = 8.77,
  doorHead = 5.6,
  doorway = 1.23
const half = 1.6,
  top = 11.27,
  low = foyer + 0.05
// Edges of one half, in degrees from straight up. True marks a raised bar.
const parts: [from: number, to: number, bar: boolean][] = [
  [0, 4, false],
  [4, 17, false],
  [17, 26, true],
  [26, 46, false],
  [46, 54, true],
  [54, 72, false],
  [72, 81, true],
  [81, 100, false],
  [100, 109, true],
  [109, 123, false],
  [123, 131, true],
  [131, 157, false],
  [157, 165, true],
  [165, 177, false],
  [177, 180, false],
]
const boss = 0.36
const marble = 0xf0ece2,
  white = 0xf3efe5
function sunburst() {
  const f = new Facets(),
    r = dice(1925)
  const rad = Math.PI / 180
  const floorOf = (a: number) => (a > 164.9 ? doorHead + 0.06 : low)
  // How far a ray at this angle runs before it meets the frame.
  const reach = (a: number, floor = floorOf(a)) => {
    const s = Math.abs(Math.sin(a * rad)),
      c = Math.cos(a * rad)
    return Math.min(
      half / Math.max(s, 1e-6),
      ((c > 0 ? top : floor) - hub) / (Math.abs(c) < 1e-6 ? 1e-6 : c),
    )
  }
  for (const s of both) {
    const at = (a: number, q: number, z: number): [number, number, number] => [
      s * Math.sin(a * rad) * q,
      hub + Math.cos(a * rad) * q,
      z,
    ]
    // A slice between two rays, cut square to the frame.
    const slice = (
      a: number,
      b: number,
      t0: number,
      t1: number,
      z0: number,
      z1: number,
      hex: number,
      lx = 0,
      ly = 0,
    ) => {
      const floor = floorOf((a + b) / 2)
      const run = (x: number, t: number) => boss + (reach(x, floor) - boss) * t
      const mid = (a + b) / 2
      const pts = [at(a, run(a, t0), z0), at(b, run(b, t0), z1), at(b, run(b, t1), z1)]
      // Keep the corner of the frame where the slice turns it.
      if (t1 === 1 && Math.abs(run(mid, 1) - (run(a, 1) + run(b, 1)) / 2) > 0.02) {
        const corner = Math.atan2(half, (mid < 90 ? top : floor) - hub) / rad
        if (corner > a && corner < b) pts.push(at(corner, reach(corner, floor), (z0 + z1) / 2))
      }
      pts.push(at(a, run(a, t1), z0))
      f.add(pts, hex, lx, ly)
    }
    const lead = 0x1d1b19
    for (const [a, b, bar] of parts) {
      const wide = b - a
      if (bar) {
        const m = (a + b) / 2
        slice(a, b, 0, 1, 0.012, 0.012, lead)
        const n = 5
        for (let i = 0; i < n; i++) {
          const t0 = i / n,
            t1 = i === n - 1 ? 1 : (i + 0.965) / n
          const k = 0.88 + 0.24 * r()
          slice(
            a + 0.09 * wide,
            m,
            t0,
            t1,
            0.03,
            0.095,
            shade(0x8c8a80, k),
            0.1 * (r() - 0.5),
            0.1 * (r() - 0.5),
          )
          slice(
            m,
            b - 0.09 * wide,
            t0,
            t1,
            0.095,
            0.03,
            shade(0x5b5a55, k),
            0.1 * (r() - 0.5),
            0.1 * (r() - 0.5),
          )
        }
        // Gold beads along either side.
        slice(a, a + 0.09 * wide, 0, 1, 0.05, 0.05, 0xb8975a)
        slice(b - 0.09 * wide, b, 0, 1, 0.05, 0.05, 0xb8975a)
        continue
      }
      slice(a, b, 0, 1, 0.004, 0.004, lead)
      const e = Math.min(0.5, wide * 0.05)
      const cells = Math.max(1, Math.round(wide / 5))
      for (let i = 0; i < cells; i++) {
        const u0 = a + e + ((wide - 2 * e) * i) / cells,
          u1 = a + e + ((wide - 2 * e) * (i + 1)) / cells
        // Clear near the boss, then smoked, then clear to the frame.
        const cuts = [0, 0.3 + 0.24 * r(), 0.6 + 0.28 * r(), 1]
        for (const [k, hex] of [0xb9bdb6, 0x7d8481, 0xa2a7a1].entries())
          slice(
            u0,
            u1,
            cuts[k],
            cuts[k + 1],
            0.009,
            0.009,
            shade(hex, 0.8 + 0.34 * r()),
            0.16 * (r() - 0.5),
            0.16 * (r() - 0.5),
          )
      }
      // Flames: long pointed strokes of grey and dark glass, uneven in length.
      const flames = Math.max(2, Math.round(wide * 0.75))
      const floor = floorOf((a + b) / 2)
      for (let i = 0; i < flames; i++) {
        const u = a + e + (wide - 2 * e) * ((i + 0.2 + 0.6 * r()) / flames)
        const long = reach(u, floor) - boss
        const start = 0.3 + 0.26 * r(),
          end = Math.min(0.97, start + 0.16 + 0.34 * r())
        const w = Math.min(0.9, wide * 0.1) * (0.6 + 0.8 * r())
        const q = (t: number) => boss + long * t
        const hex = shade([0x6d7472, 0x8d938e, 0x33363a, 0x767a74][Math.floor(4 * r())], 0.9 + 0.2 * r())
        const c0 = clamp(u - w, a + e, b - e),
          c1 = clamp(u + w, a + e, b - e)
        const peak = start + (end - start) * 0.7
        f.add(
          [at(u, q(start), 0.014), at(c1, q(peak), 0.014), at(u, q(end), 0.014), at(c0, q(peak), 0.014)],
          hex,
          0.12 * (r() - 0.5),
          0.12 * (r() - 0.5),
        )
      }
      // Dark cut stones towards the frame.
      const stones =
        wide < 6
          ? [
              [0.5, 0.92],
              [0.5, 0.72],
            ]
          : wide < 15
            ? [
                [0.3, 0.9],
                [0.7, 0.8],
                [0.5, 0.66],
              ]
            : [
                [0.2, 0.86],
                [0.5, 0.93],
                [0.8, 0.84],
                [0.4, 0.72],
              ]
      for (const [du, t] of stones) {
        const u = a + wide * du,
          q = boss + (reach(u, floor) - boss) * t
        const [x, y] = at(u, q, 0)
        const c = Math.cos(u * rad),
          n = s * Math.sin(u * rad)
        const size = 0.052
        const pt = (i: number, j: number, z: number): [number, number, number] => [
          x + size * (i * c + 1.25 * j * n),
          y + size * (-i * n + 1.25 * j * c),
          z,
        ]
        if (Math.abs(x) + size > half) continue
        const peak = pt(0, 0, 0.055)
        const ring = [pt(1, 0, 0.016), pt(0, 1, 0.016), pt(-1, 0, 0.016), pt(0, -1, 0.016)]
        ring.forEach((p, i) =>
          f.add([p, ring[(i + 1) % 4], peak], [0x3c352d, 0x241f1c, 0x5a4c3a, 0x15130f][i]),
        )
      }
    }
    // A pane beside the door, under each of the two long bars.
    const inner = 165 * rad,
      meets = hub - doorway / Math.tan(Math.PI - inner)
    const side: [number, number, number][] = [
      [s * doorway, meets, 0.01],
      [s * doorway, low, 0.01],
      [s * Math.min(half, Math.tan(Math.PI - inner) * (hub - low)), low, 0.01],
    ]
    f.add(side, 0xc3c6be)
    for (let i = 0; i < 5; i++) {
      const y = low + 0.16 + i * 0.17,
        x = s * (doorway + 0.055 + (i % 2) * 0.045 * (1 - i / 6))
      const d = 0.042
      f.add(
        [
          [x - d, y, 0.014],
          [x, y - d * 1.3, 0.014],
          [x, y, 0.05],
        ],
        0x3c352d,
      )
      f.add(
        [
          [x, y - d * 1.3, 0.014],
          [x + d, y, 0.014],
          [x, y, 0.05],
        ],
        0x1c1815,
      )
      f.add(
        [
          [x + d, y, 0.014],
          [x, y + d * 1.3, 0.014],
          [x, y, 0.05],
        ],
        0x5a4c3a,
      )
      f.add(
        [
          [x, y + d * 1.3, 0.014],
          [x - d, y, 0.014],
          [x, y, 0.05],
        ],
        0x2a2420,
      )
    }
  }
  // The boss: a ring of cut petals round a star.
  const n = 16
  for (let i = 0; i < n; i++) {
    const p = (k: number, q: number, z: number): [number, number, number] => [
      Math.sin(((i + k) * 2 * Math.PI) / n) * q,
      hub + Math.cos(((i + k) * 2 * Math.PI) / n) * q,
      z,
    ]
    const k = 0.85 + 0.3 * r()
    f.add(
      [p(0, 0.4, 0.05), p(0.5, 0.43, 0.075), p(0.5, 0.24, 0.15), p(0, 0.23, 0.12)],
      shade(0x9a968a, k),
    )
    f.add(
      [p(0.5, 0.43, 0.075), p(1, 0.4, 0.05), p(1, 0.23, 0.12), p(0.5, 0.24, 0.15)],
      shade(0x4c4a46, k),
    )
    f.add([p(0, 0.23, 0.12), p(0.5, 0.24, 0.15), p(0.5, 0.1, 0.19)], shade(0xc9c6ba, k))
    f.add([p(0.5, 0.24, 0.15), p(1, 0.23, 0.12), p(0.5, 0.1, 0.19)], shade(0x77736a, k))
    f.add([p(-0.5, 0.1, 0.19), p(0.5, 0.1, 0.19), p(0, 0.23, 0.12)], shade(0x3a3733, k))
    f.add(
      [p(-0.5, 0.1, 0.19), p(0.5, 0.1, 0.19), [0, hub, 0.235]],
      shade(i % 2 ? 0xd8d4c6 : 0x8b867a, k),
    )
  }
  return f.make('glazed sunburst')
}
export function frontGlass() {
  group(glassX, 0, 0, 90, () => {
    const h = top + 0.09 - foyer
    const gilt = 0xaa8a4e,
      black = 0x211f1c
    relief('maitrise-sunburst', sunburst, 0, 0, 0, 1, 1, 1, 0xffffff)
    for (const s of both) {
      box(s * (half + 0.045), foyer, 0.05, 0.09, h, 0.17, black)
      box(s * 1.78, foyer, 0.03, 0.18, h, 0.2, gilt)
      box(s * 1.878, foyer, 0.05, 0.024, h, 0.2, 0xd2b266)
      // Door jamb in dark bronze.
      box(s * (doorway - 0.02), foyer, 0.02, 0.045, 1.36, 0.1, black)
      // Reeded marble jamb with two files of bronze studs.
      box(s * 2.206, 1.462, -0.207, 0.632, 10.045, 0.892, marble)
      for (let i = -2; i <= 2; i++) {
        const u = s * 2.206 + i * 0.124
        relief('maitrise-reed', reed, u, 1.468, 0.236, 0.058, 10.016, 0.075, marble)
        if (Math.abs(i) === 1)
          for (let j = 0; j < 14; j++)
            box(u, 1.92 + j * 0.69 + (i > 0 ? 0.345 : 0), 0.31, 0.05, 0.05, 0.02, 0x8d7345)
      }
    }
    box(0, top, 0.05, 2 * half + 0.09, 0.09, 0.17, black)
    box(0, top + 0.09, 0.04, 3.78, 0.14, 0.24, gilt)
    // Transom: a dark bar under a gilt chain of small panels.
    box(0, doorHead - 0.03, 0.04, 1.75, 0.1, 0.1, black)
    for (let i = -6; i <= 6; i++)
      box(i * 0.127, doorHead - 0.008, 0.095, 0.095, 0.05, 0.02, i % 2 ? gilt : 0x8d8a7e)
    box(0, top + 0.213, 0.188, 4.023, 0.207, 1.124, white)
    box(0, top + 0.413, -0.148, 4.769, 0.349, 0.849, white)
    // The door stands open. Three more steps climb into a dark hall, past a
    // lit rail and a pale lamp. A47206S. The hall itself is not built yet.
    const dark = 0x14110e
    box(0, foyer, -1.27, 2.7, 2.75, 0.06, 0x0b0a09)
    for (const s of both) {
      box(s * 1.33, foyer, -0.66, 0.05, 2.75, 1.2, dark)
      box(s * 0.98, foyer, -1.2, 0.05, 2.7, 0.05, 0x4a3d28)
    }
    for (let i = 0; i < 3; i++)
      box(0, foyer, -0.98 - i * 0.12, 2.5, 0.15 * (i + 1), 0.5 - i * 0.12, marble)
    box(0, foyer + 2.02, -1.2, 2.55, 0.07, 0.06, 0x6d5a38)
    box(0, foyer + 2.34, -1.18, 0.62, 0.07, 0.07, 0xd9d0b8)
    box(0, foyer + 2.74, -0.62, 2.72, 0.05, 1.3, dark)
    box(0, foyer - 0.03, -0.62, 2.66, 0.03, 1.3, marble)
  })
}
// One convex reed, unit radius and height.
export function reed() {
  return new CylinderGeometry(1, 1, 1, 10, 1, true, -Math.PI / 2, Math.PI).translate(0, 0.5, 0)
}
