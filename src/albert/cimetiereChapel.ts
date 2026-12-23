import type { Form, XYZ } from '../cours/form.ts'
import { chapel as spot } from './cimetierePlan.ts'

// The funeral chapel by Hector Guimard in the village graveyard. Sizes and the west side are
// measured on A45615S. The door, the hood over it and the cross are from the engraving in the
// catalogue of its stone yard. x runs across, z comes out to the alley.
type Ring = [x: number, z: number][]
const stone = [0x9c9b95, 0xa5a39b, 0x94948f, 0xa09d94, 0x99978f]
const ledge = 2.72
const eave = 3.86
const half = { x: spot.w / 2, z: spot.d / 2 }

// Four walls between two sizes, cut into blocks with a fine open joint.
function course(
  f: Form,
  low: [number, number, number],
  high: [number, number, number],
  cuts: number[],
  skipFront = false,
) {
  const at = ([x, y, z]: [number, number, number], i: number, t: number, off: number): XYZ => {
    const c = Math.cos((i * Math.PI) / 2),
      s = Math.sin((i * Math.PI) / 2)
    const [w, d] = i % 2 ? [z, x] : [x, z]
    const u = (t * 2 - 1) * w,
      v = d - off
    return [u * c + v * s, y, -u * s + v * c]
  }
  for (let i = skipFront ? 1 : 0; i < 4; i++) {
    f.use('stone', 0x55534d)
    f.quad(at(low, i, 0, 0.012), at(low, i, 1, 0.012), at(high, i, 1, 0.012), at(high, i, 0, 0.012))
    const marks = [0, ...cuts, 1]
    const gap = 0.004
    for (let k = 0; k < marks.length - 1; k++) {
      f.use('stone', stone[Math.floor(f.random() * stone.length)], f.vary(0.04))
      const [a, b] = [marks[k] + (k ? gap : 0), marks[k + 1] - (k < marks.length - 2 ? gap : 0)]
      const lift = (p: [number, number, number], by: number): [number, number, number] => [
        p[0],
        p[1] + by,
        p[2],
      ]
      const [l, h] = [lift(low, 0.004), lift(high, -0.004)]
      f.quad(at(l, i, a, 0), at(l, i, b, 0), at(h, i, b, 0), at(h, i, a, 0))
    }
  }
}
// A solid band between two rings of corners.
function band(f: Form, low: Ring, y0: number, high: Ring, y1: number, top = false) {
  const n = low.length
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    f.quad(
      [low[i][0], y0, low[i][1]],
      [low[j][0], y0, low[j][1]],
      [high[j][0], y1, high[j][1]],
      [high[i][0], y1, high[i][1]],
    )
  }
  if (top)
    for (let i = 1; i < n - 1; i++)
      f.tri(
        [high[0][0], y1, high[0][1]],
        [high[i][0], y1, high[i][1]],
        [high[i + 1][0], y1, high[i + 1][1]],
      )
}
const ring = (x: number, z: number, front = 0): Ring => [
  [-x, z + front],
  [x, z + front],
  [x, -z],
  [-x, -z],
]

// A strap of stone that runs down the slope and turns out over the ledge. Its section is
// flat with round shoulders.
function strap(f: Form, line: [out: number, y: number][], wide: (t: number) => number, thick: number) {
  const across = [-1, -0.94, -0.8, 0.8, 0.94, 1]
  const lift = [0, 0.55, 1, 1, 0.55, 0]
  const point = (i: number, k: number): XYZ => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    // Outwards from the line.
    const [nx, ny] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
    const s = nx < 0 ? -1 : 1
    const w = wide(i / (line.length - 1))
    return [across[k] * w, line[i][1] + s * ny * thick * lift[k], line[i][0] + s * nx * thick * lift[k]]
  }
  for (let i = 0; i < line.length - 1; i++)
    for (let k = 0; k < across.length - 1; k++)
      f.quad(point(i + 1, k), point(i + 1, k + 1), point(i, k + 1), point(i, k))
  const last = line.length - 1
  f.quad(point(last, 1), point(last, 4), point(last, 5), point(last, 0))
}

