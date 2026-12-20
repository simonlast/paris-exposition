import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { matches } from '../src/matches.ts'
import { groundHeight, pylons, rad } from '../src/model.ts'
import { closeCity, reflectedCity } from '../src/kit.ts'
import { pylon } from '../src/pylon.ts'

const scene = new T.Scene()
pylon(scene, new T.MeshStandardMaterial())
scene.updateMatrixWorld()
const towers = scene.children.filter((o) => o.isLOD)
const mirrors = scene.children.filter((o) => o.layers.isEnabled(reflectedCity))

function extent(id, side, low, high) {
  const m = matches.find((m) => m.id === id)
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, m.eye + groundHeight(m.x, m.z), m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * m.shift
  camera.updateMatrixWorld()
  const tower = towers[pylons.findIndex((p) => p.z > 0 && Math.sign(p.x) === side)]
  tower.update(camera)
  const mesh = tower.levels[tower.getCurrentLevel()].object
  const frame = mesh.matrixWorld
  const pos = mesh.geometry.attributes.position
  const width = id === '751' ? 960 : 2560
  let left = Infinity,
    right = -Infinity
  for (let i = 0; i < pos.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(pos, i)
    if (v.y < low || v.y > high) continue
    const x = (width * (1 + v.applyMatrix4(frame).project(camera).x)) / 2
    left = Math.min(left, x)
    right = Math.max(right, x)
  }
  assert.ok(left < right)
  return { left, right, width: right - left }
}

test('Pylons share a bounded casting, from the abutment to the Fame seat', () => {
  assert.equal(towers.length, 4)
  assert.equal(mirrors.length, 4)
  for (const [i, lod] of towers.entries()) {
    assert.equal(lod.levels.length, 2)
    for (const [k, { object: mesh }] of lod.levels.entries()) {
      assert.equal(mesh.geometry, towers[0].levels[k].object.geometry)
      assert.ok(mesh.geometry.index.count / 3 < (k ? 5000 : 35000))
      assert.ok(mesh.layers.isEnabled(closeCity) && mesh.frustumCulled)
      assert.ok(mesh.receiveShadow && mesh.castShadow)
      for (const attr of Object.values(mesh.geometry.attributes))
        assert.ok(attr.array.every(Number.isFinite))
      mesh.geometry.computeBoundingBox()
      assert.ok(Math.abs(mesh.geometry.boundingBox.max.y - 17.02) < 0.005)
      assert.ok(Math.abs(mesh.geometry.boundingBox.min.y + 0.045) < 0.005)
    }
    assert.equal(mirrors[i].geometry, lod.levels[1].object.geometry)
    assert.ok(!mirrors[i].layers.isEnabled(closeCity) && mirrors[i].frustumCulled)
    assert.deepEqual(mirrors[i].matrixWorld, lod.matrixWorld)
  }
})

test('A73764X · near and far southern shaft and cornice spans', () => {
  // Outer limits of round columns above base mouldings. The occupied
  // footprint includes the side face and is wider than the visible front.
  for (const [side, shaft, cap] of [
    [-1, 2087 - 1980, 2112 - 1954],
    [1, 1824 - 1740, 1844 - 1724],
  ]) {
    assert.ok(Math.abs(extent('A73764X', side, 5, 13.34).width - shaft) < 5)
    assert.ok(Math.abs(extent('A73764X', side, 15.9, 16.18).width - cap) < 5)
  }
})

test('751 · southwestern plinth and shaft clear the opening', () => {
  assert.ok(extent('751', -1, 0, 1).left >= 935)
  assert.ok(extent('751', -1, 3.5, 3.9).left >= 920)
  assert.ok(extent('751', -1, 5, 13.34).left >= 935)
})

test('A45534 · the measured pylon clears the former corner ray and blocks the centre ray', () => {
  const m = matches.find((v) => v.id === 'A45534')
  const scene = new T.Scene()
  pylon(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  for (const [x, z, blocked] of [
    [22, -63, false],
    [28, -69, false],
    [28, -65, true],
  ]) {
    const eye = new T.Vector3(x, 1.72, z)
    const ray = new T.Raycaster(eye, new T.Vector3(m.x, 1.55, m.z).sub(eye).normalize())
    ray.layers.enableAll()
    assert.equal(ray.intersectObjects(scene.children, true).length > 0, blocked)
  }
})
