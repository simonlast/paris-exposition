import type { Form } from '../cours/form.ts'

// Wrap a straight front round a drum. x is measured along the wall at the given
// radius and z outwards from it. Every triangle is first cut on upright lines
// `step` apart, so that flat stones follow the curve and neighbours still meet.
export function bend(form: Form, radius: number, step: number) {
  const size = 11
  for (const part of form.parts.values()) {
    const out: number[] = []
    const read = (i: number) => [
      ...part.p.subarray(3 * i, 3 * i + 3),
      ...part.n.subarray(3 * i, 3 * i + 3),
      ...part.uv.subarray(2 * i, 2 * i + 2),
      ...part.c.subarray(3 * i, 3 * i + 3),
    ]
    const mix = (a: number[], b: number[], x: number) => {
      const t = (x - a[0]) / (b[0] - a[0])
      const m = a.map((v, k) => v + (b[k] - v) * t)
      m[0] = x
      return m
    }
    // The part of a polygon on one side of an upright line.
    const cut = (list: number[][], x: number, side: 1 | -1) =>
      list.flatMap((a, i) => {
        const b = list[(i + 1) % list.length]
        const [p, q] = [side * (a[0] - x), side * (b[0] - x)]
        return [...(p >= 0 ? [a] : []), ...(p * q < 0 ? [mix(a, b, x)] : [])]
      })
    for (let i = 0; i < part.count; i += 3) {
      let rest = [read(i), read(i + 1), read(i + 2)]
      const xs = rest.map(([x]) => x)
      const end = Math.max(...xs)
      for (let x = (Math.floor(Math.min(...xs) / step) + 1) * step; rest.length > 2; x += step) {
        const last = x > end - 1e-5
        const piece = last ? rest : cut(rest, x, -1)
        for (let k = 2; k < piece.length; k++) out.push(...piece[0], ...piece[k - 1], ...piece[k])
        if (last) break
        rest = cut(rest, x, 1)
      }
    }
    const count = out.length / size
    const next = {
      count,
      room: count,
      p: new Float32Array(3 * count),
      n: new Float32Array(3 * count),
      uv: new Float32Array(2 * count),
      c: new Float32Array(3 * count),
    }
    for (let i = 0; i < count; i++) {
      const [x, y, z, nx, ny, nz, u, v, r, g, b] = out.slice(i * size, (i + 1) * size)
      const [s, c] = [Math.sin(x / radius), Math.cos(x / radius)]
      next.p.set([(radius + z) * s, y, (radius + z) * c], 3 * i)
      next.n.set([nx * c + nz * s, ny, nz * c - nx * s], 3 * i)
      next.uv.set([u, v], 2 * i)
      next.c.set([r, g, b], 3 * i)
    }
    Object.assign(part, next)
  }
}
