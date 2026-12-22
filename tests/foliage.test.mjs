import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { closeCity, reflectedCity } from '../src/kit.ts'
import { lampShadow } from '../src/bridgeLights.ts'
import { treeLight } from '../src/treeLight.ts'
import { foliageGeometry, sprayGeometry, woodGeometry } from '../src/treeMesh.ts'
import { everything, grown, plot } from './plants.mjs'

const sample = (x, z) => ({ x, z, height: 12, width: 1, angle: 1.18 })
const near = (scene) =>
  scene.children.filter((m) => m.layers.isEnabled(closeCity) && m.name.startsWith('Trees'))

test('Grown trees · connected wood tapers towards shoots that all have a branch', () => {
  assert.equal(grown.length, 4)
  for (const { nodes, shoots, boughs } of grown) {
    const n = nodes.length / 6
    const at = (i) => new T.Vector3().fromArray(nodes, 6 * i)
    for (let i = 1; i < n; i++) {
      const parent = nodes[6 * i + 5]
      assert.ok(parent >= 0 && parent < i, 'Detached limb')
      assert.ok(at(i).distanceTo(at(parent)) < 0.3)
      assert.ok(nodes[6 * i + 3] <= nodes[6 * parent + 3] + 0.001, 'Limb thicker than its parent')
    }
    // A visitor walks beneath the crown without touching it.
    assert.ok(shoots.length > 1500 && shoots.every((s) => s.p.y > 2.2 && s.p.y < 12.7))
    for (const { p } of shoots) {
      let best = Infinity
      for (let i = 0; i < n; i++) best = Math.min(best, at(i).distanceTo(p))
      assert.ok(best < 1, 'Floating shoot')
    }
    // Interior leaves see less sky than the skin.
    const light = shoots.map((s) => s.light).sort((a, b) => a - b)
    assert.ok(light.at(-100) - light[100] > 0.3)
    assert.ok(boughs.length > 200 && boughs.length < 400)
  }
})

test('Tree meshes stay inside their budgets, with unit normals and bounds that include wind', () => {
  for (const [form, tree] of grown.entries())
    for (const [detail, limit] of [
      ['twigs', 11000],
      ['shade', 2600],
      ['boughs', 1600],
      ['belt', 300],
    ]) {
      const g = foliageGeometry(tree, form === 2 ? 1 : 0, detail)
      assert.ok(g.index.count / 3 <= limit, detail + ' ' + g.index.count / 3)
      const p = new T.Vector3()
      for (let i = 0; i < g.attributes.position.count; i += 7) {
        assert.ok(Math.abs(p.fromBufferAttribute(g.attributes.normal, i).length() - 1) < 0.02)
        assert.ok(g.boundingBox.containsPoint(p.fromBufferAttribute(g.attributes.position, i)))
      }
    }
  for (const species of [0, 1]) assert.equal(sprayGeometry(species).index.count / 3, 44)
  for (const [least, coarse, limit] of [
    [0.0125, false, 30000],
    [0.024, false, 12000],
    [0.055, true, 1500],
  ])
    for (const tree of grown) {
      const g = woodGeometry(tree, least, coarse)
      assert.ok(g.index.count / 3 <= limit, least + ' ' + g.index.count / 3)
      // Faces point out of the limb.
      const face = new T.Triangle(),
        n = new T.Vector3(),
        m = new T.Vector3()
      let inverted = 0
      for (let i = 0; i < g.index.count; i += 3) {
        const ids = [0, 1, 2].map((j) => g.index.getX(i + j))
        face.setFromAttributeAndIndices(g.attributes.position, ...ids)
        n.set(0, 0, 0)
        for (const id of ids) n.add(m.fromBufferAttribute(g.attributes.normal, id))
        if (face.getNormal(m).dot(n) < 0) inverted++
      }
      assert.ok(inverted < g.index.count / 3 / 100, 'Inverted bark ' + inverted)
    }
})

test('Detail levels hand over shoot by shoot, and every tree is always drawn', () => {
  const { scene, advance } = plot([sample(0, 0)])
  const shown = () =>
    near(scene)
      .filter((m) => m.count && m.geometry.attributes.span)
      .map((m) => [m.name.split(' · ')[1], ...m.geometry.attributes.span.array.slice(0, 2)])
  for (let d = 0; d < 160; d += 0.5) {
    advance(0, new T.Vector3(d, 1.62, 0), everything)
    const levels = shown()
    assert.ok(levels.length === 1 || levels.length === 2, 'at ' + d)
    if (levels.length === 1) assert.deepEqual(levels[0].slice(1), [-1, 2])
    // The place where the finer level has closed is where the next opens.
    else assert.equal(levels[0][1], levels[1][2])
  }
  advance(0, new T.Vector3(2, 1.62, 0), everything)
  assert.equal(shown()[0][0], 'leaves')
  advance(0, new T.Vector3(200, 1.62, 0), everything)
  assert.equal(shown()[0][0], 'boughs')
})

test('Eye, mirrors and sun each see one version of the trees, and idle frames upload nothing', () => {
  const { scene, advance } = plot([sample(-40, 0), sample(0, 0), sample(40, 0)])
  const eye = new T.Vector3(0, 1.62, 200)
  advance(0, eye, everything)
  const casters = scene.children.filter((m) => m.castShadow)
  assert.ok(
    casters.length &&
      casters.every((m) => m.layers.isEnabled(lampShadow) && !m.layers.isEnabled(closeCity)),
  )
  assert.ok(scene.children.some((m) => m.layers.isEnabled(reflectedCity)))
  assert.ok(casters.every((m) => !m.layers.isEnabled(0)))
  const leaves = near(scene).find((m) => m.count && m.geometry.attributes.span)
  const version = leaves.instanceMatrix.version
  advance(1, eye, everything)
  advance(2, eye, everything)
  assert.equal(leaves.instanceMatrix.version, version)
  advance(3, eye, everything, (box) => box.min.x < -20)
  assert.equal(leaves.count / leaves.instanceMatrix.meshPerAttribute, 2)
  advance(4, eye, everything, () => true)
  assert.ok(near(scene).every((m) => !m.visible))
})

test('Ground tiles cover every affected footprint, including dense crossings over cell boundaries', () => {
  const bank = new T.MeshStandardMaterial()
  const trees = [
    { ...sample(-0.4, -1), height: 8 },
    { ...sample(4, 8), height: 8 },
  ]
  const pots = [-1, -0.1, 1, 2, 3].map((x) => ({ x, z: 0.5, radius: 0.36 }))
  treeLight(bank, trees, pots)
  assert.equal(bank.userData.trees, trees)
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
