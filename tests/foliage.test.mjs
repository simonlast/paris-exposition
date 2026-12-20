import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { grove } from '../src/foliage.ts'
import { closeCity } from '../src/kit.ts'

function sample(x, z) {
  return { x, z, height: 8, width: 0.86, angle: 1.18 }
}
function plot(trees) {
  const scene = new T.Scene()
  const advance = grove(scene, new T.Texture(), trees)
  const core = scene.children.filter((m) => m.layers.isEnabled(0))
  const tips = scene.children.find((m) => m.layers.isEnabled(closeCity))
  return { scene, advance, core, tips }
}

test('One atlas, shared geometry and cutout casters survive independent reflection and eye selection', () => {
  const atlas = readFileSync(new URL('../public/bridge/foliage.png', import.meta.url))
  assert.equal(atlas.subarray(1, 4).toString(), 'PNG')
  assert.equal(atlas.readUInt32BE(16), 1024)
  assert.equal(atlas.readUInt32BE(20), 1024)
  assert.ok(atlas.length < 400000)
  const { advance, core, tips } = plot([sample(0, -10), sample(0, 10), sample(0, -65), sample(300, -50)])
  assert.equal(
    core.reduce((a, m) => a + m.count, 0),
    4,
  )
  assert.equal(new Set(core.map((m) => m.geometry)).size, 1)
  assert.ok(core.every((m) => m.castShadow && m.receiveShadow && m.material === tips.material))
  assert.ok(tips.material.depthWrite && !tips.material.transparent && tips.material.alphaTest > 0)
  const camera = new T.PerspectiveCamera(50, 1, 0.12, 600)
  const frustum = new T.Frustum()
  const update = (t) => {
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    advance(t, camera.position, frustum)
  }
  const shader = {
    uniforms: {},
    vertexShader: T.ShaderLib.standard.vertexShader,
    fragmentShader: T.ShaderLib.standard.fragmentShader,
  }
  tips.material.onBeforeCompile(shader)
  update(10)
  assert.equal(shader.uniforms.summerTime.value, 10)
  assert.equal(tips.count, 1)
  assert.equal(tips.instanceMatrix.array[14], -10)
  const old = core.map((m) => m.instanceMatrix.array.slice())
  camera.rotation.y = Math.PI
  update(0)
  assert.equal(shader.uniforms.summerTime.value, 0)
  assert.equal(tips.count, 1)
  assert.equal(tips.instanceMatrix.array[14], 10)
  camera.position.y = 65
  update(25)
  assert.equal(tips.visible, false)
  assert.deepEqual(
    core.map((m) => m.instanceMatrix.array),
    old,
  )
})

test('Crown density stays bounded, leaves articulate above the ground and bounds include gusts', () => {
  const { scene } = plot([sample(0, 0), { ...sample(0, 0), angle: 4 }])
  for (const { geometry: g, castShadow } of scene.children) {
    assert.ok(g.index.count / 3 <= (castShadow ? 560 : 1800))
    const { position, normal, uv, bend } = g.attributes
    const p = new T.Vector3()
    let moving = 0
    for (let i = 0; i < position.count; i++) {
      assert.ok(Math.abs(p.fromBufferAttribute(normal, i).length() - 1) < 1e-5)
      p.fromBufferAttribute(position, i)
      const leaf = uv.getX(i) < 0.5 || uv.getY(i) > 0.5
      if (!leaf) assert.equal(bend.getW(i), 0)
      if (bend.getW(i)) moving++
      if (leaf) assert.ok(p.y > 1.8 && p.y < 13)
      // At the narrowest 8 m instance, 8 cm of tip travel is < .14 local m.
      for (let t = 0; t <= 1; t++) {
        assert.ok(g.boundingBox.clone().expandByScalar(-0.14).containsPoint(p))
        assert.ok(g.boundingSphere.distanceToPoint(p) < -0.14)
        p.sub(new T.Vector3().fromBufferAttribute(bend, i))
      }
    }
    assert.ok(moving > 60)
  }
})
