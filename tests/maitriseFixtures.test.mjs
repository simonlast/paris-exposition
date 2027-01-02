import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { flush } from '../src/kit/kit.ts'
import { pomoneGarden } from '../src/places/pomone/pomoneGarden.ts'
import { endFixtures as fixtures, southSeats, groundHeight, walkable } from '../src/world/model.ts'

test('A45572S · the chairs bear on the landing and the post on the ground', () => {
  const scene = new T.Scene(),
    stone = new T.MeshStandardMaterial(),
    matrix = new T.Matrix4()
  pomoneGarden(scene, stone, { map: new T.Texture(), relief: new T.Texture() })
  flush(scene, stone)
  const boxes = []
  for (const mesh of scene.children) {
    if (!mesh.isInstancedMesh || !['BoxGeometry', 'CylinderGeometry'].includes(mesh.geometry.type))
      continue
    mesh.geometry.computeBoundingBox()
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const [x, , z] = matrix.elements.slice(12)
      if (x >= 45 && z > 210 && z < 239)
        boxes.push({ x, z, box: mesh.geometry.boundingBox.clone().applyMatrix4(matrix) })
    }
  }
  // The folding chairs are drawn whole, with their feet at the origin.
  const chairs = scene.children.filter(
    (m) => m.isInstancedMesh && m.castShadow && m.geometry.type === 'BufferGeometry',
  )
  for (const [x, z] of southSeats) {
    const on = chairs.flatMap((mesh) => {
      mesh.geometry.computeBoundingBox()
      return Array.from({ length: mesh.count }, (_, i) => {
        mesh.getMatrixAt(i, matrix)
        return { at: matrix.elements.slice(12, 15), box: mesh.geometry.boundingBox }
      }).filter(({ at }) => Math.hypot(at[0] - x, at[2] - z) < 1e-3)
    })
    assert.equal(on.length, 1)
    assert.ok(Math.abs(on[0].at[1] - groundHeight(x, z)) < 1e-6)
    assert.ok(Math.abs(on[0].box.min.y) < 0.01)
    assert.ok(!walkable(x, z))
  }
  const { x, z } = fixtures.post
  const post = boxes
    .filter((p) => Math.hypot(p.x - x, p.z - z) < 0.01)
    .sort((u, v) => u.box.min.y - v.box.min.y)
  let top = groundHeight(x, z)
  for (const { box } of post) {
    assert.ok(box.min.y <= top + 0.0001, 'Break in striped post')
    top = Math.max(top, box.max.y)
  }
  assert.ok(top > 5 && !walkable(x, z))
})
