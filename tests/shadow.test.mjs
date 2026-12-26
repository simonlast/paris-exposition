import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { prepareCasterPrograms, staleGLSL, streetShadows } from '../src/renderer/shadow.ts'
import { sunAt } from '../src/renderer/sky.ts'
import { matches } from '../src/archive/matches.ts'

test('Lambert · prepare ordinary and instanced depth variants once, including off-camera casters', async () => {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera()
  const shape = new T.BoxGeometry()
  const solid = new T.MeshStandardMaterial()
  const map = new T.Texture()
  const mapped = new T.MeshStandardMaterial({ map })
  const cutout = new T.MeshStandardMaterial({ map, alphaToCoverage: true })
  const distant = new T.Mesh(shape, mapped)
  distant.position.z = 100
  scene.add(
    new T.InstancedMesh(shape, solid, 1),
    distant,
    new T.Mesh(shape, solid),
    new T.Mesh(shape, cutout),
  )
  for (const mesh of scene.children) mesh.castShadow = true
  scene.add(new T.Mesh(shape, new T.MeshStandardMaterial({ side: T.DoubleSide })))
  streetShadows(scene, new T.DirectionalLight())
  const original = scene.children.slice()
  let target = null
  const variants = []
  const renderer = {
    getRenderTarget: () => target,
    setRenderTarget: (to) => (target = to),
    async compileAsync(group, eye, lights) {
      assert.equal(eye, camera)
      assert.equal(lights, scene)
      group.traverse((mesh) => variants.push(mesh))
    },
  }
  await prepareCasterPrograms(renderer, scene, camera)
  assert.equal(variants.length, 3)
  for (const mesh of variants) {
    assert.equal(mesh.geometry, shape)
    assert.ok(mesh.material instanceof T.MeshDepthMaterial)
    assert.equal(mesh.material.side, T.BackSide)
  }
  const plain = variants.filter((mesh) => !mesh.isInstancedMesh)
  assert.equal(plain.length, 2)
  assert.equal(plain.find((mesh) => mesh.material.alphaTest === 0).material.map, null)
  assert.equal(plain.find((mesh) => mesh.material.alphaTest === 0.5).material.map, map)
  assert.equal(mapped.map, map)
  assert.deepEqual(scene.children, original)
})

function fixture(size) {
  const scene = new T.Scene()
  const mat = new T.MeshStandardMaterial()
  const mesh = new T.Mesh(new T.BoxGeometry(), mat)
  mesh.receiveShadow = true
  const sun = new T.DirectionalLight()
  sun.shadow.mapSize.set(size, size)
  scene.add(sun, sun.target, mesh)
  const { update } = streetShadows(scene, sun)
  const shader = { uniforms: {}, fragmentShader: '#include <lights_fragment_begin>' }
  mat.onBeforeCompile(shader)
  assert.match(shader.fragmentShader, /shadowFocus\.z\*length\(uv-shadowFocus\.xy\)/)
  assert.match(shader.fragmentShader, /farWeight\(vDirectionalShadowCoord\[ i \]\.xy\)/)
  const focus = shader.uniforms.shadowFocus.value
  const direction = sunAt(169, 17, 48.863646, 2.313536, 4)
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
      // The map moves by tiles of 6 m, and each move draws only a strip of new ones.
      assert.ok(count > 40 && count < 60, count + ' moves of the map')
    },
  )

test('A flight uses the fixed site map and archive crops retain the detailed DELZA map', () => {
  const { draw, sun, focus } = fixture(2048)
  const view = { x: 70, z: 94, y: 29, yaw: -37, pitch: -11 }
  assert.ok(draw(view))
  // The crisp circle has closed, and crossing the site redraws nothing.
  assert.ok(48 / focus.z < 0.1)
  assert.equal(draw({ ...view, yaw: 120 }), false)
  assert.equal(draw({ ...view, x: -300, z: 400, y: 300 }), false)
  // It opens evenly on the way down.
  let last = 0
  for (let y = 26; y >= 6; y -= 0.5) {
    draw({ ...view, y })
    const radius = 48 / focus.z
    assert.ok(radius >= last && radius - last < 2, 'shadow radius at ' + y)
    last = radius
  }
  assert.equal(last, 48)
  const photo = matches.find((m) => m.id === 'A45530')
  assert.ok(draw(photo, true))
  assert.equal(focus.z, 0)
  assert.equal(sun.shadow.camera.right, 22)
  assert.equal(sun.shadow.normalBias, 0.004)
  assert.equal(draw(photo, true), false)
  assert.ok(draw({ ...photo, y: 1.62 }, false))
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

test('Shadows come live where a shape changed after the light was traced, and nothing is asked elsewhere', () => {
  assert.equal(staleGLSL('p', []), '')
  const text = staleGLSL('p', [
    [-53.2, -47, -168.6, -165.4],
    [1, 2, 3, 4],
  ])
  assert.match(
    text,
    /along\.x > -53\.2 && along\.x < -47\.0 && along\.y > -168\.6 && along\.y < -165\.4/,
  )
  assert.equal(text.split('||').length, 2)
})
