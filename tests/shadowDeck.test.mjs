import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { bridge } from '../src/places/bridge/bridge.ts'
import { flush } from '../src/kit/kit.ts'
import { streetShadows } from '../src/renderer/shadow.ts'
import { airLight } from '../src/renderer/air.ts'
import { parisLight } from '../src/light/parisLight.ts'
import { matches } from '../src/archive/matches.ts'
// What of three.js and WebGL is only asked for to let go of the colours of a map.
const stub = {
  getContext: () => new Proxy({}, { get: () => () => {} }),
  initRenderTarget() {},
  resetState() {},
  properties: { get: () => ({}) },
}
const scene = new T.Scene()
bridge(scene)
flush(scene, new T.MeshStandardMaterial())
scene.updateMatrixWorld()
test('Every projected cross-section stays inside the generated 40 m deck slabs', () => {
  for (const id of ['walk', ...matches.map((m) => m.id)]) {
    const { sun } = parisLight(id)
    assert.ok(sun.y > 0 && Math.abs(sun.z / sun.y) <= 2, id)
  }
  // At the chosen elevation |h| <= .64 and the solar ray has advanced
  // by at most 1.28 m from its intercept at y=0. Bound both extremes of
  // h for each interval, then check all eight corners in the actual box.
  const height = (z) => Math.max(-0.64, 0.14 - 0.0003 * z * z)
  const slabs = new Map()
  const m = new T.Matrix4(),
    sc = new T.Vector3(),
    p = new T.Vector3()
  for (const mesh of scene.children.filter((o) => o.isInstancedMesh))
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      sc.setFromMatrixScale(m)
      if (Math.abs(sc.x - 40) < 1e-4 && Math.abs(sc.z - 2.03) < 1e-4)
        slabs.set(m.elements[14], m.clone().invert())
    }
  assert.equal(slabs.size, 70)
  let margin = 0.5
  for (let j = -650; j < 650; j++) {
    const z = (j + 0.5) / 10
    const inv = slabs.get(2 * Math.floor(z / 2) + 1)
    const hm = height(Math.abs(z) + 1.33),
      hp = height(Math.max(0, Math.abs(z) - 1.33))
    for (const v of [j / 10, (j + 1) / 10])
      for (const x of [-19.96, 19.96])
        for (const h of [hm, hp]) {
          p.set(x - 0.0065 * v, h, v).applyMatrix4(inv)
          const gap = Math.min(...p.toArray().map((q) => 0.5 - Math.abs(q)))
          assert.ok(gap > 0, `${x}, ${h}, ${v}: ${p.toArray()}`)
          margin = Math.min(margin, gap)
        }
  }
  assert.ok(margin > 0.0008)
})
test('Only iron uses the deck. Near views and all archive cameras retain full PCF', () => {
  airLight().bind(scene, new T.Data3DTexture())
  const sun = new T.DirectionalLight()
  scene.add(sun, sun.target)
  const { update } = streetShadows(scene, sun)
  const compile = (m) => {
    const s = { ...T.ShaderLib.standard, uniforms: {} }
    m.material.onBeforeCompile(s)
    return s
  }
  const iron = compile(scene.children.find((o) => o.layers.isEnabled(10)))
  assert.match(
    iron.fragmentShader,
    /mix\(farWeight\([^;]+ sunShadow\(directionalShadowMap\[ i \][^;]+min\(deckLight\(cameraPosition \+ eyeOffset, solarDirection\), siteLight\([^;]+farWeight\(/,
  )
  assert.ok(!compile(scene.children.find((o) => o.isInstancedMesh)).fragmentShader.includes('deckLight'))
  assert.ok(iron.fragmentShader.includes('max(-.64,.14-.00030*station*station)'))
  assert.ok(iron.fragmentShader.includes('abs(hit.x+.0065*hit.y)'))
  assert.ok(iron.fragmentShader.includes('19.96,edge)'))
  const focus = iron.uniforms.shadowFocus.value
  for (const m of matches) {
    sun.position.copy(sun.target.position).addScaledVector(parisLight(m.id).sun, 270)
    update(m, m)
    assert.equal(focus.z, 0)
  }
  const d = parisLight('walk').sun
  sun.position.copy(sun.target.position).addScaledVector(d, 270)
  update({ x: -29, z: 42, y: -3, pitch: 4, yaw: 48 })
  scene.updateMatrixWorld()
  sun.shadow.updateMatrices(sun)
  function weight(x, y, z) {
    const p = new T.Vector3(x, y, z).applyMatrix4(sun.shadow.matrix)
    return T.MathUtils.smoothstep(Math.hypot(p.x - focus.x, p.y - focus.y) * focus.z, 0.29, 38 / 96)
  }
  assert.equal(weight(-20.215, -1.85, 38.418), 0)
  assert.equal(weight(-8.764, -1.801, -27.209), 1)
})
test('An under-deck receiver retains continuous map weight at shadow tile crossings', () => {
  const scene = new T.Scene()
  const mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial())
  mesh.receiveShadow = true
  const sun = new T.DirectionalLight()
  scene.add(mesh, sun, sun.target)
  const { update } = streetShadows(scene, sun),
    s = { uniforms: {}, fragmentShader: '#include <lights_fragment_begin>' }
  mesh.material.onBeforeCompile(s)
  const focus = s.uniforms.shadowFocus.value
  const p = new T.Vector3(-8.764, -1.801, -27.209)
  const depth = parisLight('walk').sun
  sun.position.copy(depth).multiplyScalar(270)
  const weights = [],
    right = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), depth).normalize()
  let tiles = 0
  for (let i = 0; i <= 1200; i++) {
    const eye = p.clone().addScaledVector(right, 21 + i * 0.02)
    eye.y = 0
    const view = { x: eye.x, z: eye.z, y: -3, pitch: 0, yaw: 0 }
    if (update(view)) {
      scene.updateMatrixWorld()
      sun.shadow.updateMatrices(sun)
      tiles++
    }
    const uv = p.clone().applyMatrix4(sun.shadow.matrix)
    const dist = Math.hypot(uv.x - focus.x, uv.y - focus.y) * focus.z
    assert.ok(Math.abs(dist - eye.sub(p).cross(depth).length() / 96) < 1e-8)
    const w = T.MathUtils.smoothstep(dist, 0.29, 38 / 96)
    if (i) assert.ok(w >= weights.at(-1) && w - weights.at(-1) < 0.003)
    weights.push(w)
  }
  assert.equal(weights[0], 0)
  assert.equal(weights.at(-1), 1)
  assert.ok(tiles >= 2)
})
test('A walk draws only new tiles of the shadow map, and each lies where it is looked up', () => {
  const scene = new T.Scene()
  const mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial())
  mesh.receiveShadow = true
  const sun = new T.DirectionalLight()
  scene.add(mesh, sun, sun.target)
  const { update, draw } = streetShadows(scene, sun),
    s = { uniforms: {}, fragmentShader: '#include <lights_fragment_begin>' }
  mesh.material.onBeforeCompile(s)
  const shift = s.uniforms.shadowShift.value
  sun.position.copy(parisLight('walk').sun).multiplyScalar(270)
  const { shadow } = sun
  // What each square of the picture holds: the middle of its tile, across the light.
  const side = 16,
    squares = new Array(side * side)
  let drawn = 0
  const across = new T.Vector3(),
    above = new T.Vector3(),
    back = new T.Vector3()
  const renderer = {
    ...stub,
    shadowMap: {},
    getRenderTarget: () => null,
    setRenderTarget() {},
    render() {
      shadow.updateMatrices(sun)
      const { left, right, bottom, top, matrixWorld } = shadow.camera
      matrixWorld.extractBasis(across, above, back)
      const { x, y, z, w } = shadow.getViewport(0)
      const [wide, high] = [z * side, w * side]
      drawn += wide * high
      for (let i = 0; i < wide; i++)
        for (let j = 0; j < high; j++)
          squares[x * side + i + side * (y * side + j)] = [
            sun.target.position.dot(across) + left + ((i + 0.5) / wide) * (right - left),
            sun.target.position.dot(above) + bottom + ((j + 0.5) / high) * (top - bottom),
          ]
    },
  }
  let most = 0
  for (let i = 0; i <= 900; i++) {
    const eye = { x: -60 + i * 0.13, z: 50 * Math.sin(i / 90), y: 1.6, pitch: 0, yaw: 0 }
    const before = drawn
    update(eye)
    draw(renderer, new T.PerspectiveCamera())
    if (i) most = Math.max(most, drawn - before)
    for (let k = 0; k < 24; k++) {
      const far = k % 2 ? 37.9 : 15
      const p = new T.Vector3()
        .addScaledVector(across, eye.x * across.x + eye.z * across.z + far * Math.cos(k))
        .addScaledVector(above, eye.x * above.x + eye.z * above.z + far * Math.sin(k))
      const uv = p.clone().applyMatrix4(shadow.matrix)
      const [u, v] = [uv.x + shift.x, uv.y + shift.y].map((n) => Math.floor((n % 1) * side))
      const [a, b] = squares[u + side * v]
      assert.ok(Math.abs(a - p.dot(across)) < 3.001 && Math.abs(b - p.dot(above)) < 3.001, `step ${i}`)
    }
  }
  assert.ok(most <= 2 * side, `${most} tiles in one step`)
})
test('The large map asks for the shapes of one part at a time and draws it once they are there', () => {
  const scene = new T.Scene()
  const sun = new T.DirectionalLight()
  scene.add(sun, sun.target)
  sun.position.copy(parisLight('walk').sun).multiplyScalar(270)
  const { drawSite, renewSite, stepSite } = streetShadows(scene, sun)
  const near = sun.shadow
  const casts = []
  const renderer = {
    ...stub,
    shadowMap: {},
    getRenderTarget: () => null,
    setRenderTarget() {},
    render() {
      sun.shadow.updateMatrices(sun)
      const { map } = sun.shadow
      const { x, y, z, w } = sun.shadow.getViewport(0)
      casts.push({ at: [x, y, z, w].join(), asks: !map.scissor.z, size: z * w })
    },
  }
  drawSite(renderer)
  assert.equal(casts.length, 2, 'the fair and the city, at once')
  assert.ok(casts.every(({ asks }) => !asks))
  // The first answer lacks something, which comes a little later.
  let asked = 0
  const partOf = () => ({ known: true, whole: asked % 3 === 2, came: asked++ % 3 === 1 })
  const eye = new T.Vector3(0, 2, 60)
  const finish = () => {
    casts.length = 0
    assert.ok(stepSite(renderer, scene, eye, partOf, false) && !casts.length, 'the visitor goes first')
    let steps = 0
    while (stepSite(renderer, scene, eye, partOf, true)) assert.ok(++steps < 2000)
    const drawn = casts.filter(({ asks }) => !asks)
    assert.equal(new Set(drawn.map(({ at }) => at)).size, drawn.length, 'each part is drawn once')
    assert.ok(Math.abs(drawn.reduce((sum, { size }) => sum + size, 0) - 1) < 1e-9, 'and all are')
    for (const [i, { at, asks }] of casts.entries())
      if (!asks) assert.ok(casts[i - 1].asks && casts[i - 1].at === at)
    asked = 0
  }
  finish()
  casts.length = 0
  assert.ok(!stepSite(renderer, scene, eye, partOf, true) && !casts.length, 'then it rests')
  renewSite()
  finish()
  // Some that were finished from afar are finished again from near by.
  casts.length = 0
  eye.set(0, 2, 500)
  while (stepSite(renderer, scene, eye, partOf, true));
  const again = casts.filter(({ asks }) => !asks).length
  assert.ok(again > 0 && again < 40, `${again} drawn again`)
  // Without a card that chooses, all is drawn at once, and only after news.
  casts.length = 0
  renewSite()
  for (let i = 0; i < 3; i++) assert.ok(!stepSite(renderer, scene, eye, undefined, true))
  assert.equal(casts.length, 2)
  assert.equal(sun.shadow, near)
})
