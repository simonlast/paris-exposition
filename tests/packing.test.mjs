import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Mesh, Scene, SphereGeometry, Vector3 } from 'three'
import { packNormals, packScene } from '../src/geometry/packing.ts'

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
