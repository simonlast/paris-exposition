import assert from 'node:assert/strict'
import * as T from 'three'

// The first continuous wood run is the central shaft. Stop at the next
// branch's UV reset, or at a spray. Keep just its indexed faces.
function shaft(mesh, i) {
  const matrix = new T.Matrix4()
  mesh.getMatrixAt(i, matrix)
  const {
    attributes: { position, uv },
    index,
  } = mesh.geometry
  const points = []
  for (let j = 0; j < position.count; j++) {
    if (uv.getY(j) > 0.5 || (j && uv.getY(j) < uv.getY(j - 1))) break
    points.push(new T.Vector3().fromBufferAttribute(position, j).applyMatrix4(matrix))
  }
  const faces = []
  for (let t = 0; t < index.count; t += 3) {
    const face = [0, 1, 2].map((k) => points[index.getX(t + k)])
    if (face.includes(undefined)) break
    faces.push(face)
  }
  assert.ok(faces.length)
  return { points, faces, center: new T.Vector3().setFromMatrixPosition(matrix) }
}

export function checkStandardSeats(scene) {
  const feet = []
  for (const [name, count] of [
    ['Britain', 11],
    ['Pomone', 2],
  ]) {
    const stocks = scene.getObjectByName(name + ' · standard stems')
    assert.equal(stocks.count, count)
    for (let i = 0; i < count; i++) {
      const stem = shaft(stocks, i),
        head = stocks.userData.heads[i],
        tip = stem.points.at(-1)
      // The cut end of the stock hides inside the clipped head.
      const lift = tip.y - (head.top - head.height)
      assert.ok(lift > 0.05 && lift < 0.35 * head.height, 'Bare stock ' + lift)
      assert.ok(Math.hypot(head.x - tip.x, head.z - tip.z) < 0.05)
      feet.push(stem.center.clone().setY(stem.points[0].y))
    }
  }
  // Check the actual thin soil caps in the district, separately from pot walls.
  const matrix = new T.Matrix4(),
    pending = new Set(feet)
  for (const mesh of scene.children) {
    if (!mesh.isInstancedMesh || !['BoxGeometry', 'CylinderGeometry'].includes(mesh.geometry.type))
      continue
    for (let k = 0; k < mesh.count; k++) {
      mesh.getMatrixAt(k, matrix)
      const m = matrix.elements
      if (m[5] < 0.007 || m[5] > 0.032 || Math.hypot(m[0], m[2]) < 0.3) continue
      const p = new T.Vector3().setFromMatrixPosition(matrix)
      for (const f of pending)
        if (Math.hypot(f.x - p.x, f.z - p.z) < 0.002 && f.y >= p.y - m[5] / 2 - 0.0001 && f.y < p.y)
          pending.delete(f)
    }
  }
  assert.equal(pending.size, 0, 'Unseated stocks ' + [...pending].map((p) => p.toArray()).join(' / '))
}
