import type { Finish, Form } from '../cours/form.ts'
import { noise } from '../../geometry/numbers.ts'

// Weather on a finished form: its large faces are cut into pieces of about `size` metres, and
// every corner takes its own tone from `tone`, 1 for the colour it had, or one for each of
// red, green and blue.
export function wear(
  f: Form,
  finish: Finish,
  size: number,
  tone: (x: number, y: number, z: number, up: number) => number | readonly number[],
) {
  const part = f.parts.get(finish)
  if (!part) return
  const out = { p: [] as number[], n: [] as number[], uv: [] as number[], c: [] as number[] }
  // One corner: place, normal, chart and colour in a row.
  type Corner = number[]
  const corner = (i: number): Corner => [
    ...part.p.subarray(3 * i, 3 * i + 3),
    ...part.n.subarray(3 * i, 3 * i + 3),
    ...part.uv.subarray(2 * i, 2 * i + 2),
    ...part.c.subarray(3 * i, 3 * i + 3),
  ]
  const put = (q: Corner) => {
    const k = tone(q[0], q[1], q[2], q[4])
    out.p.push(q[0], q[1], q[2])
    out.n.push(q[3], q[4], q[5])
    out.uv.push(q[6], q[7])
    if (typeof k !== 'number') return void out.c.push(q[8] * k[0], q[9] * k[1], q[10] * k[2])
    // Dirt is a little warm.
    out.c.push(q[8] * k ** 0.94, q[9] * k, q[10] * k ** 1.1)
  }
  const long = (a: Corner, b: Corner) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  const cut = (a: Corner, b: Corner, c: Corner): void => {
    const [u, v, w] = [long(a, b), long(b, c), long(c, a)]
    const most = Math.max(u, v, w)
    // Slivers and small pieces stay whole.
    if (most <= size || most * Math.min(u, v, w) < size * size * 0.12) return [a, b, c].forEach(put)
    const half = (p: Corner, q: Corner) => p.map((s, i) => (s + q[i]) / 2)
    if (most === u) {
      const m = half(a, b)
      cut(a, m, c)
      cut(m, b, c)
    } else if (most === v) {
      const m = half(b, c)
      cut(a, b, m)
      cut(a, m, c)
    } else {
      const m = half(c, a)
      cut(a, b, m)
      cut(m, b, c)
    }
  }
  for (let i = 0; i < part.count; i += 3) cut(corner(i), corner(i + 1), corner(i + 2))
  part.count = part.room = out.p.length / 3
  part.p = new Float32Array(out.p)
  part.n = new Float32Array(out.n)
  part.uv = new Float32Array(out.uv)
  part.c = new Float32Array(out.c)
}

// Rain on white plaster: soft blotches, runs below each of `ledges`, and dirt near the floor.
export const rain =
  (seed: number, ledges: readonly number[], floor = 0) =>
  (x: number, y: number, z: number, up: number) => {
    const u = x + z * 0.6 + seed * 31.7
    const blotch = noise(u * 0.7, y * 0.55 + seed) * 0.55 + noise(u * 2.1 + 7, y * 1.6) * 0.45
    let runs = 0
    for (const top of ledges) if (y < top + 0.02) runs = Math.max(runs, Math.exp((y - top) / 0.9))
    runs *= noise(u * 5.3 + 11, y * 0.25) ** 2.2
    const foot = Math.exp((floor - y) / 0.35) * (0.4 + 0.6 * noise(u * 1.9, 3))
    // Soot lies on what faces the sky.
    return (
      1.09 -
      0.27 * blotch -
      0.55 * runs -
      0.24 * Math.min(1, foot) -
      (up > 0.5 ? 0.12 * noise(u * 1.3, z * 2 + 5) : 0)
    )
  }
