import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { streetShadows } from '../src/renderer/shadow.ts'
import { sunAt } from '../src/renderer/sky.ts'
import { matches } from '../src/matches.ts'

function fixture(size) {
  const scene = new T.Scene()
  const mat = new T.MeshStandardMaterial()
  const mesh = new T.Mesh(new T.BoxGeometry(), mat)
  mesh.receiveShadow = true
  const sun = new T.DirectionalLight()
  sun.shadow.mapSize.set(size, size)
  scene.add(sun, sun.target, mesh)
  const update = streetShadows(scene, sun)
  const shader = { uniforms: {}, fragmentShader: '#include <lights_fragment_begin>' }
  mat.onBeforeCompile(shader)
  assert.match(shader.fragmentShader, /shadowFocus.z \* length\(vDirectionalShadowCoord/)
  const focus = shader.uniforms.shadowFocus.value
  const direction = sunAt(169, 17.5, 48.863646, 2.313536, 4)
  sun.position.copy(direction).multiplyScalar(270)
  function draw(v, photo = false) {
    const refresh = update(v, photo ? v : undefined)
    if (refresh) {
      scene.updateMatrixWorld()
      sun.shadow.updateMatrices(sun)
    }
    return refresh
  }
  return { sun, direction, draw, focus }
}

for (const size of [1024, 2048])
  test(
    'Static receivers keep their texel phase and filter margin across cached ' + size + ' shadow tiles',
    () => {
      const { sun, direction, draw, focus } = fixture(size)
      let previous,
        count = 0
      // Back away from DELZA. Cross the old ±6, 14, 18, 27 and 80 m boundaries,
      // then traverse multiple tiles across and along the light direction.
      for (let i = 0; i <= 1000; i++) {
        const x = i < 400 ? 11.25 : 11.25 + (i - 400) * 0.5
        const z = i < 400 ? -4 + i * 0.25 : 96 - (i - 400) * 0.13
        const view = { x, z, y: 1.72, yaw: i % 360, pitch: 0 }
        if (draw(view)) count++
        const uv = new T.Vector3(x, 0, z).applyMatrix4(sun.shadow.matrix)
        assert.ok(Math.hypot(uv.x - focus.x, uv.y - focus.y) < 1e-9)
        assert.ok(Math.max(Math.abs(uv.x - 0.5), Math.abs(uv.y - 0.5)) + 38 / 96 + 2 / size < 0.5)
        const p = new T.Vector3(11.25, 2, -6.75).applyMatrix4(sun.shadow.matrix).multiplyScalar(size)
        if (previous)
          for (const axis of ['x', 'y']) {
            const d = p[axis] - previous[axis]
            assert.ok(Math.abs(Math.round(d) - d) < 1e-8)
          }
        previous = p
        assert.ok(
          sun.position.clone().sub(sun.target.position).normalize().distanceTo(direction) < 1e-10,
        )
      }
      assert.ok(count > 10 && count < 40, count + ' shadow refreshes')
    },
  )

test('Flight covers the bridge and archive crops retain the detailed DELZA map', () => {
  const { draw, sun, focus } = fixture(2048)
  const view = { x: 70, z: 94, y: 29, yaw: -37, pitch: -11 }
  assert.ok(draw(view))
  const bridge = new T.Vector3(0, 0, 0).applyMatrix4(sun.shadow.matrix)
  assert.ok(Math.hypot(bridge.x - focus.x, bridge.y - focus.y) * focus.z < 0.29)
  assert.equal(draw({ ...view, yaw: 120 }), false)
  const photo = matches.find((m) => m.id === 'A45530')
  assert.ok(draw(photo, true))
  assert.equal(focus.z, 0)
  assert.equal(sun.shadow.camera.right, 22)
  assert.equal(sun.shadow.normalBias, 0.004)
  assert.equal(draw(photo, true), false)
  assert.ok(draw(photo, false))
  assert.equal(focus.z, 1)
})

for (const [id, day, hour] of [
  ['751', 111, 15.15],
  ['A73764X', 132, 14.5],
]) {
  test(id + ' · both abutments receive direct shadows in the matched photograph', () => {
    const { draw, sun } = fixture(2048)
    const m = matches.find((m) => m.id === id)
    const d = sunAt(day, hour, 48.863646, 2.313536, 4)
    sun.position.copy(d).multiplyScalar(270)
    assert.ok(draw(m, true))
    for (const x of [-38, 20])
      for (const y of [-8, 24])
        for (const z of [-70, 70]) {
          const uv = new T.Vector3(x, y, z).applyMatrix4(sun.shadow.matrix)
          assert.ok(
            uv.toArray().every((t) => t > 0.005 && t < 0.995),
            JSON.stringify({ x, y, z, uv }),
          )
        }
    assert.equal(draw(m, true), false)
    assert.ok(draw(m))
    assert.equal(sun.shadow.camera.right, 48)
  })
}
