import { dumasStrokes } from './dumasName.ts'
import { sheetBumps, sheetSize } from './dumasSheet.ts'

// The head and the soffit are of dull sheet metal, struck from behind into low
// round bumps that touch each other. Their places are read from the plate.
// The picture holds the slope of the metal and, in blue, how far the letters and
// bars stand out from it.
export const [wide, high] = sheetSize
const fine = 2048 / wide
export const proud = 0.02
// Both courses of the zigzag, fitted to the dark lines of the plate. Each runs on
// until it is behind the moulding or the side.
export const chevrons = [
  { foot: 2.6551, rise: 0.2198, step: 0.1141, low: 2.647, top: 2.897 },
  { foot: 3.2115, rise: 0.2215, step: 0.1185, low: 3.205, top: 3.45 },
].flatMap(({ foot, rise, step, low, top }) =>
  [-1, 0, 1].flatMap((row) =>
    Array.from({ length: 10 }, (_, k) => {
      const i = k - 1,
        x = -1.5488 + 0.3934 * i,
        y = foot + row * step
      const cut = (v: number) => {
        // How far along, by height and then by width.
        const u = Math.max(0, Math.min(1, Math.max((low - y) / rise, Math.min((top - y) / rise, v))))
        const across = i % 2 ? 1 - u : u
        const inside = Math.max((-1.6 - x) / 0.3934, Math.min((1.6 - x) / 0.3934, across))
        const w = i % 2 ? 1 - inside : inside
        return [x + 0.3934 * inside, y + rise * w]
      }
      return [cut(0), cut(1)]
    }).filter(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.02),
  ),
)
export const mouldings = [2.647, 2.897, 3.205, 3.45]
export function beaten() {
  const w = 2048,
    h = Math.round(high * fine)
  const relief = new Float32Array(w * h).fill(-9)
  const bytes = Uint8Array.from(atob(sheetBumps), (c) => c.charCodeAt(0))
  const spots = new Uint16Array(bytes.buffer)
  // The highest of the round caps wins, which leaves a thin crease between two.
  const reach = Math.ceil(0.019 * fine),
    size = 0.0088 * fine
  for (let i = 0; i < spots.length; i += 2) {
    const x = (spots[i] / 1e4) * fine,
      y = (spots[i + 1] / 1e4) * fine
    // No two blows were alike in weight, length or direction.
    const force = 0.34 * Math.sin(i * 12.9898),
      turn = i * 7.233,
      long = 1 + 0.13 * Math.sin(i * 4.1414)
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    for (let v = Math.max(0, Math.ceil(y - reach)); v <= Math.min(h - 1, y + reach); v++)
      for (let u = Math.max(0, Math.ceil(x - reach)); u <= Math.min(w - 1, x + reach); u++) {
        const p = (c * (u - x) + s * (v - y)) / long,
          q = (c * (v - y) - s * (u - x)) * long
        const d = (p * p + q * q) / size ** 2
        const cap = force - d * (0.85 + 0.15 * d)
        if (cap > relief[v * w + u]) relief[v * w + u] = cap
      }
  }
  // Metal of some thickness cannot take a sharp crease.
  for (const step of [1, w])
    for (let i = step; i < relief.length - step; i++)
      relief[i] = 0.5 * relief[i] + 0.25 * (relief[i - step] + relief[i + step])
  const data = new Uint8Array(w * h * 4)
  const at = (u: number, v: number) =>
    relief[Math.max(0, Math.min(h - 1, v)) * w + Math.max(0, Math.min(w - 1, u))]
  // Rises 1.1 mm from the crease to the crown.
  const slope = (0.0011 * fine) / 8
  const drift = Float64Array.from({ length: w }, (_, u) => 1.6 * Math.sin(u / 210))
  for (let v = 0; v < h; v++) {
    const wave = 2 * Math.sin(v / 170)
    for (let u = 0; u < w; u++) {
      // Sobel. It rounds the crease as the thickness of the metal does.
      const [a, b, c, d, e, f, g, i] = [
        at(u - 1, v - 1), at(u, v - 1), at(u + 1, v - 1), at(u - 1, v),
        at(u + 1, v), at(u - 1, v + 1), at(u, v + 1), at(u + 1, v + 1),
      ] // prettier-ignore
      // The sheet itself is not quite flat, so the sheen drifts across it.
      const x = -slope * (c + 2 * e + i - a - 2 * d - f) + 0.05 * Math.sin(u / 131 + wave),
        y = slope * (f + 2 * g + i - a - 2 * b - c) + 0.05 * Math.sin(v / 97 + drift[u])
      const l = Math.hypot(x, y, 1)
      const k = 4 * ((h - 1 - v) * w + u)
      data[k] = 127.5 + (127.5 * x) / l
      data[k + 1] = 127.5 + (127.5 * y) / l
      // How much of the sky a point sees, from how deep it lies between its crowns.
      data[k + 3] = 255 * Math.max(0.35, Math.min(1, 1.12 + 0.75 * at(u, v)))
    }
  }
  // Letters and bars, as strips between two points with the height of their face.
  function strip([x0, y0]: number[], [x1, y1]: number[], half: number, face: number, ends = 0) {
    const [a, b, c, d] = [x0 + wide / 2, y0 - foot, x1 + wide / 2, y1 - foot].map((q) => q * fine)
    const r = half * fine,
      dx = c - a,
      dy = d - b,
      span = dx * dx + dy * dy || 1
    for (
      let v = Math.max(0, Math.floor(Math.min(b, d) - r));
      v <= Math.min(h - 1, Math.max(b, d) + r + 1);
      v++
    )
      for (
        let u = Math.max(0, Math.floor(Math.min(a, c) - r));
        u <= Math.min(w - 1, Math.max(a, c) + r + 1);
        u++
      ) {
        const along = ((u - a) * dx + (v - b) * dy) / span
        // Square at a free end, round where the line goes on.
        if ((along < 0 && ends & 1) || (along > 1 && ends & 2)) continue
        const t = Math.max(0, Math.min(1, along))
        const near = r + 0.5 - Math.hypot(u - a - t * dx, v - b - t * dy)
        const k = 4 * (v * w + u) + 2
        data[k] = Math.max(data[k], (255 * face * Math.max(0, Math.min(1, near))) / proud)
      }
  }
  for (const { width, points, closed } of dumasStrokes())
    for (const [i, p] of points.entries()) {
      if (!closed && i === points.length - 1) break
      const q = points[i + 1] ?? points[0]
      strip(
        [p[0], p[1] + 2.906],
        [q[0], q[1] + 2.906],
        0.5 * width,
        0.015,
        closed ? 0 : +!i + 2 * +(i >= points.length - 2),
      )
    }
  for (const [a, b] of chevrons) strip(a, b, 0.0056, 0.013, 3)
  for (const y of mouldings) strip([-wide / 2, y], [wide / 2, y], 0.0088, 0.02, 3)
  return data
}
export const foot = 3.079 - high / 2
