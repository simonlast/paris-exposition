import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'

const shape = T.BufferGeometry.prototype
const three = [shape.computeBoundingBox, shape.computeBoundingSphere, shape.computeVertexNormals]
const { grid } = await import('../src/geometry/measures.ts')
const quick = [shape.computeBoundingBox, shape.computeBoundingSphere, shape.computeVertexNormals]

const knot = (plain) => {
  const g = new T.TorusKnotGeometry(3, 1, 90, 14).translate(180.3, 2.7, -411.9)
  return plain ? g.toNonIndexed() : g
}
const bare = (g) => g.deleteAttribute('normal')
const twice = () => {
  const g = knot(false)
  // A triangle that names a point twice.
  g.index.setX(4, g.index.getX(3))
  return bare(g)
}
const short = () => {
  const g = knot(false)
  for (const [name, a] of Object.entries(g.attributes))
    if (name !== 'uv') g.setAttribute(name, new T.BufferAttribute(new Int16Array(a.array), 3, true))
  return g
}
const said = (g, ways) => {
  ways.forEach((way) => way.call(g))
  const { normal } = g.attributes
  return [g.boundingBox, g.boundingSphere, normal.array, normal.normalized]
}

test('Bounds and normals are those of three, to the last bit', () => {
  for (const make of [
    () => knot(false),
    () => bare(knot(false)),
    () => bare(knot(true)),
    () => knot(true),
    twice,
    short,
  ])
    assert.deepEqual(said(make(), quick), said(make(), three))
})

test('A grid has the lists of the plane of three', () => {
  for (const [wide, high] of [
    [3, 2],
    [240, 180],
    [300, 260],
  ]) // prettier-ignore
  {
    const [a, b] = [grid(wide, high), new T.PlaneGeometry(1, 1, wide, high)]
    assert.deepEqual(a.parameters, b.parameters)
    assert.deepEqual(a.index.array, b.index.array)
    for (const name of ['position', 'normal', 'uv'])
      assert.deepEqual(a.attributes[name].array, b.attributes[name].array, name)
  }
})
