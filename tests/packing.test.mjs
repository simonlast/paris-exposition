import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BufferAttribute, Mesh, Scene, SphereGeometry, Vector3 } from 'three'
import { packNormals } from '../src/geometry/packing.ts'
import { packScene } from '../src/renderer/packScene.ts'
import { emptied, isEmptied } from '../src/marquetry/apart.ts'

test('Static normals halve transfer size with less than 0.002° directional error', () => {
  const shape = new SphereGeometry(1, 131, 77)
  const { position, normal } = shape.attributes
  packNormals(shape)
  const packed = shape.attributes.normal
  assert.equal(shape.attributes.position, position)
  assert.equal(packed.array.byteLength * 2, normal.array.byteLength)
  const a = new Vector3(),
    b = new Vector3()
  for (let i = 0; i < normal.count; i++)
    assert.ok(
      a.fromBufferAttribute(normal, i).angleTo(b.fromBufferAttribute(packed, i)) <
        (0.002 * Math.PI) / 180,
    )
  assert.throws(() => packNormals(shape))
})
test('Packing rejects bad components without replacing the source', () => {
  const s = new SphereGeometry()
  const n = s.attributes.normal
  n.setX(0, NaN)
  assert.throws(() => packNormals(s), /outside/)
  assert.equal(s.attributes.normal, n)
})
test('A scene keeps shared lists shared and leaves lists that are no directions', () => {
  const [shape, long, moving] = [new SphereGeometry(), new SphereGeometry(), new SphereGeometry()]
  const twin = shape.clone()
  twin.setAttribute('normal', shape.attributes.normal)
  shape.attributes.normal.setX(0, 1.00005)
  long.attributes.normal.setX(0, 2)
  moving.attributes.normal.setUsage(35048)
  const before = [long.attributes.normal, moving.attributes.normal]
  const scene = new Scene()
  scene.add(...[shape, twin, shape, long, moving].map((g) => new Mesh(g)))
  packScene(scene)
  const { normal } = shape.attributes
  assert.ok(normal.array instanceof Int16Array && normal.normalized)
  assert.equal(normal.array[0], 32767)
  assert.equal(twin.attributes.normal, normal)
  assert.deepEqual([long.attributes.normal, moving.attributes.normal], before)
})
test('A list whose numbers stayed behind is packed without them', () => {
  const [unit, long] = [true, false].map((fits) => {
    const shape = new SphereGeometry()
    const { count } = shape.attributes.normal
    shape.setAttribute('normal', emptied(new BufferAttribute(new Float32Array(0), 3), count, fits))
    return shape
  })
  const kept = long.attributes.normal
  const { count } = unit.attributes.normal
  const scene = new Scene()
  scene.add(new Mesh(unit), new Mesh(long))
  packScene(scene)
  const { normal } = unit.attributes
  assert.ok(isEmptied(normal) && normal.array instanceof Int16Array && normal.normalized)
  assert.equal(normal.count, count)
  assert.equal(long.attributes.normal, kept)
})
