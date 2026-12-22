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
    q = [],
    hold = new Map()
  for (let j = 0; j <= ny; j++) for (let i = 0; i < w; i++) p.push(at(i / nx, j / ny, i, j))
  for (const v of p) q.push(v.clone())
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
  const d = new Vector3(),
    prior = new Vector3()
  for (let s = 0; s < steps; s++) {
    for (let k = 0; k < p.length; k++) {
      if (hold.has(k)) continue
      prior.copy(p[k])
      d.subVectors(p[k], q[k]).multiplyScalar(0.965).clampLength(0, 0.02)
      p[k].add(d)
      p[k].y -= 9.81 * 0.008 ** 2
      if (wind) p[k].add(wind(k % w, Math.floor(k / w), s))
      q[k].copy(prior)
    }
    const ramp = Math.min(1, s / (steps * 0.35))
    for (let n = 0; n < 24; n++) {
      for (const [a, b, l, stiff] of links) {
        d.subVectors(p[b], p[a])
        const m = d.length() || 1e-9
        const fa = hold.has(a) ? 0 : 1,
          fb = hold.has(b) ? 0 : 1
        if (!fa && !fb) continue
        // Cloth resists stretch far more than it resists closing up.
        d.multiplyScalar((((m - l) / m) * stiff * (m < l ? 0.55 : 1)) / (fa + fb))
        if (fa) p[a].add(d)
        if (fb) p[b].sub(d)
      }
      if (n % 3 === 2)
        for (let k = 0; k < p.length; k++) if (!hold.has(k)) for (const f of solids) f(p[k], q[k])
    }
    for (const [k, t] of hold) {
      p[k].lerp(t, ramp)
      q[k].copy(p[k])
    }
  }
  return { p, nx, ny, w, closed, id }
}
