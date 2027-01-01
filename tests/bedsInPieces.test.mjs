import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'

test('Beds that are drawn in pieces are there from every distance, each once', async () => {
  globalThis.location = { search: '?core=new' }
  const { grow, plantBedding } = await import('../src/plants/bedding.ts')
  const { aerialDetail } = await import('../src/renderer/detail.ts')
  delete globalThis.location
  const kinds = ['salvia', 'yew', 'ivy']
  for (const kind of kinds) grow(kind, [{ x: 0, y: 0, z: 0 }])
  const scene = new T.Scene()
  const show = plantBedding(scene, { value: 0 })
  const select = aerialDetail(scene, 23)
  const eye = 1 | (1 << 8)
  for (const away of [2, 20, 60, 130, 200, 700]) {
    show(new T.Vector3(0, away, 0))
    select(away)
    // What the visitor's eye draws, of whatever detail.
    const seen = scene.children.filter((m) => m.visible && m.layers.mask & eye)
    for (const kind of kinds) {
      const own = seen.filter((m) => m.name.startsWith(`Bedding · ${kind} `) && m.count)
      assert.equal(own.length, 1, `${kind} from ${away} m: ${own.map((m) => m.name)}`)
    }
  }
  // The same plant for the river, for glass and for the sun.
  for (const layer of [0, 9, 12, 14])
    for (const kind of kinds)
      assert.equal(
        scene.children.filter(
          (m) => m.name.startsWith(`Bedding · ${kind} `) && m.layers.mask & (1 | (1 << layer)),
        ).length,
        1,
      )
  assert(scene.children.find((m) => m.name.startsWith('Bedding · salvia')).castShadow)
})

test('Whoever stands still has the leaves within reach laid out once', async () => {
  globalThis.location = { search: '?core=new' }
  const { grow, plantBedding } = await import('../src/plants/bedding.ts')
  const { reached } = await import('../src/plants/nearLeaves.ts')
  delete globalThis.location
  grow('yew', [{ x: 0, y: 0, z: 0 }])
  const scene = new T.Scene()
  const show = plantBedding(scene, { value: 0 })
  const visitor = new T.Vector3(1, 1.62, 0.5)
  show(visitor)
  const near = scene.getObjectByName('Bedding · within reach')
  const versions = () => Object.values(near.geometry.attributes).map(({ version }) => version)
  const before = versions()
  // Nobody moves.
  for (let i = 0; i < 3; i++) show(visitor)
  assert.equal(reached.value.y, visitor.y)
  assert.deepEqual(versions(), before)
})
