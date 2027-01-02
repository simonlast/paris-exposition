import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { nursery, raisePlants } from '../src/plants/bedding.ts'
import { framed, leavesOf, NearLeaves, reached } from '../src/plants/nearLeaves.ts'
import { needles, sprigged } from '../src/plants/sprigs.ts'

const area = (position, index, from, to) => {
  let sum = 0
  const at = (i) => new T.Vector3().fromBufferAttribute(position, index.array[i])
  for (let i = from; i < to; i += 3) {
    const a = at(i)
    sum +=
      0.5 *
      at(i + 1)
        .sub(a)
        .cross(at(i + 2).sub(a))
        .length()
  }
  return sum
}

test('Shrub leaves within reach are the ones their shrub leaves out, each in its place and size', () => {
  const plants = raisePlants()
  const shape = plants[nursery.findIndex(({ kind, level }) => kind === 'olive' && level.fine)]
  const { first, root } = leavesOf(shape)
  assert.ok(first.length > 10000)
  const { position, normal } = shape.attributes
  // Every run of vertices is one leaf, and starts at its root.
  for (let i = 0; i < first.length; i += 97)
    for (let k = 0; k < 3; k++)
      assert.ok(Math.abs(position.getComponent(first[i], k) - root[3 * i + k]) < 0.0002)
  const near = new NearLeaves(new T.Scene(), new T.MeshBasicMaterial())
  const matrix = new Float32Array(new T.Matrix4().makeRotationY(0.7).setPosition(3, 0.1, -2).elements)
  const turned = new T.Matrix4().fromArray(matrix)
  const g = near.mesh.geometry
  const perLeaf = g.index.count / 900,
    size = g.attributes.position.count / 900
  for (const eye of [
    new T.Vector3(4.4, 1.6, -1.2),
    new T.Vector3(4.5, 1.6, -1.1),
    new T.Vector3(3, 9, 0),
  ]) {
    near.sort(eye, [{ shape, matrix, at: 0, shade: 0 }])
    const left = []
    for (let i = 0; i < first.length; i++)
      if (
        new T.Vector3(root[3 * i], root[3 * i + 1], root[3 * i + 2])
          .applyMatrix4(turned)
          .distanceTo(eye) < reached.value.w
      )
        left.push(first[i])
    assert.equal(left.length, near.held.size)
    assert.equal(near.mesh.visible, left.length > 0)
    let before = 0,
      after = 0
    for (const v of left.slice(0, 200)) {
      const place = near.held.get(v)
      const start = new T.Vector3().fromBufferAttribute(position, v).applyMatrix4(turned)
      assert.ok(
        new T.Vector3().fromBufferAttribute(g.attributes.position, place * size + 3).distanceTo(start) <
          0.001,
      )
      after += area(g.attributes.position, g.index, place * perLeaf, (place + 1) * perLeaf)
      for (let i = 0; i < shape.index.count; i += 3)
        if (shape.index.array[i] >= v && shape.index.array[i] < v + framed)
          before += area(position, shape.index, i, i + 3)
      const up = new T.Vector3().fromBufferAttribute(normal, v + 13).transformDirection(turned)
      assert.ok(
        new T.Vector3()
          .fromBufferAttribute(g.attributes.normal, place * size + 9 * 7 + 3)
          .normalize()
          .dot(up) > 0.5,
      )
    }
    if (left.length) assert.ok(Math.abs(after / before - 1) < 0.08, `area ${after / before}`)
  }
})

test('Conifer sprigs within reach turn into single needles of the same area', () => {
  const plants = raisePlants()
  for (const species of ['yew', 'cypress', 'spruce', 'plume']) {
    const shape = needles(plants[nursery.findIndex(({ kind, level }) => kind === species && level.fine)])
    const { first, root } = leavesOf(shape, true)
    const { position } = shape.attributes
    for (let i = 0; i < first.length; i += 7)
      for (let k = 0; k < 3; k++)
        assert.ok(Math.abs(position.getComponent(first[i], k) - root[3 * i + k]) < 0.0002)
    const near = new NearLeaves(new T.Scene(), new T.MeshBasicMaterial())
    const matrix = new Float32Array(new T.Matrix4().elements)
    near.sort(new T.Vector3(root[0], root[1], root[2]), [
      { shape, matrix, at: 0, shade: 0, needled: true },
    ])
    assert.ok(near.held.size > 50)
    const g = near.mesh.geometry
    const perLeaf = g.index.count / 900
    const starts = new Map()
    for (let i = 0; i < shape.index.count; i += 3)
      starts.set(shape.index.array[i], [...(starts.get(shape.index.array[i]) ?? []), i])
    let before = 0,
      after = 0
    for (const [key, place] of [...near.held].slice(0, 100)) {
      const v = key
      after += area(g.attributes.position, g.index, place * perLeaf, (place + 1) * perLeaf)
      for (let k = v; k < v + sprigged; k++)
        for (const i of starts.get(k) ?? []) before += area(position, shape.index, i, i + 3)
    }
    assert.ok(Math.abs(after / before - 1) < 0.08, `${species} area ${after / before}`)
  }
})

test('Leaves within reach may come some at a time, the nearest first, and none is missing meanwhile', () => {
  const shape = raisePlants()[nursery.findIndex(({ kind, level }) => kind === 'olive' && level.fine)]
  const { first, root } = leavesOf(shape)
  const near = new NearLeaves(new T.Scene(), new T.MeshBasicMaterial())
  const plants = [{ shape, matrix: new Float32Array(new T.Matrix4().elements), at: 0, shade: 0 }]
  const eye = new T.Vector3(1.2, 1.6, 0.6)
  let rounds = 0,
    more = true
  while (more) {
    const before = near.held.size
    more = near.sort(eye, plants, 60)
    assert.ok(near.held.size - before <= 60)
    // The shrub leaves out what lies within reach of the eye, and just that is made.
    let left = 0
    for (let i = 0; i < first.length; i++)
      if (eye.distanceTo(new T.Vector3(root[3 * i], root[3 * i + 1], root[3 * i + 2])) < reached.value.w)
        left++
    assert.equal(left, near.held.size)
    assert.ok(++rounds < 20)
  }
  const { size } = near.held
  assert.ok(rounds > 2 && size > 120)
  near.sort(eye, plants)
  assert.equal(near.held.size, size)
})
