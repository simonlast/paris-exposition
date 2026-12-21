import * as T from 'three'
import assert from 'node:assert/strict'

// The stem top is open. Its axis can touch the cup while the petals
// float above the rim. Test the actual surfaces, including nearby heads.
export function checkBloomContacts(stems, flowers) {
  const ray = new T.Ray(),
    point = new T.Vector3(),
    m = new T.Matrix4()
  function parts(mesh) {
    const {
      index,
      attributes: { position },
    } = mesh.geometry
    return Array.from({ length: mesh.count }, (_, i) => {
      mesh.getMatrixAt(i, m)
      m.premultiply(mesh.matrixWorld)
      const vertices = Array.from({ length: position.count }, (_, k) =>
        new T.Vector3().fromBufferAttribute(position, k).applyMatrix4(m),
      )
      const faces = Array.from({ length: index.count / 3 }, (_, k) =>
        [0, 1, 2].map((j) => vertices[index.getX(3 * k + j)]),
      )
      const tip = mesh === stems ? new T.Vector3(0, 0.5, 0).applyMatrix4(m) : vertices[0]
      return { stem: mesh === stems, tip, faces, box: new T.Box3().setFromPoints(vertices) }
    })
  }
  function cuts(edges, faces) {
    for (const tri of edges)
      for (let j = 0; j < 3; j++) {
        const p = tri[j],
          q = tri[(j + 1) % 3]
        ray.origin.copy(p)
        ray.direction.subVectors(q, p).normalize()
        for (const [a, b, c] of faces) {
          if (!ray.intersectTriangle(a, b, c, false, point)) continue
          if (p.distanceTo(point) > 1e-6 && p.distanceTo(point) < p.distanceTo(q) - 1e-6) return true
        }
      }
    return false
  }
  const stalks = parts(stems),
    heads = parts(flowers)
  for (const [i, h] of heads.entries()) {
    let seated = false
    for (const b of [...stalks, ...heads.slice(0, i)]) {
      if (!h.box.intersectsBox(b.box)) continue
      if (cuts(h.faces, b.faces) || cuts(b.faces, h.faces)) {
        assert.ok(
          b.stem && b.tip.distanceTo(h.tip) < 0.0001,
          'Neighbour intersects flower at ' + h.tip.toArray(),
        )
        seated = true
      }
    }
    assert.ok(seated, 'Flower clear of actual stalk rim at ' + h.tip.toArray())
  }
}