export function guimardChapel(f: Form) {
  const { x, z } = half
  f.at(spot.x, 0, spot.z, 0, () => {
    // Two steps of the base, then a battered plinth.
    f.use('stone', 0x8f8d86)
    f.box(0, 0, 0.03, 2 * x + 0.3, 0.13, 2 * z + 0.3, 0.02)
    course(f, [x + 0.075, 0.13, z + 0.075], [x + 0.07, 0.5, z + 0.07], [0.52])
    course(f, [x + 0.07, 0.5, z + 0.07], [x - 0.02, 0.72, z - 0.02], [0.45])
    // Four courses of the wall lean in a little.
    const rows = [0.72, 1.22, 1.72, 2.22, ledge - 0.12]
    for (let i = 0; i < 4; i++) {
      const size = (y: number): [number, number, number] => [
        x - 0.02 - 0.035 * (y - 0.72),
        y,
        z - 0.02 - 0.035 * (y - 0.72),
      ]
      course(f, size(rows[i]), size(rows[i + 1]), i % 2 ? [0.56] : [0.34], true)
      // The front on both sides of the door.
      const [low, high] = [size(rows[i]), size(rows[i + 1])]
      for (const s of [-1, 1]) {
        f.use('stone', stone[(i * 2 + (s + 1) / 2) % stone.length], f.vary(0.04))
        const l: [number, number] = s < 0 ? [-low[0], -0.36] : [0.36, low[0]]
        const h: [number, number] = s < 0 ? [-high[0], -0.36] : [0.36, high[0]]
        f.quad(
          [l[0], low[1] + 0.004, low[2]],
          [l[1], low[1] + 0.004, low[2]],
          [h[1], high[1] - 0.004, high[2]],
          [h[0], high[1] - 0.004, high[2]],
        )
      }
    }
    const top = x - 0.02 - 0.035 * 1.9,
      deep = z - 0.02 - 0.035 * 1.9
    // Moulding under the slope: a hollow, then a square lip.
    f.use('stone', 0x9b9991)
    const hollow = [0, 0.012, 0.035, 0.075]
    for (let i = 0; i < 3; i++)
      band(
        f,
        ring(top + hollow[i], deep + hollow[i]),
        ledge - 0.12 + i * 0.025,
        ring(top + hollow[i + 1], deep + hollow[i + 1]),
        ledge - 0.095 + i * 0.025,
      )
    band(f, ring(top + 0.08, deep + 0.08), ledge - 0.045, ring(top + 0.08, deep + 0.08), ledge)
    // The steep stone slope in two courses, up to the row of small lights.
    const slope = (y: number): [number, number, number] => {
      const t = (y - ledge) / (3.42 - ledge)
      return [top + 0.07 - 0.27 * t, y, deep + 0.07 - 0.27 * t]
    }
    course(f, slope(ledge), slope(3.06), [0.3, 0.7])
    course(f, slope(3.06), slope(3.42), [0.42])
    // The lantern: short posts at the corners and between the lights, open all round.
    const [px, , pz] = slope(3.42)
    f.use('stone', 0x33332f)
    f.box(0, 3.4, 0, 2 * px - 0.3, 0.02, 2 * pz - 0.3)
    f.use('stone', 0x908e87)
    for (const i of [0, 1, 2, 3]) {
      const [w, d] = i % 2 ? [pz, px] : [px, pz]
      f.at(0, 0, 0, i * 90, () => {
        f.box(-w + 0.06, 3.42, d - 0.06, 0.12, eave - 3.42, 0.12, 0.008)
        for (const s of [-1, 1]) {
          f.box(s * (w * 0.56), 3.42, d - 0.06, 0.05, eave - 3.42, 0.1, 0.006)
          // A little bracket at the head of each post.
          f.box(s * (w * 0.56), eave - 0.09, d - 0.04, 0.13, 0.09, 0.12, 0.012)
        }
      })
    }
    // Straps down the middle of the sides and the back, out over the ledge.
    const side = (wall: number): [number, number][] => [
      [wall - 0.25, eave],
      [wall - 0.24, 3.5],
      [wall - 0.15, 3.2],
      [wall - 0.04, 2.98],
      [wall + 0.05, 2.84],
      [wall + 0.11, 2.74],
      [wall + 0.12, 2.62],
      [wall + 0.075, 2.45],
      [wall + 0.02, 2.3],
    ]
    f.use('stone', 0xa3a199)
    for (const turn of [90, 180, 270])
      f.at(0, 0, 0, turn, () =>
        strap(f, side(turn === 180 ? deep : top), (t) => 0.155 - 0.03 * t, 0.045),
      )
    door(f, deep)
    // The roof is one pointed block, with a round fourfold cross.
    f.use('stone', 0x8d8b84)
    const over = ring(px + 0.1, pz + 0.1)
    band(f, ring(px + 0.08, pz + 0.08), eave - 0.03, over, eave)
    f.quad(
      [-px - 0.08, eave - 0.03, -pz - 0.08],
      [px + 0.08, eave - 0.03, -pz - 0.08],
      [px + 0.08, eave - 0.03, pz + 0.08],
      [-px - 0.08, eave - 0.03, pz + 0.08],
    )
    band(f, over, eave, over, eave + 0.05)
    band(f, over, eave + 0.05, ring(0.045, 0.045), 4.82, true)
    f.use('stone', 0x99978f)
    f.lathe(
      0,
      0,
      [
        [4.78, 0.06],
        [4.84, 0.075],
        [4.88, 0.05],
        [4.95, 0.045],
      ],
      14,
    )
    for (const [dx, dy] of [
      [-0.07, 5.03],
      [0.07, 5.03],
      [0, 5.1],
      [0, 4.98],
    ])
      f.at(dx, dy, -0.035, 0, () =>
        f.slab(
          Array.from({ length: 18 }, (_, i) => [
            0.062 * Math.cos((i * Math.PI) / 9),
            0.062 * Math.sin((i * Math.PI) / 9),
          ]),
          0,
          0.07,
          [],
          true,
        ),
      )
  })
}

