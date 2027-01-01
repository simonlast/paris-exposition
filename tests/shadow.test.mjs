import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { prepareCasterPrograms, streetShadows } from '../src/renderer/shadow.ts'
import { sunAt } from '../src/renderer/sky.ts'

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
  assert.equal(variants.length, 4)
  for (const mesh of variants) {
    assert.equal(mesh.geometry, shape)
    assert.ok(mesh.material instanceof T.MeshDepthMaterial)
    assert.equal(mesh.material.side, T.BackSide)
  }
  const plain = variants.filter((mesh) => !mesh.isInstancedMesh)
  assert.equal(plain.length, 3)
  // Three hands the picture of a solid caster on as well.
  const solids = plain.filter((mesh) => mesh.material.alphaTest === 0)
  assert.deepEqual(new Set(solids.map((mesh) => mesh.material.map)), new Set([null, map]))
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
  const { update, draw: cast } = streetShadows(scene, sun)
  const shader = { uniforms: {}, fragmentShader: '#include <lights_fragment_begin>' }
  mat.onBeforeCompile(shader)
  assert.match(shader.fragmentShader, /shadowFocus\.z\*length\(uv-shadowFocus\.xy\)/)
  assert.match(shader.fragmentShader, /farWeight\(vDirectionalShadowCoord\[ i \]\.xy\)/)
  const focus = shader.uniforms.shadowFocus.value
  const shift = shader.uniforms.shadowShift.value
  const direction = sunAt(169, 17, 48.863646, 2.313536, 4)
  sun.position.copy(direction).multiplyScalar(270)
  function draw(v) {
    const refresh = update(v)
    if (refresh) {
      scene.updateMatrixWorld()
      sun.shadow.updateMatrices(sun)
    }
    return refresh
  }
  return { sun, direction, draw, focus, shift, cast }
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

test('A flight uses the fixed site map', () => {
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
})

test('Drawn grain takes no sun that its face does not have, and leaves still let it through', () => {
  const lit = (fragmentShader) => {
    const scene = new T.Scene()
    const mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial())
    mesh.receiveShadow = true
    scene.add(mesh)
    streetShadows(scene, new T.DirectionalLight())
    const shader = { uniforms: {}, fragmentShader }
    mesh.material.onBeforeCompile(shader)
    return shader.fragmentShader
  }
  const asked = 'grainSun(geometryNormal, nonPerturbedNormal, directLight.direction)*('
  const wall = lit('#include <lights_fragment_begin>')
  assert.ok(wall.includes(asked))
  assert.ok(!lit('directLight.color;\n#include <lights_fragment_begin>').includes(asked))
  // The share of the sun that is left, as the shader works it out.
  const [, times] = wall.match(
    /clamp\(([\d.]+)\*dot\(face,sun\)\/max\(dot\(grain,sun\),1e-4\),0\.,1\.\)/,
  )
  const share = (grain, face) => Math.min(1, Math.max(0, (times * face) / Math.max(grain, 1e-4)))
  assert.equal(share(0.7, -0.01), 0, 'none on a face turned away')
  for (let face = 0.01; face <= 1; face += 0.01) {
    assert.equal(share(face, face), 1, 'a face without grain keeps all of it')
    assert.equal(share(0, face), 1)
    assert.ok(share(1, face) * 1 <= times * face + 1e-9)
  }
})

test('A walk brings new shade in short pieces, and always before it is seen', () => {
  const { draw, sun, focus, shift, cast } = fixture(2048)
  const side = 2048 / 16
  let drawn = []
  const renderer = {
    shadowMap: {},
    getRenderTarget: () => null,
    setRenderTarget() {},
    initRenderTarget() {},
    resetState() {},
    render() {
      drawn.push(sun.shadow.map.scissor.clone())
      this.shadowMap.needsUpdate = false
    },
    properties: { get: () => ({}) },
    getContext: () => ({
      getExtension: () => null,
      bindFramebuffer() {},
      framebufferTexture2D() {},
      bindTexture() {},
      texImage2D() {},
    }),
  }
  const eye = new T.PerspectiveCamera()
  // Which spot each square of the picture was last drawn for, as the sun sees it.
  const held = []
  let most = 0,
    pieces = 0
  // Six metres a second, at 60 pictures a second.
  for (let i = 0; i < 1200; i++) {
    draw({ x: 11 + 0.07 * i, z: -4 + 0.07 * i, y: 1.72, yaw: 0, pitch: 0 })
    drawn = []
    cast(renderer, eye)
    if (i) {
      assert.ok(drawn.length <= 1, drawn.length + ' pieces in one picture')
      for (const { z, w } of drawn) most = Math.max(most, (z * w) / side ** 2)
      pieces += drawn.length
    }
    const back = sun.shadow.matrix.clone().invert()
    const within = (n) => ((n % 1) + 1) % 1
    for (let k = 0; k < 256; k++) {
      const [a, b] = [k % 16, Math.floor(k / 16)]
      const at = new T.Vector3(within((a + 0.5) / 16 - shift.x), within((b + 0.5) / 16 - shift.y), 0.5)
      const away = Math.hypot(at.x - focus.x, at.y - focus.y) * focus.z
      const spot = at.applyMatrix4(back)
      const fresh = drawn.some(
        ({ x, y, z, w }) => a * side >= x && a * side < x + z && b * side >= y && b * side < y + w,
      )
      if (fresh) held[k] = spot
      // Half of a square's diagonal lies nearer than its middle.
      else if (away < (38 / 6 + 0.71) / 16)
        assert.ok(held[k].distanceTo(spot) < 1e-6, 'square ' + k + ' lacks its shade in picture ' + i)
    }
  }
  assert.ok(most <= 4, most + ' squares in one piece')
  assert.ok(pieces > 60, pieces + ' pieces')
})
