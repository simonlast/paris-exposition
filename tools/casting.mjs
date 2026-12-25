// Offline independent edge collapses in world metres. Never collapse
// across a shared seam, an open rim into the interior, or two edges
// belonging to one face. Retain the input winding and vertex colours.
import * as T from 'three'
import assert from 'node:assert/strict'
import { bridgePoint } from '../src/archive/surveys/bridgeSurvey.ts'

export function compileWeb(g, scale) {
  const p = g.attributes.position
  const input = g.index.array
  const limit = 0.009,
    minimum = 0.87
  const pos = Array.from({ length: p.count }, (_, i) => {
    const { x, z } = bridgePoint(p.getX(i) * scale, p.getZ(i))
    return new T.Vector3(x, p.getY(i), z)
  })
  const byPoint = new Map(),
    locked = new Uint8Array(p.count)
  for (const [i, v] of pos.entries()) {
    const key = v.toArray().join(',')
    if (byPoint.has(key)) locked[i] = locked[byPoint.get(key)] = 1
    byPoint.set(key, i)
  }

  const faces = Array.from({ length: p.count }, () => [])
  const edge = Array.from({ length: p.count }, () => new Map())
  const candidates = []
  for (let j = 0; j < input.length; j += 3) {
    const t = [input[j], input[j + 1], input[j + 2]]
    for (const i of t) {
      faces[i].push(t)
      for (const k of t) if (i !== k) edge[i].set(k, 1 + (edge[i].get(k) || 0))
    }
  }
  const boundary = edge.map((n) => [...n.values()].some((x) => x === 1))
  const q = new T.Vector3(),
    r = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3()
  const tri = (t) => new T.Triangle(pos[t[0]], pos[t[1]], pos[t[2]])
  const dist = (p, tris) =>
    Math.sqrt(Math.min(...tris.map((t) => t.closestPointToPoint(p, q).distanceToSquared(p))))
  // Test the triangles on both sides of the edit, including points in
  // the interior. The result is a sampled distance, not a surface bound.
  function score(i, k, n) {
    if (n > 2 || (boundary[i] && n !== 1)) return
    let common = 0
    for (const j of edge[i].keys()) if (edge[k].has(j)) common++
    if (common !== n || faces[i].length <= n) return
    const old = faces[i].map(tri)
    const next = []
    for (let j = 0; j < old.length; j++) {
      const t = faces[i][j]
      if (t.includes(k)) continue
      const f = tri(t.map((x) => (x === i ? k : x)))
      if (f.getNormal(a).dot(old[j].getNormal(b)) < minimum) return
      next.push(f)
    }
    let cost = dist(pos[i], next)
    if (cost > limit) return
    for (const j of edge[i].keys()) {
      cost = Math.max(cost, dist(r.lerpVectors(pos[i], pos[j], 0.5), next))
      if (j !== k) cost = Math.max(cost, dist(r.lerpVectors(pos[k], pos[j], 0.5), old))
      if (cost > limit) return
    }
    for (const t of next) cost = Math.max(cost, dist(t.getMidpoint(r), old))
    for (const t of old) cost = Math.max(cost, dist(t.getMidpoint(r), next))
    if (cost <= limit) candidates.push({ i, k, cost, n })
  }
  for (let i = 0; i < p.count; i++)
    if (!locked[i]) {
      for (const [k, n] of edge[i]) score(i, k, n)
    }
  // Two removed vertices can share a surviving neighbour. Accumulate
  // the effect of every edit on its area-weighted shading normal.
  const axis = pos.map(() => new T.Vector3())
  const oriented = (t) =>
    new T.Vector3().subVectors(pos[t[1]], pos[t[0]]).cross(b.subVectors(pos[t[2]], pos[t[0]]))
  for (let i = 0; i < faces.length; i++) for (const t of faces[i]) axis[i].add(oriented(t))
  const original = axis.map((v) => v.clone().normalize())
  function update(i, k) {
    const next = new Map([...edge[i].keys()].map((x) => [x, axis[x].clone()]))
    for (const t of faces[i]) {
      const old = oriented(t)
      for (const j of t) if (j !== i) next.get(j).sub(old)
      if (t.includes(k)) continue
      const f = t.map((j) => (j === i ? k : j))
      const v = oriented(f)
      for (const j of f) next.get(j).add(v)
    }
    for (const [j, v] of next) if (v.dot(original[j]) <= v.length() * 0.936) return false
    for (const [j, v] of next) axis[j] = v
    return true
  }
  const picked = new Int32Array(p.count).fill(-1)
  const errors = []
  let count = 0
  for (const { i, k, cost, n } of candidates.sort((a, b) => a.cost - b.cost)) {
    if (locked[i]) continue
    if (!update(i, k)) continue
    picked[i] = k
    locked[i] = 1
    for (const j of edge[i].keys()) locked[j] = 1
    count += n
    errors.push(cost)
    if (input.length / 3 - count <= 103975) break
  }

  const triangles = input.length / 3 - count
  assert.ok(triangles < 104000, 'Web cannot be reduced within surface tolerance')
  console.log(
    'Web',
    input.length / 3,
    'to',
    triangles,
    'triangles. Largest local sample in mm',
    1000 * (errors.at(-1) ?? 0),
  )
  const mask = Buffer.alloc(Math.ceil(p.count / 8))
  const offsets = []
  for (let i = 0; i < p.count; i++) {
    if (picked[i] < 0) mask[i >> 3] |= 1 << (i & 7)
    else {
      assert.ok(picked[picked[i]] < 0 && Math.abs(picked[i] - i) < 32768)
      offsets.push(picked[i] - i, (picked[i] - i) >> 8)
    }
  }
  return {
    vertices: p.count,
    triangles,
    mask: mask.toString('base64'),
    targets: Buffer.from(offsets).toString('base64'),
  }
}