// Iron door between two pilasters under a curved hood. No picture shows what lies behind, so
// the dark is all there is.
function door(f: Form, deep: number) {
  const face = deep + 0.02
  f.use('metal', 0x0d0d0c)
  f.quad(
    [-0.38, 0.4, face - 0.16],
    [0.38, 0.4, face - 0.16],
    [0.38, 2.7, face - 0.16],
    [-0.38, 2.7, face - 0.16],
  )
  f.use('stone', 0xa09e96)
  for (const s of [-1, 1]) {
    f.box(s * 0.36, 0.5, face - 0.05, 0.13, 1.72, 0.24, 0.02)
    f.box(s * 0.37, 0.13, face + 0.03, 0.2, 0.52, 0.26, 0.03)
    // The pilaster swells out under the hood.
    f.at(s * 0.36, 0, 0, 90, () =>
      f.slab(
        [
          [-face - 0.05, 2.0],
          [-face - 0.09, 2.3],
          [-face - 0.17, 2.48],
          [-face - 0.24, 2.56],
          [-face + 0.1, 2.56],
          [-face + 0.1, 2.0],
        ],
        -0.065,
        0.13,
        [],
        true,
      ),
    )
  }
  f.box(0, 0.13, face - 0.02, 0.62, 0.24, 0.26, 0.02)
  f.box(0, 2.2, face - 0.06, 0.6, 0.36, 0.16, 0.012)
  // The hood: a shell that rises to the middle and runs up into a strap.
  f.use('stone', 0xa7a59c)
  const n = 14
  const rim = (i: number, out: number, up: number): XYZ => {
    const t = (i / n) * 2 - 1
    return [t * 0.56, 2.56 + up + 0.1 * (1 - t * t), deep + out - 0.05 * t * t]
  }
  for (let i = 0; i < n; i++) {
    f.quad(rim(i, 0.3, 0), rim(i + 1, 0.3, 0), rim(i + 1, 0.27, 0.07), rim(i, 0.27, 0.07))
    f.quad(rim(i, 0.27, 0.07), rim(i + 1, 0.27, 0.07), rim(i + 1, 0.12, 0.15), rim(i, 0.12, 0.15))
    f.quad(rim(i, 0.12, 0.15), rim(i + 1, 0.12, 0.15), rim(i + 1, -0.02, 0.27), rim(i, -0.02, 0.27))
    f.quad(rim(i, -0.02, 0), rim(i + 1, -0.02, 0), rim(i + 1, 0.3, 0), rim(i, 0.3, 0))
  }
  for (const s of [-1, 1]) strapAt(f, s * 0.24, deep)
  // The grille.
  f.use('metal', 0x1c1d1c)
  const plane = face - 0.09
  for (const x of [-0.27, 0.27]) f.box(x, 0.37, plane, 0.035, 1.83, 0.03, 0.003)
  for (const y of [0.37, 0.95, 1.02, 2.0, 2.16]) f.box(0, y, plane, 0.54, 0.035, 0.028, 0.003)
  for (let i = 1; i < 6; i++) f.box(-0.27 + i * 0.09, 0.4, plane, 0.016, 1.78, 0.016)
  for (let i = 0; i < 5; i++) {
    const c = -0.225 + i * 0.1125
    f.tube(
      Array.from({ length: 13 }, (_, k): XYZ => [
        c + 0.045 * Math.cos((k * Math.PI) / 6),
        2.09 + 0.045 * Math.sin((k * Math.PI) / 6),
        plane + 0.01,
      ]),
      0.007,
      5,
    )
  }
}
const strapAt = (f: Form, x: number, deep: number) =>
  f.at(x, 0, 0, 0, () =>
    strap(
      f,
      [
        [deep - 0.24, eave],
        [deep - 0.23, 3.5],
        [deep - 0.12, 3.18],
        [deep + 0.0, 2.95],
        [deep + 0.12, 2.8],
        [deep + 0.24, 2.72],
      ],
      (t) => 0.075 + 0.02 * t,
      0.045,
    ),
  )
