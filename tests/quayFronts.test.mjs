import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { devambez, duranton, paulRene } from '../src/places/quays/quayFronts.ts'

const cube = new T.BoxGeometry()
const flat = () => new T.MeshBasicMaterial({ side: T.DoubleSide })
const m = { stone: flat(), bronze: flat(), valance: flat() }
function front(build) {
  const parts = []
  build(
    (shape, material, _, x, y, z, w, h, d) => {
      const part = new T.Mesh(shape, material)
      part.position.set(x, y, z)
      part.scale.set(w, h, d)
      part.updateMatrixWorld()
      parts.push(part)
    },
    m,
    cube,
  )
  const ray = new T.Raycaster()
  return {
    parts,
    solid(x, y) {
      ray.set(new T.Vector3(x, y, 1), new T.Vector3(0, 0, -1))
      return ray.intersectObjects(parts, false).length > 0
    },
  }
}

test('The new fronts stay inside their openings', () => {
  for (const build of [devambez, duranton, paulRene]) {
    const box = new T.Box3()
    for (const part of front(build).parts) {
      box.expandByObject(part)
      const n = part.geometry.attributes.normal.array
      assert.ok(n.every(Number.isFinite))
    }
    assert.ok(box.min.x > -1.82 && box.max.x < 1.82, build.name)
    assert.ok(box.min.y > 0.2 && box.max.y < 3.62, build.name)
  }
})

test('Paul-René has cut corners, an open doorway and open lights', () => {
  const { solid } = front(paulRene)
  for (const [x, y] of [
    [-1.6, 3.4],
    [1.7, 3.4],
    [0.11, 3],
    [1, 2.5],
    [-0.4, 1],
    [0.85, 1.5],
  ])
    assert.ok(solid(x, y), [x, y])
  for (const [x, y] of [
    [-0.5, 2.7],
    [0.9, 3.4],
    [-0.4, 2],
    [1.5, 1.4],
  ])
    assert.ok(!solid(x, y), [x, y])
})

test('Devambez keeps its three lights clear between two broad posts', () => {
  const { solid } = front(devambez)
  for (const x of [-0.9, 0.9]) assert.ok(solid(x, 1.5))
  for (const x of [-1.3, 0, 1.4]) assert.ok(!solid(x, 1.5), x)
  assert.ok(solid(0, 2.39) && solid(0, 3.2))
})
