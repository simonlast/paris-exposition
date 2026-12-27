import { Vector3 } from 'three'
import type { Form, XYZ } from '../cours/form.ts'

// Single slates over any flat piece of roof. The outline may be concave, as where a
// dormer or a valley cuts into the slope. Every slate is a thin leaf that lifts at its
// tail, and those along an edge are cut to the outline.
type Flat = [number, number]
export interface Slating {
  gauge?: number
  width?: number
  colours: number[]
  // Colour of the boards seen from below, or none for a roof over a closed room.
  under?: number
  lift?: number
  // Beaver-tail tiles with a round foot, and the clay or slate seen in the joints.
  round?: boolean
  bed?: number
}

// The part of an outline inside an upright rectangle.
function cut(line: Flat[], l: number, b: number, r: number, t: number) {
  const sides: [number, number, number][] = [
    [0, l, 1],
    [0, r, -1],
    [1, b, 1],
    [1, t, -1],
  ]
  for (const [axis, value, sense] of sides) {
    const next: Flat[] = []
    for (let i = 0; i < line.length; i++) {
      const [p, q] = [line[i], line[(i + 1) % line.length]]
      const [dp, dq] = [(p[axis] - value) * sense, (q[axis] - value) * sense]
      if (dp >= 0) next.push(p)
      if (dp * dq < 0) {
        const k = dp / (dp - dq)
        next.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k])
      }
    }
    line = next
    if (line.length < 3) return []
  }
  return line
}
const inside = (line: Flat[], x: number, y: number) => {
  let odd = false
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [a, b] = [line[i], line[j]]
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) odd = !odd
  }
  return odd
}

export function slates(
  f: Form,
  outline: XYZ[],
  { gauge = 0.122, width = 0.18, colours, under, lift = 0.013, round, bed: joint = 0x3b4046 }: Slating,
) {
  // Normal of the slope, always the side that sees the sky.
  const n = new Vector3()
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length]
    n.x += (a[1] - b[1]) * (a[2] + b[2])
    n.y += (a[2] - b[2]) * (a[0] + b[0])
    n.z += (a[0] - b[0]) * (a[1] + b[1])
  })
  n.normalize()
  if (n.y < 0) n.negate()
  const along = new Vector3(0, 1, 0).cross(n).normalize(),
    up = n.clone().cross(along)
  const origin = new Vector3(...outline[0]),
    v = new Vector3()
  const line = outline.map((p): Flat => {
    v.set(...p).sub(origin)
    return [v.dot(along), v.dot(up)]
  })
  const place = ([a, b]: Flat, h: number): XYZ => {
    v.copy(origin).addScaledVector(along, a).addScaledVector(up, b).addScaledVector(n, h)
    return [v.x, v.y, v.z]
  }
  // A dark bed under the joints, and boards beneath.
  const bed = (h: number, back: boolean) => {
    const flat = line.map((p) => [...p])
    const turned = flat.map(([a, b]) => place([a, b], h))
    fill(f, line, turned, back)
  }
  f.use('stone', joint)
  bed(0, false)
  if (under !== undefined) {
    f.use('wood', under)
    bed(-0.035, true)
  }
  const [low, high] = [Math.min(...line.map((p) => p[1])), Math.max(...line.map((p) => p[1]))]
  const [left, right] = [Math.min(...line.map((p) => p[0])), Math.max(...line.map((p) => p[0]))]
  const g = 0.0018
  // Matt as stone: a glazed finish glares when the sun stands behind the roof.
  f.use('stone')
  for (let row = 0; low + row * gauge < high - 0.01; row++) {
    const s = low + row * gauge
    for (let i = row % 2 ? -0.5 : 0; left + i * width < right; i++) {
      const [l, r] = [left + i * width + g, left + (i + 1) * width - g]
      const tail = s - 0.005 * f.random(),
        rise = lift * (0.75 + 0.6 * f.random()),
        head = s + gauge + 0.012
      const corners: Flat[] = round
        ? [
            [l, tail + 0.36 * gauge],
            ...[0.1, 0.3, 0.5, 0.7, 0.9].map((t): Flat => [
              l + (r - l) * t,
              tail + 0.36 * gauge * (1 - Math.sin(Math.PI * t) ** 0.8),
            ]),
            [r, tail + 0.36 * gauge],
            [r, head],
            [l, head],
          ]
        : [
            [l, tail],
            [r, tail],
            [r, head],
            [l, head],
          ]
      const full = corners.map(([a, b]) => inside(line, a, b))
      const height = (b: number) => 0.003 + rise * (1 - (b - tail) / (head - tail))
      f.paint(colours[Math.floor(f.random() * colours.length)], f.vary(0.035))
      const whole = full.every(Boolean),
        piece = whole ? corners : cut(line, l, tail, r, head)
      if (piece.length < 3) continue
      const top = piece.map((p) => place(p, height(p[1])))
      for (let k = 2; k < top.length; k++) f.tri(top[0], top[k - 1], top[k])
      // The tail edge, a hand's breadth of shade over the next course.
      for (let k = 0; k < piece.length; k++) {
        const [p, q] = [piece[k], piece[(k + 1) % piece.length]]
        if (whole && round ? k < 6 : Math.abs(p[1] - tail) + Math.abs(q[1] - tail) < 1e-4)
          f.quad(place(p, 0), place(q, 0), place(q, height(q[1])), place(p, height(p[1])))
      }
    }
  }
}
// Triangles of a concave outline by cutting off ears.
function fill(f: Form, line: Flat[], points: XYZ[], back: boolean) {
  const area = line.reduce((sum, a, i) => {
    const b = line[(i + 1) % line.length]
    return sum + a[0] * b[1] - b[0] * a[1]
  }, 0)
  let ring = line.map((_, i) => i)
  if (area < 0) ring.reverse()
  const turn = (a: Flat, b: Flat, c: Flat) =>
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  while (ring.length > 2) {
    const n = ring.length
    let found = -1
    for (let i = 0; i < n && found < 0; i++) {
      const [a, b, c] = [ring[(i + n - 1) % n], ring[i], ring[(i + 1) % n]]
      if (turn(line[a], line[b], line[c]) <= 1e-9) continue
      if (
        ring.some(
          (k) =>
            k !== a &&
            k !== b &&
            k !== c &&
            turn(line[a], line[b], line[k]) > 0 &&
            turn(line[b], line[c], line[k]) > 0 &&
            turn(line[c], line[a], line[k]) > 0,
        )
      )
        continue
      found = i
    }
    const i = found < 0 ? 0 : found
    const [a, b, c] = [ring[(i + n - 1) % n], ring[i], ring[(i + 1) % n]]
    if (back) f.tri(points[c], points[b], points[a])
    else f.tri(points[a], points[b], points[c])
    ring = ring.filter((_, k) => k !== i)
  }
}
