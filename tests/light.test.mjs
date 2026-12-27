import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { laterOf } from '../src/renderer/later.ts'
import { Packer, unpack } from '../src/loading/workshop/pack.ts'
import { open } from '../src/loading/workshop/stored.ts'
import { mark, placesIn, split } from '../tools/light.mjs'
import { pack } from '../tools/shapes.mjs'

const one = (g) => {
  const packer = new Packer()
  packer.add(g)
  return pack({ kind: 'late', pack: packer.pack })
}

test('large shapes are split into a light version and the shape itself, unchanged', async () => {
  const ball = new T.SphereGeometry(2, 100, 60),
    small = new T.BoxGeometry().toNonIndexed(),
    moved = new T.SphereGeometry(2, 100, 60)
  const shapes = [ball, small, moved]
  const packer = new Packer()
  shapes.forEach((g) => packer.add(g))
  const data = await pack({ kind: 'monuments', pack: packer.pack })
  const marks = shapes.map(mark)
  // Its builder changed this one, so it may not be taken apart.
  moved.attributes.position.setX(0, 9)
  const scene = new T.Scene()
  for (const [i, g] of shapes.entries()) {
    const mesh = new T.Mesh(g, new T.MeshStandardMaterial())
    mesh.position.set(100 * i, 0, 0)
    scene.add(mesh)
  }
  const parted = await split(
    [{ data, marks, stand: shapes }],
    placesIn(scene, () => undefined, [0, 0.04]),
    new T.Vector3(0, 0, 80),
    one,
  )
  assert.equal(parted.late.length, 1)
  assert.deepEqual(parted.late[0].shapes[0].balls, [[0, 0, 0, 2.02]])
  const [stored] = await open(parted.jobs[0])
  const [light, box, whole] = unpack(stored.pack)
  assert.ok(light.index.count < ball.index.count / 2)
  assert.equal(laterOf(light).corners, ball.index.count)
  assert.equal(mark(box), marks[1])
  assert.equal(mark(whole), marks[2])
  assert.ok(!laterOf(box) && !laterOf(whole))
  // No corner strays, as they are corners of the shape itself.
  const at = light.attributes.position
  for (let i = 0; i < at.count; i++)
    assert.ok(Math.abs(new T.Vector3().fromBufferAttribute(at, i).length() - 2) < 1e-3)
  const [late] = await open(parted.late[0].data)
  assert.equal(mark(unpack(late.pack)[0]), marks[0])
})
