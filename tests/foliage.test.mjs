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
  const advance = grove(
    scene,
    { atlas: new T.Texture(), blades: new T.Texture(), surface: new T.Texture(), bark: new T.Texture() },
    trees,
  )
  const core = scene.children.filter((m) => m.layers.isEnabled(0))
  const tips = scene.children.find((m) => m.layers.isEnabled(closeCity) && !m.material.defines.DETAILS)
  return { scene, advance, core, tips }
}

test('Shared atlas, geometry and cutout casters survive independent reflection and eye selection', () => {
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
  assert.ok(
    core.every(
      (m) =>
        m.castShadow &&
        m.receiveShadow &&
        m.material.defines.LOWER &&
        m.material.map === tips.material.map,
    ),
  )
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
  const visible = (expected) => {
    assert.equal(tips.visible, expected.length > 0)
    const sites = Array.from({ length: tips.count }, (_, i) => {
      const m = tips.instanceMatrix.array
      return [m[16 * i + 12], m[16 * i + 14]]
    })
    assert.deepEqual(sites, expected)
  }
  visible([
    [0, -10],
    [0, -65],
  ])
  const old = core.map((m) => m.instanceMatrix.array.slice())
  // The same three visible crowns survive a long retreat. Behind, sideways
  // and below the frustum, no shoots should be submitted.
  for (const z of [100, 400]) {
    camera.position.z = z
    update(0)
    visible([
      [0, -10],
      [0, 10],
      [0, -65],
    ])
  }
  camera.position.set(300, 0, 0)
  update(0)
  visible([[300, -50]])
  camera.position.set(0, 0, 0)
  camera.rotation.y = Math.PI
  update(0)
  assert.equal(shader.uniforms.summerTime.value, 0)
  visible([[0, 10]])
  camera.position.y = 65
  update(25)
  visible([])
  assert.deepEqual(
    core.map((m) => m.instanceMatrix.array),
    old,
  )
})

