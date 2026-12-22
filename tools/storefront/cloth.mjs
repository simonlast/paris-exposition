// A small position-based cloth solver for display goods. Runs offline, so
// each fold in a window is the result of weight, stretch and contact.
import { Vector3 } from 'three'

export const V = (x, y, z) => new Vector3(x, y, z)

// Signed push-out for each support. Positions are changed in place.
export const floor =
  (y, r = 0.004) =>
  (p, q) => {
    if (p.y < y + r) {
      p.y = y + r
      // Rough baize holds what lands on it.
      q.x += (p.x - q.x) * 0.6
      q.z += (p.z - q.z) * 0.6
    }
  }
export const plane = (n, d) => (p) => {
  const s = p.dot(n) - d
  if (s < 0) p.addScaledVector(n, -s)
}
export function ellipsoid(c, r, skin = 0.006) {
  const u = new Vector3()
  return (p, q) => {
    u.subVectors(p, c).divide(r)
    const l = u.length()
    if (l > 1 + skin / r.x || l === 0) return
    p.copy(c).addScaledVector(u.multiplyScalar((1 + skin / r.x) / l).multiply(r), 1)
    q.lerp(p, 0.35)
  }
}
export function block(c, half, yaw = 0, skin = 0.006) {
  const s = Math.sin(yaw),
    k = Math.cos(yaw)
  return (p, q) => {
    const x = p.x - c.x,
      z = p.z - c.z
    const u = [k * x - s * z, p.y - c.y, s * x + k * z]
    const h = [half.x + skin, half.y + skin, half.z + skin]
    let axis = 0,
      gap = Infinity
    for (let i = 0; i < 3; i++) {
      const g = h[i] - Math.abs(u[i])
      if (g <= 0) return
      if (g < gap) {
        gap = g
        axis = i
      }
    }
    u[axis] = Math.sign(u[axis] || 1) * h[axis]
    p.set(c.x + k * u[0] + s * u[2], c.y + u[1], c.z - s * u[0] + k * u[2])
    q.lerp(p, 0.4)
  }
}

export function drape({
  nx,
  ny,
  at,
  rest,
  pins = [],
  closed = false,
  solids,
  steps = 420,
  bend = 0.12,
  wind,
}) {
  const w = closed ? nx : nx + 1
  const p = [],
    hold = new Map()
  for (let j = 0; j <= ny; j++) for (let i = 0; i < w; i++) p.push(at(i / nx, j / ny, i, j))
  const id = (i, j) => j * w + (closed ? (i + nx) % nx : i)
  for (const [i, j, target] of pins) hold.set(id(i, j), target ?? p[id(i, j)].clone())
  const links = []
  const link = (a, b, stiff) => links.push([a, b, rest ? rest(a, b, w) : p[a].distanceTo(p[b]), stiff])
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i < w; i++) {
      const right = closed || i < nx,
        far = closed || i < nx - 1
      if (right) link(id(i, j), id(i + 1, j), 1)
      if (j < ny) link(id(i, j), id(i, j + 1), 1)
      if (right && j < ny) {
        link(id(i, j), id(i + 1, j + 1), 0.35)
        link(id(i + 1, j), id(i, j + 1), 0.35)
      }
      if (far) link(id(i, j), id(i + 2, j), bend)
      if (j < ny - 1) link(id(i, j), id(i, j + 2), bend)
    }
  // Plain arrays, because this runs many millions of times.
  const n = p.length,
    P = new Float64Array(3 * n),
    Q = new Float64Array(3 * n),
    held = new Uint8Array(n)
  p.forEach((v, k) => v.toArray(P, 3 * k))
  Q.set(P)
  for (const k of hold.keys()) held[k] = 1
  const ends = new Uint32Array(2 * links.length),
    length = new Float64Array(links.length),
    pull = new Float64Array(links.length)
  let count = 0
  for (const [a, b, l, stiff] of links) {
    if (held[a] && held[b]) continue
    ends[2 * count] = a
    ends[2 * count + 1] = b
    length[count] = l
    pull[count++] = stiff
  }
  const d = new Vector3(),
    at3 = new Vector3(),
    was = new Vector3()
  for (let s = 0; s < steps; s++) {
    for (let k = 0; k < n; k++) {
      if (held[k]) continue
      const i = 3 * k
      d.set(P[i] - Q[i], P[i + 1] - Q[i + 1], P[i + 2] - Q[i + 2])
        .multiplyScalar(0.965)
        .clampLength(0, 0.02)
      if (wind) at3.copy(wind(k % w, Math.floor(k / w), s))
      Q[i] = P[i]
      Q[i + 1] = P[i + 1]
      Q[i + 2] = P[i + 2]
      P[i] += d.x
      P[i + 1] += d.y
      P[i + 1] -= 9.81 * 0.008 ** 2
      P[i + 2] += d.z
      if (wind) for (let a = 0; a < 3; a++) P[i + a] += at3.getComponent(a)
    }
    const ramp = Math.min(1, s / (steps * 0.35))
    for (let r = 0; r < 24; r++) {
      for (let c = 0; c < count; c++) {
        const a = ends[2 * c],
          b = ends[2 * c + 1],
          i = 3 * a,
          j = 3 * b
        const x = P[j] - P[i],
          y = P[j + 1] - P[i + 1],
          z = P[j + 2] - P[i + 2]
        const m = Math.sqrt(x * x + y * y + z * z) || 1e-9,
          l = length[c]
        const fa = held[a] ? 0 : 1,
          fb = held[b] ? 0 : 1
        // Cloth resists stretch far more than it resists closing up.
        const k = (((m - l) / m) * pull[c] * (m < l ? 0.55 : 1)) / (fa + fb)
        if (fa) {
          P[i] += x * k
          P[i + 1] += y * k
          P[i + 2] += z * k
        }
        if (fb) {
          P[j] -= x * k
          P[j + 1] -= y * k
          P[j + 2] -= z * k
        }
      }
      if (r % 3 === 2)
        for (let k = 0; k < n; k++) {
          if (held[k]) continue
          at3.fromArray(P, 3 * k)
          was.fromArray(Q, 3 * k)
          for (const f of solids) f(at3, was)
          at3.toArray(P, 3 * k)
          was.toArray(Q, 3 * k)
        }
    }
    for (const [k, t] of hold) {
      at3
        .fromArray(P, 3 * k)
        .lerp(t, ramp)
        .toArray(P, 3 * k)
      at3.toArray(Q, 3 * k)
    }
  }
  p.forEach((v, k) => v.fromArray(P, 3 * k))
  return { p, nx, ny, w, closed, id }
}
