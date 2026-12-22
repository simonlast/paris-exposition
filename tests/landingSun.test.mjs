import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { quay, passageLight } from '../src/quay.ts'
import { masonryLayer, sunlight } from '../src/renderer/sunlight.ts'
import { matches } from '../src/matches.ts'
import { parisLight } from '../src/parisLight.ts'

test('Landing · local shadow covers every scroll and preserves the masonry sample grid', () => {
  const scene = new T.Scene()
  const landing = quay(scene, new T.MeshStandardMaterial(), new T.Texture())
  const field = passageLight(landing, [new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial())])
  const baseline = sunlight(new T.Vector3(-23.65, -2.5, 63.6), 7.6, masonryLayer, 1024)
  scene.updateMatrixWorld()
  for (const mesh of Object.values(landing)) assert.ok(mesh.layers.isEnabled(masonryLayer), mesh.name)
  assert.equal(landing.fence.castShadow, false)
  const { width, height } = field.depth.image
  assert.deepEqual([width, height], [1280, 1024])
  const sun = new T.DirectionalLight()
  const p = new T.Vector3(),
    old = p.clone()
  let passes = 0
  const renderer = {
    getRenderTarget: () => null,
    setRenderTarget() {},
    render(_, camera) {
      passes++
      camera.updateMatrixWorld()
    },
  }
  for (const id of ['walk', 'reverse', ...matches.map((m) => m.id)]) {
    sun.position.copy(parisLight(id).sun)
    if (id === 'reverse') sun.position.z *= -1
    baseline.update(renderer, scene, sun)
    field.update(renderer, scene, sun)
    const count = passes
    field.update(renderer, scene, sun)
    assert.equal(passes, count)
    const { geometry, matrixWorld } = landing.fence
    const pos = geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(matrixWorld)
      old.copy(p).applyMatrix4(baseline.matrix)
      p.applyMatrix4(field.matrix)
      assert.ok(
        (1 - Math.abs(p.x)) * width > 4 && (1 - Math.abs(p.y)) * height > 4 && Math.abs(p.z) < 1,
        id + ' clips rail',
      )
      assert.ok(Math.abs((1 - p.x) * width - (1 - old.x) * 1024) < 1e-8)
      assert.ok(Math.abs(p.y - old.y) < 1e-10 && Math.abs(p.z - old.z) < 1e-10)
    }
  }
})
