import assert from 'node:assert/strict'
import { Matrix4, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'

// The full bays and returned bay reuse these two local meshes.
// Group by shared vertices so changing the course count or the bead
// section leaves the check independent of the author's index ranges.
export function checkGalleryContacts(g) {
  const p = g.attributes.position,
    ids = g.index.array
  const parent = Int32Array.from({ length: p.count }, (_, i) => i)
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])))
  for (let i = 0; i < ids.length; i += 3) {
    const a = find(ids[i])
    parent[find(ids[i + 1])] = a
    parent[find(ids[i + 2])] = a
  }
  const groups = new Map()
  for (const i of new Set(ids)) {
    const k = find(i)
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k).push(new Vector3().fromBufferAttribute(p, i))
  }
  const detail = new Set(),
    ribbons = new Set(),
    supported = new Set()
  for (const [k, points] of groups) {
    if (!points.every((v) => v.y > 4.3)) continue
    // A full ribbon rises through the tie and beyond it. The
    // separate field wires end below the faces of the bosses.
    const yy = points.map((v) => v.y)
    if (Math.max(...yy) - Math.min(...yy) > 0.25 && points.some((v) => v.z > 0.3451)) {
      ribbons.add(k)
      continue
    }
    if (points.some((v) => v.z > 0.3451)) {
      detail.add(k)
      // A partially cropped bead may already bear directly on the
      // continuous back plate or on the projecting tie itself.
      if (points.some(({ y, z }) => z <= 0.336 || (y >= 4.751 && y <= 4.984 && z <= 0.406)))
        supported.add(k)
    }
  }
  // Other beads must directly intersect a ribbon. Contact with
  // a neighbouring loose bead alone cannot count as a joint.
  const bvh = new MeshBVH(g, { indirect: true })
  bvh.bvhcast(bvh, new Matrix4(), {
    intersectsTriangles(a, b, i, j) {
      const s = find(ids[3 * i]),
        t = find(ids[3 * j])
      if (detail.has(s) && !supported.has(s) && ribbons.has(t) && a.intersectsTriangle(b))
        supported.add(s)
      return false
    },
  })
  assert.ok(detail.size > 30 && ribbons.size >= 2, 'missing gallery relief')
  for (const k of detail) {
    const where = groups
      .get(k)[0]
      .toArray()
      .map((v) => v.toFixed(3))
    assert.ok(supported.has(k), 'unseated gallery detail at ' + where)
  }
  // A complete boss has six faces sharing one centre. Identify them
  // from topology after culling, independently of the generator.
  const valence = new Uint8Array(p.count)
  for (const i of ids) valence[i]++
  let bosses = 0
  for (const i of new Set(ids)) {
    const k = find(i)
    if (valence[i] === 6 && detail.has(k) && groups.get(k).length === 7) bosses++
  }
  return bosses
}
