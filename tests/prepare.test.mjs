import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { warmPipelines } from '../src/renderer/prepare.ts'

const opening = { x: 0, y: 1.62, z: 0, yaw: 0, pitch: 0 }
function stage() {
  const scene = new T.Scene()
  const stone = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial())
  const iron = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial())
  const own = () => 'own'
  iron.material.customProgramCacheKey = own
  stone.position.z = iron.position.z = -5
  scene.add(stone, iron)
  let target = null
  const drawn = []
  const renderer = {
    compileAsync: async () => {},
    getRenderTarget: () => target,
    setRenderTarget: (t) => (target = t),
    render: (s) => {
      const row = []
      s.traverseVisible((o) => o.isMesh && row.push([o, o.material.customProgramCacheKey()]))
      drawn.push(row)
    },
  }
  const dress = () =>
    scene.traverse((o) => {
      if (!o.isMesh) return
      const key = o.material.customProgramCacheKey()
      o.material.customProgramCacheKey = () => key + '-dressed'
      o.material.onBeforeCompile = () => {}
    })
  return { scene, stone, iron, own, drawn, renderer, dress }
}
const settled = () => new Promise((resolve) => setTimeout(resolve))

test('Early shaders use the finished materials and leave the scene as it was', async () => {
  const { scene, stone, iron, own, drawn, renderer, dress } = stage()
  const { onBeforeCompile } = stone.material
  warmPipelines(renderer, scene, new T.PerspectiveCamera(), opening, dress)
  const late = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial())
  scene.add(late)
  await settled()
  assert.equal(drawn.length, 1)
  assert.deepEqual(
    drawn[0].map(([o]) => o),
    [stone],
  )
  assert.ok(drawn[0][0][1].endsWith('-dressed'))
  assert.equal(stone.material.onBeforeCompile, onBeforeCompile)
  assert.ok(!Object.hasOwn(stone.material, 'customProgramCacheKey'))
  assert.equal(iron.material.customProgramCacheKey, own)
  assert.ok(iron.visible && stone.visible && stone.frustumCulled)
  assert.deepEqual(scene.children, [stone, iron, late])
  // Its worker fills this shape later. Bounds taken now would hide it for good.
  assert.equal(iron.geometry.boundingSphere, null)
})

test('Early shaders give way once the scene is finished', async () => {
  const { scene, drawn, renderer, dress } = stage()
  warmPipelines(renderer, scene, new T.PerspectiveCamera(), opening, dress)()
  await settled()
  assert.equal(drawn.length, 0)
})
