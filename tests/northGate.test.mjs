import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { OBB } from 'three/addons/math/OBB.js'
import { northGate } from '../src/places/quays/northGate.ts'
import { closeCity } from '../src/kit/kit.ts'

const group = new T.Group()
northGate(group)
const [grille] = group.children
group.updateMatrixWorld()

test('Rol 751 · bars on the left leaf, clear passage on the right and five shells on the head', () => {
  const ray = new T.Raycaster()
  ray.layers.set(closeCity)
  function iron(x, y) {
    ray.set(new T.Vector3(x, y, 0), new T.Vector3(0, 0, -1))
    return ray.intersectObject(grille).some(({ distance }) => Math.abs(distance - 1.3) < 0.07)
  }
  for (const x of [-1.3, -1.04, -0.81, -0.55, -0.28]) {
    assert.ok(iron(x, 1.56) && !iron(x + 0.09, 1.56))
    for (const y of [0.1, 0.8, 1.56, 2.2, 2.65]) assert.ok(!iron(-x, y))
  }
  for (const [x, y] of [
    [0, 4.24],
    [0.62, 4.02],
    [1.035, 3.21],
  ]) {
    assert.ok(iron(x, y) && iron(-x, y))
  }
})

test('North grille · all straps connected, outward faces, one draw', () => {
  assert.ok(group.children.length === 1 && grille.isInstancedMesh)
  const { index, attributes } = grille.geometry
  assert.ok((index.count * grille.count) / 3 <= 3800)
  const boxes = []
  for (let i = 0; i < grille.count; i++) {
    const m = new T.Matrix4()
    grille.getMatrixAt(i, m)
    assert.ok(m.determinant() > 0)
    const normalMatrix = new T.Matrix3().getNormalMatrix(m)
    for (let k = 0; k < index.count; k += 3) {
      const [a, b, c] = [0, 1, 2].map((j) =>
        new T.Vector3().fromBufferAttribute(attributes.position, index.getX(k + j)).applyMatrix4(m),
      )
      const normal = new T.Vector3()
        .fromBufferAttribute(attributes.normal, index.getX(k))
        .applyNormalMatrix(normalMatrix)
      assert.ok(b.sub(a).cross(c.sub(a)).normalize().dot(normal) > 0.999)
    }
    boxes.push(
      new OBB().fromBox3(new T.Box3().setFromBufferAttribute(attributes.position)).applyMatrix4(m),
    )
  }
  // A single connected grille can still have long rods attached at only one end.
  for (const b of boxes) {
    if (b.halfSize.x > 0.6 && b.center.x > -1.4 && b.center.x < -0.12 && b.center.y > 1) {
      const neighbours = boxes.filter((o) => b !== o && b.intersectsOBB(o))
      assert.ok(
        neighbours.some((o) => o.center.y < b.center.y) &&
          neighbours.some((o) => o.center.y > b.center.y),
      )
    }
  }
  const seen = new Set([boxes[0]])
  for (const box of seen) {
    for (const b of boxes) if (!seen.has(b) && box.intersectsOBB(b)) seen.add(b)
  }
  assert.equal(seen.size, boxes.length)
})
