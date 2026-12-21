import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { flush } from '../src/kit.ts'
import { pomoneGarden } from '../src/pomoneGarden.ts'
import {
  maitriseArcade as a,
  endFixtures as fixtures,
  southSeats,
  groundHeight,
  walkable,
} from '../src/model.ts'

test('A45572S gallery cases meet the wall and the four freestanding pieces bear on the landing', () => {
  const scene = new T.Scene(),
    stone = new T.MeshStandardMaterial(),
    matrix = new T.Matrix4()
  pomoneGarden(scene, new T.Texture(), stone, new T.Texture())
  flush(scene, stone)
  const boxes = []
  for (const mesh of scene.children) {
    if (!mesh.isInstancedMesh || !['BoxGeometry', 'CylinderGeometry'].includes(mesh.geometry.type))
      continue
    mesh.geometry.computeBoundingBox()
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const [x, , z] = matrix.elements.slice(12)
      if (x >= 45 && z > 210 && z < 231)
        boxes.push({ x, z, box: mesh.geometry.boundingBox.clone().applyMatrix4(matrix) })
    }
  }
  for (const [x, z] of [...southSeats, [fixtures.board.x, fixtures.board.z]]) {
    const y = groundHeight(x, z)
    const legs = boxes.filter((p) => Math.hypot(p.x - x, p.z - z) < 0.39 && p.box.min.y <= y + 0.0001)
    assert.equal(legs.length, 4)
    assert.ok(legs.every((p) => p.box.min.y >= y - 0.01))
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
  assert.ok(top > 3.8 && !walkable(x, z))
  for (const i of [3, 4, 5]) {
    const u = a.first + (i - 0.5) * a.pitch + fixtures.offset
    // Body and two brackets reach the recessed backing between the mullions.
    const at = (x, y, z) => boxes.some((p) => p.box.containsPoint(new T.Vector3(x, y, z)))
    for (const dz of [-0.4, 0.4]) {
      for (let j = 0; j <= 60; j++)
        assert.ok(at(a.x + a.recess - 0.6 + 0.01 * j, 2.42, u + dz), 'Unsupported wall case')
    }
    assert.ok(!walkable(a.x + a.recess - fixtures.depth, u))
  }
})
