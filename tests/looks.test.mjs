import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { laterOf } from '../src/marquetry/store.ts'
import { keepLooks } from '../src/renderer/looks.ts'

test('Plants keep what makes them look like themselves', () => {
  const scene = new T.Scene()
  const add = (name, called, radius, everywhere) => {
    const mesh = new T.Mesh(new T.SphereGeometry(radius), new T.MeshStandardMaterial({ name }))
    mesh.name = called
    if (everywhere) mesh.geometry.userData.everywhere = everywhere
    scene.add(mesh)
    return () => mesh.geometry.userData.everywhere
  }
  const bamboo = add('Garden', 'Bedding · bamboo · distant', 2.5),
    near = add('Garden', 'Bedding · ivy · fine', 0.5),
    wall = add('cours-stone', 'Japan · stone', 8),
    told = add('Garden', 'Bedding · box · far', 2, { later: 0.5 })
  keepLooks(scene)
  assert.equal(wall(), undefined)
  assert.equal(told().later, 0.5, 'who says so already is left alone')
  // Its coarsest step is off by 18 cm, no more than that is.
  const steps = [0, 0, 0, 2.5, 0.18, 0, 0, 0, 1, 0.08]
  assert.ok(laterOf(bamboo(), { steps }) < 0.18)
  assert.ok(laterOf(bamboo(), { steps }) > 0.08)
  assert.equal(laterOf({ later: 0.3 }, { steps }), 0.3)
  // One seen from close by is off by 4 cm only as four shards. From the next steps on it has flowers.
  const close = [0, 0, 0, 0.5, 0.038, 0, 0, 0, 0.4, 0.032, 0, 0, 0, 0.3, 0.027, 0, 0, 0, 0.3, 0.019]
  assert.ok(laterOf(near(), { steps: close }) <= 0.027)
  assert.ok(laterOf(near(), { steps: close }) > 0.019)
})

test("A lawn at one's feet is never bare", async () => {
  const { grow, plantBedding } = await import('../src/plants/bedding.ts')
  const { clusters, ready } = await import('../src/marquetry/cut.ts')
  await ready
  grow('sward', [{ x: 0, y: 0, z: 0 }])
  const scene = new T.Scene()
  plantBedding(scene, { value: 0 })
  keepLooks(scene)
  const lawns = scene.children.filter(({ name }) => name.includes('sward'))
  assert.ok(lawns.length >= 6)
  for (const { name, geometry } of lawns) {
    const plain = ({ count, itemSize }, of) =>
      Float32Array.from({ length: count * itemSize }, (_, i) =>
        of.getComponent(Math.floor(i / itemSize), i % itemSize),
      )
    const { position, normal } = geometry.attributes
    const { steps } = clusters(
      plain(position, position),
      Uint32Array.from(geometry.index.array),
      plain(normal, normal),
      [0, 0, 0],
      [6, 6, 6],
    )
    // Without its steps a tile has some 30 of its hundreds of blades.
    const from = laterOf(geometry.userData.everywhere, { steps })
    for (let i = 4; i < steps.length; i += 5) assert.ok(steps[i] >= from, `${name}: ${steps[i]}`)
  }
})
