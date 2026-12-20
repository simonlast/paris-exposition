import { treeLight } from '../src/treeLight.ts'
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
  const { scene } = plot([sample(0, 0), { ...sample(0, 0), angle: 4 }, { ...sample(0, 0), angle: 4.9 }])
  for (const { geometry: g, castShadow } of scene.children) {
    assert.ok(g.index.count / 3 <= (castShadow ? 700 : 1800))
    const { position, normal, uv, bend } = g.attributes
    const p = new T.Vector3()
    let moving = 0
    for (let i = 0; i < position.count; i++) {
      assert.ok(Math.abs(p.fromBufferAttribute(normal, i).length() - 1) < 1e-5)
      p.fromBufferAttribute(position, i)
      const leaf = uv.getX(i) < 0.5 || uv.getY(i) > 0.5
      if (!leaf) assert.equal(bend.getW(i), 0)
      if (bend.getW(i)) moving++
      if (leaf) assert.ok(p.y > 2.7 && p.y < 13)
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

test('Ground tiles cover every affected footprint, including dense crossings over cell boundaries', () => {
  const bank = new T.MeshStandardMaterial()
  const trees = [
    { ...sample(-0.4, -1), angle: 4 },
    { ...sample(4, 8), angle: 2.95 },
  ]
  const pots = [-1, -0.1, 1, 2, 3].map((x) => ({ x, z: 0.5, radius: 0.36 }))
  treeLight(bank, trees, pots)
  const shader = { uniforms: {}, fragmentShader: T.ShaderLib.standard.fragmentShader }
  bank.onBeforeCompile(shader)
  const { width, data } = shader.uniforms.groveLight.value.image
  assert.ok(shader.fragmentShader.includes('reflectedLight.indirectDiffuse*=visibleSky'))
  for (let z = -14; z < 22; z += 0.5)
    for (let x = -15; x < 20; x += 0.5) {
      const id = 4 * (Math.floor((x + 768) / 8) + width * Math.floor((z + 384) / 8))
      const refs = data.slice(data[id] * 4, data[id] * 4 + data[id + 1])
      for (const site of [...trees, ...pots]) {
        if (Math.hypot(site.x - x, site.z - z) >= Math.max(2, (site.height ?? 0) * 1.18)) continue
        assert.ok(
          refs.some(
            (i) => Math.abs(data[i * 4] - site.x) < 0.001 && Math.abs(data[i * 4 + 1] - site.z) < 0.001,
          ),
        )
      }
    }
})

test('Trunk ground sections agree with the indirect light footprint and fit the shared GPU buffers', () => {
  const trees = Array.from({ length: 540 }, (_, i) => ({
    angle: (2.4 * i) % (2 * Math.PI),
    width: 0.86 + (i % 10) * 0.027,
    height: 8 + (i % 11),
    x: -580 + 35 * (i % 27),
    z: -165 + 36 * Math.floor(i / 27),
  }))
  const { scene, core } = plot(trees)
  const bank = new T.MeshStandardMaterial()
  treeLight(bank, trees, [])
  const shader = { uniforms: {}, fragmentShader: T.ShaderLib.standard.fragmentShader }
  bank.onBeforeCompile(shader)
  const { width, data } = shader.uniforms.groveLight.value.image
  assert.ok(data.byteLength < 600 * 1024)
  const buffers = new Set()
  for (const mesh of scene.children) {
    buffers.add(mesh.instanceMatrix.array)
    for (const attr of Object.values(mesh.geometry.attributes)) buffers.add(attr.array)
    buffers.add(mesh.geometry.index.array)
  }
  const bytes = [...buffers].reduce((s, a) => s + a.byteLength, 0)
  assert.ok(bytes < 850 * 1024, bytes)
  const m = new T.Matrix4(),
    a = new T.Vector3(),
    b = new T.Vector3()
  for (const mesh of core) {
    const p = mesh.geometry.attributes.position
    for (let j = 0; j < mesh.count; j++) {
      mesh.getMatrixAt(j, m)
      const i = trees.findIndex((t) => t.x === m.elements[12] && t.z === m.elements[14])
      assert.ok(i >= 0)
      const offset = 4 * (width * width + i)
      let radius = 0
      for (let k = 0; k < 10; k++) {
        a.fromBufferAttribute(p, k).applyMatrix4(m)
        b.fromBufferAttribute(p, k + 11).applyMatrix4(m)
        assert.ok(a.y < 0 && b.y > 0)
        a.lerp(b, -a.y / (b.y - a.y))
        radius += Math.hypot(a.x - data[offset], a.z - data[offset + 1]) * 0.1
      }
      assert.ok(Math.abs(radius / data[offset + 2] - 1) < 0.04)
    }
  }
})