test('Crown density stays bounded, leaves articulate above the ground and bounds include gusts', () => {
  const { scene } = plot([sample(0, 0), { ...sample(0, 0), angle: 4 }, { ...sample(0, 0), angle: 4.9 }])
  for (const { geometry: g, castShadow } of scene.children.filter((m) => !m.material.defines.DETAILS)) {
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

test('All original leaf stalks meet their supporting branches at full and half stem offsets', () => {
  const { scene } = plot([0.11, 2.56, 5.23].map((angle) => ({ ...sample(0, 0), angle })))
  for (const { geometry: g, castShadow } of scene.children.filter(
    (m) => !m.material.defines.DETAILS && m.name !== 'Lower lateral sprays',
  )) {
    const { position: p, uv, bend } = g.attributes
    const wood = (i) => uv.getX(i) > 0.5 && uv.getY(i) < 0.5
    for (const t of [0, 0.5]) {
      const point = (i) =>
        new T.Vector3()
          .fromBufferAttribute(p, i)
          .addScaledVector(new T.Vector3().fromBufferAttribute(bend, i), -t)
      // Only join rings that really share faces. UV phase can also
      // increase across the gap between two independent branches.
      const edges = new Set()
      for (let k = 0; k < g.index.count; k += 3)
        edges.add(g.index.getX(k) * p.count + g.index.getX(k + 2))
      const segments = [],
        roots = []
      let last
      for (let i = 0; i < p.count; i++) {
        if (wood(i)) {
          // UV increases around each wood ring. Skip the seam's duplicate vertex.
          let j = i + 1
          while (j < p.count && wood(j) && uv.getX(j) > uv.getX(j - 1)) j++
          if (castShadow && t === 0) {
            const n = (k) => new T.Vector3().fromBufferAttribute(g.attributes.normal, k)
            assert.ok(point(i).distanceTo(point(j - 1)) < 1e-6)
            assert.ok(n(i).distanceTo(n(j - 1)) < 1e-6)
            assert.ok(Math.abs(uv.getX(j - 1) - uv.getX(i) - 0.47) < 1e-6)
            assert.equal(uv.getY(j - 1), uv.getY(i))
          }
          const center = new T.Vector3()
          for (let k = i; k < j - 1; k++) center.add(point(k))
          center.divideScalar(j - i - 1)
          if (last && edges.has(last.start * p.count + i))
            segments.push(new T.Line3(last.center, center))
          last = { start: i, center }
          i = j - 1
        } else if (uv.getY(i) % 0.5 < 0.05 && uv.getX(i) % 0.5 < 0.2) {
          assert.equal(bend.getW(i) + bend.getW(i + 1), 0)
          roots.push(point(i).lerp(point(i + 1), 0.5))
        }
      }
      const hit = new T.Vector3()
      assert.ok(roots.length >= 70)
      if (castShadow && t === 0) {
        // Reusing one branch tip for an entire cluster left a bare pole
        // between round clumps. Check physical attachment sites to 1 mm.
        const sites = roots.map((p) =>
          p
            .toArray()
            .map((v) => Math.round(1000 * v))
            .join(','),
        )
        const counts = new Map()
        for (const site of sites) counts.set(site, (counts.get(site) ?? 0) + 1)
        assert.ok(counts.size >= 0.75 * roots.length, 'Too few distinct permanent stalks')
        assert.ok(Math.max(...counts.values()) <= 3, 'Repeated spray cluster on one support')
      }
      // The reverse matters too. No exposed branch tip should stop short
      // of its next section or of the stalks on its own detail layer.
      const joins = roots.concat(segments.map((s) => s.start))
      for (const { end } of segments)
        assert.ok(
          joins.some((p) => p.distanceToSquared(end) < 1e-8),
          'Bare tip ' + end.toArray(),
        )
      for (const p of roots)
        assert.ok(
          segments.some((line) => line.closestPointToPoint(p, true, hit).distanceTo(p) < 0.0001),
          p.toArray().join(','),
        )
    }
  }
})

test('Wind and shorter draws reuse foliage slots until a different tree takes one', () => {
  const { scene, advance } = plot([{ ...sample(40, 0), garden: true }, sample(-40, 0), sample(0, 0)])
  const all = new T.Frustum()
  for (const plane of all.planes) plane.constant = 1e4
  const eye = new T.Vector3()
  advance(0, eye, all)
  const lower = scene.children.find((m) => m.name === 'Lower lateral sprays' && m.count)
  const tips = scene.children.find((m) => m !== lower && m.instanceMatrix === lower.instanceMatrix)
  const buffer = tips.instanceMatrix
  const initial = buffer.version
  function check(t, visible, uploads) {
    advance(t, eye, all, (box) => !visible.some((x) => box.min.x <= x && box.max.x >= x))
    assert.equal(tips.visible, visible.length > 0)
    assert.equal(lower.count, visible.filter((x) => x !== 40).length)
    assert.deepEqual(
      Array.from({ length: tips.count }, (_, i) => buffer.array[16 * i + 12]),
      visible,
    )
    assert.equal(buffer.version, initial + uploads)
  }
  check(1, [-40, 0, 40], 0)
  check(2, [-40], 0)
  check(3, [], 0)
  check(4, [-40, 0, 40], 0)
  check(5, [-40, 40], 1)
  check(6, [0, 40], 2)
  check(7, [-40, 0, 40], 3)
})

test('Each lower spray on the ordinary trees touches wood and shares only the ordinary transforms', () => {
  const all = new T.Frustum()
  for (const plane of all.planes) plane.constant = 1e4
  for (const angle of [0.11, 2.56, 5.23]) {
    const { scene, advance } = plot([
      { ...sample(0, -10), angle, garden: true },
      { ...sample(4, -16), angle },
      { ...sample(-4, 23), angle },
    ])
    advance(0, new T.Vector3(), all)
    const lower = scene.children.find((m) => m.name === 'Lower lateral sprays' && m.count)
    const parent = scene.children.find((m) => m !== lower && m.instanceMatrix === lower.instanceMatrix)
    assert.equal(lower.count, 2)
    assert.equal(parent.count, 3)
    assert.deepEqual(
      [12, 28, 44].map((i) => parent.instanceMatrix.array[i]),
      [4, -4, 0],
    )
    const read = (a, i) => new T.Vector3().fromBufferAttribute(a, i)
    const wood = []
    for (const m of scene.children.filter((m) => m.count && (m.castShadow || m === parent))) {
      const { uv, position } = m.geometry.attributes
      const isRing = (i) => uv.getX(i) > 0.5 && uv.getY(i) < 0.5
      let last
      for (let i = 0; i < position.count;) {
        if (!isRing(i)) {
          i++
          continue
        }
        let j = i + 1
        while (j < position.count && isRing(j) && uv.getX(j) > uv.getX(j - 1)) j++
        const center = new T.Vector3()
        for (let k = i; k < j - 1; k++) center.add(read(position, k))
        center.divideScalar(j - i - 1)
        if (last && uv.getY(i) > uv.getY(i - 1) && last.end === i)
          wood.push(new T.Line3(last.center, center))
        last = { center, end: j }
        i = j
      }
    }
    const { position: p, bend } = lower.geometry.attributes
    assert.ok(p.count >= 6 * 20)
    for (let i = 0; i < p.count; i += 6) {
      const root = read(p, i).lerp(read(p, i + 1), 0.5)
      assert.equal(bend.getW(i) + bend.getW(i + 1), 0)
      assert.ok(
        wood.some(
          (l) => l.closestPointToPoint(root, true, new T.Vector3()).distanceToSquared(root) < 1e-8,
        ),
        'Floating lateral ' + root.toArray(),
      )
    }
    advance(0, new T.Vector3(100, 50, 0), all)
    assert.equal(lower.count, 2)
  }
})
