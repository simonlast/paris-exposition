// The carved parts of Nancy's side wings, from A46200: shells that overlap under the
// cornice, with leaves over them, and the string of small scales round a tall window.
// Every piece is a strip that repeats, so a wall of any length is one shape drawn again.
import * as T from 'three'
import { fuse, painted, sheet, type V3 } from '../../kit/southKit.ts'

const stone = 0xe3e0db,
  shade = 0xd0cbc1
// The cove leaves the wall upright and leans out under the cornice, in metres.
export const cove = { foot: 3.84, head: 4.5, out: 0.24, pitch: 0.76 }
const high = cove.head - cove.foot
const bow = (v: number): [number, number] => {
  const a = (Math.max(0, v - 0.12) / 0.88) * (Math.PI / 2)
  return [cove.foot + high * v, cove.out * (1 - Math.cos(a))]
}
const smooth = (t: number) => {
  const q = Math.min(1, Math.max(0, t))
  return q * q * (3 - 2 * q)
}
// One pointed leaf that hangs from the cornice: foot, tip and half width, in units of the cove.
const leaves: [number, number, number, number, number][] = [
  [0.06, 1.0, -0.06, 0.6, 0.055],
  [0.2, 1.0, 0.13, 0.72, 0.05],
  [0.32, 1.0, 0.4, 0.78, 0.05],
  [0.5, 1.0, 0.47, 0.8, 0.045],
  [0.66, 1.0, 0.58, 0.77, 0.05],
  [0.8, 1.0, 0.87, 0.7, 0.05],
  [0.93, 1.0, 0.99, 0.62, 0.05],
]
// Height of the carving over the cove, 0 to 0.03 m. The leaves lie flat on the shells: higher
// ones hang from the cornice like icicles. x runs from 0 to one pitch.
function carving(x: number, v: number) {
  const y = v * high
  let h = 0
  // Each shell lies on the one to its left and hides its right end.
  for (const k of [-1, 0, 1]) {
    const q = Math.hypot((x - (k + 0.56) * cove.pitch) / 0.46, y / 0.43)
    if (q >= 1.02) continue
    const rim = smooth((1.02 - q) / 0.045)
    const face = 0.017 + 0.007 * smooth((q - 0.86) / 0.05) - 0.009 * Math.sin(Math.min(1, q) * 1.5)
    h = h * (1 - rim) + (face + 0.004 * (k + 1)) * rim
  }
  for (const k of [-1, 0, 1])
    for (const [a, b, c, d, w] of leaves) {
      const px = x / cove.pitch - k - a,
        py = v - b
      const dx = c - a,
        dy = d - b
      const t = (px * dx + py * dy) / (dx * dx + dy * dy)
      if (t <= -0.1 || t >= 1) continue
      const s = Math.abs(px * dy - py * dx) / Math.hypot(dx, dy)
      const half = w * Math.sin(Math.PI * Math.min(1, Math.max(0.12, t)) ** 0.7) + 0.004
      const near = smooth((half - s) / 0.018)
      if (near > 0) h += (0.009 - 0.004 * smooth(1 - s / 0.012)) * near
    }
  return h
}
// One pitch of the cove, its left end at x 0.
export const coveUnit = () =>
  sheet(
    44,
    30,
    (u, v) => {
      const x = u * cove.pitch,
        [y, z] = bow(v),
        h = carving(x, v)
      const lean = smooth((v - 0.2) / 0.8)
      return [x, y - h * lean * 0.7, z + h * (1 - lean * 0.3)] as V3
    },
    // Dust in the ground between shells and leaves.
    (_x, y, z) => (z - bow((y - cove.foot) / high)[1] < 0.006 ? shade : stone),
  )
// The plain wedge where two coves meet on a corner of 45 degrees, and its mirror.
export function coveCorner(side: 1 | -1) {
  const k = Math.tan(Math.PI / 8)
  return sheet(
    2,
    14,
    (u, v) => {
      const [y, z] = bow(v)
      return [side * u * z * k, y, z] as V3
    },
    stone,
    side < 0,
  )
}

// The end of a cove that stands before the next wall, seen from the side.
export const coveEnd = (back: number, side: 1 | -1) =>
  sheet(
    1,
    14,
    (u, v) => {
      const [y, z] = bow(v)
      return [0, y, u ? z : -back] as V3
    },
    stone,
    side > 0,
  )

// A string of overlapping scales, 11 cm wide, one of them to every 12 cm. It runs along x.
export const scale = 0.12
export function scaleUnit() {
  const parts: T.BufferGeometry[] = []
  parts.push(painted(new T.BoxGeometry(scale, 0.115, 0.02).translate(scale / 2, 0, 0.01), stone))
  for (const [r, z] of [
    [0.052, 0.02],
    [0.034, 0.03],
  ])
    parts.push(
      sheet(
        9,
        2,
        (u, v) => {
          const a = Math.PI * u
          const q = r * (1 - 0.35 * v)
          return [
            scale * 0.5 - Math.cos(a) * q,
            0.045 - Math.sin(a) * q * 1.7,
            z + 0.011 * Math.sin(v * Math.PI * 0.6),
          ] as V3
        },
        stone,
      ),
    )
  return fuse(...parts)
}
