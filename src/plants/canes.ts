import { Vector3 } from 'three'
import type { Seedling } from './bedding.ts'

// Leaves along single canes and climbing stems whose lines a place knows. The stems themselves
// are tubes of the place's own form.
type XYZ = readonly [number, number, number]
export function onLine(line: readonly XYZ[], t: number): XYZ {
  const k = Math.min(line.length - 1.0001, Math.max(0, t) * (line.length - 1)),
    i = Math.floor(k)
  const [a, b] = [line[i], line[i + 1]]
  const u = k - i
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
}
export const lineLength = (line: readonly XYZ[]) =>
  line.slice(1).reduce((sum, p, i) => sum + Math.hypot(...p.map((v, j) => v - line[i][j])), 0)
// Leaves on a cane: in tufts with bare wood between them, few by the foot. `facing` is the way
// to the light, or `round` the middle of a pillar that the cane winds about.
export function dress(
  out: Seedling[],
  r: () => number,
  line: readonly XYZ[],
  {
    from = 0.45,
    step = 0.075,
    size = 0.75,
    foot = false,
    facing = new Vector3(0, 0, 1),
    round,
  }: {
    from?: number
    step?: number
    size?: number
    foot?: boolean
    facing?: Vector3
    round?: readonly [x: number, z: number]
  } = {},
) {
  const long = lineLength(line),
    n = Math.round(long / step),
    phase = 6.3 * r()
  for (let i = 0; i < n; i++) {
    const t = (i + r()) / n
    const bare = foot ? Math.max(0, 1 - t / from) : 0
    const tuft = 0.5 + 0.5 * Math.sin(phase + 11 * t * long)
    if (r() < bare * 1.15 || r() > 0.42 + 0.7 * tuft) continue
    const [x, y, z] = onLine(line, t)
    const side = new Vector3(r() - 0.5, 0.15 + 0.6 * r(), r() - 0.5)
      .multiplyScalar(1.7)
      .addScaledVector(
        round ? new Vector3(x - round[0], 0, z - round[1]).normalize() : facing,
        (round ? 1.2 : 0.3) * r(),
      )
    const tilt = side.normalize()
    out.push({
      x: x + 0.01 * tilt.x,
      y,
      z: z + 0.01 * tilt.z,
      size: size * (0.65 + 0.65 * r()),
      height: size * (0.6 + 0.7 * r()),
      turn: 6.3 * r(),
      tilt,
      shade: 0.25 * r(),
    })
  }
}
