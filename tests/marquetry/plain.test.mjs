// Pages without WebGPU, which only we see: each copy has one level, by its distance.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { grow } from '../../src/marquetry/grown.ts'
import { levelOf, plainly } from '../../src/marquetry/plain.ts'

test('Each copy is drawn once, on the level that its distance asks for, with what belongs to it', () => {
  const scene = new T.Scene()
  const shape = new T.BoxGeometry(1, 1, 1)
  shape.computeBoundingSphere()
  shape.setAttribute('own', new T.InstancedBufferAttribute(Float32Array.of(10, 20, 30), 1))
  const mesh = new T.InstancedMesh(shape, new T.MeshBasicMaterial(), 3)
  const at = [0, 50, 500]
  at.forEach((x, i) => mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(x, 0, 0)))
  scene.add(mesh)
  const follow = plainly(
    scene,
    mesh,
    [0, 1, 10].map((error, k) => ({ error, shape: () => shape, range: [0, 36 - 6 * k] })),
  )
  const all = new T.Frustum()
  for (const plane of all.planes) plane.constant = 1e4
  const drawn = (x, view = all) => {
    follow(new T.Vector3(x, 0, 0), view, (far) => far / 40)
    const m = new T.Matrix4()
    return scene.children
      .filter((one) => one.visible)
      .flatMap((one) =>
        Array.from({ length: one.count }, (_, i) => {
          one.getMatrixAt(i, m)
          return [m.elements[12], one.geometry.attributes.own.getX(i), one.geometry.drawRange.count]
        }),
      )
      .sort((a, b) => a[0] - b[0])
  }
  assert.deepEqual(drawn(0), [
    [0, 10, 36],
    [50, 20, 30],
    [500, 30, 24],
  ])
  assert.deepEqual(drawn(500), [
    [0, 10, 24],
    [50, 20, 24],
    [500, 30, 36],
  ])
  // What is behind the visitor still throws shadows, but as from further off.
  const ahead = all.clone()
  ahead.planes[0].set(new T.Vector3(-1, 0, 0), 25)
  assert.deepEqual(drawn(0, ahead), [
    [0, 10, 36],
    [50, 20, 30],
    [500, 30, 24],
  ])
  ahead.planes[0].constant = -600
  assert.deepEqual(
    drawn(30, ahead).map(([, , count]) => count),
    [30, 30, 24],
  )
})

test('A level is written out whole, however many parts it has', () => {
  const many = 30000
  const balls = Float32Array.from({ length: 4 * many }, (_, i) => (i % 4 === 3 ? 0.1 : (i * 7919) % 997))
  const sizes = { corners: 3, vertices: 3, parts: many, error: 0 }
  const pieces = grow({ balls, levels: [sizes], stride: 16 })
  const about = {
    lists: [{ name: 'position', kind: 'Float32Array', size: 3, normalized: false, half: false }],
    box: [0, 0, 0, 1, 1, 1],
    triangles: many,
  }
  // Each part has its number for a place.
  const write = (_, parts, buffer, corner) => {
    const rows = new Float32Array(buffer)
    parts.forEach((part, k) => {
      for (let v = 0; v < 3; v++) {
        rows.set([part, v, 0], 4 * (3 * k + v))
        corner[3 * k + v] = 3 * k + v
      }
    })
  }
  const g = levelOf(pieces.stride, sizes, 0, write, about)
  assert.equal(g.index.count, 3 * many)
  const { position } = g.attributes
  const parts = new Set()
  for (let i = 0; i < g.index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => g.index.getX(i + k))
    assert.ok(position.getX(a) === position.getX(b) && position.getX(b) === position.getX(c))
    assert.deepEqual(
      [a, b, c].map((v) => position.getY(v)),
      [0, 1, 2],
    )
    parts.add(position.getX(a))
  }
  assert.equal(parts.size, many)
})
