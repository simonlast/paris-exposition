import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { bridgeLights, lampShadow } from '../src/places/bridge/bridgeLights.ts'
import { ordinaryScale } from '../src/world/bridgeLamps.ts'
import { closeCity, reflectedCity } from '../src/kit/kit.ts'
import { groundHeight, rad } from '../src/world/model.ts'

test('DELZA · over 181 poses the glass of the lamps passes between its densities, metal and casters stay whole', () => {
  const scene = new T.Scene()
  const update = bridgeLights(scene)
  const rows = (layer) => scene.children.filter((m) => m.isInstancedMesh && m.layers.isEnabled(layer))
  const eye = rows(closeCity).filter((m) => m.material.transparent),
    metal = rows(closeCity).filter((m) => !m.material.transparent),
    sun = rows(lampShadow),
    mirrors = rows(reflectedCity)
  const camera = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  const frustum = new T.Frustum(),
    matrix = new T.Matrix4()
  camera.rotation.x = 14 * rad

  // The metal has its finest shape alone, everywhere. The glass of the eye and the river share a program
  // with a sample mask. The river never uses it, and the sun has none.
  assert.equal(metal.length, 1)
  assert.equal(metal[0].count, 28)
  const shape = new T.Box3()
  for (const { geometry } of metal) {
    geometry.computeBoundingBox()
    shape.union(geometry.boundingBox)
  }
  for (const mesh of [...eye, ...sun, ...mirrors]) {
    const shader = { ...T.ShaderLib.standard, uniforms: {} }
    mesh.material.onBeforeCompile(shader, null)
    assert.equal(shader.vertexShader.includes('levelMix'), !sun.includes(mesh))
    if (mirrors.includes(mesh)) assert.ok(mesh.geometry.attributes.levelMix.array.every((v) => v === 0))
    if (eye.includes(mesh)) {
      mesh.geometry.computeBoundingBox()
      shape.union(mesh.geometry.boundingBox)
    }
  }
  shape.expandByScalar(0.001)
  // The metal of a row and its glass stand in the same places.
  function pair(rows) {
    const [metal, glass] = [false, true].map((t) => rows.filter((m) => m.material.transparent === t))
    assert.equal(metal[0].instanceMatrix, glass[0].instanceMatrix)
    assert.equal(metal[0].count, glass[0].count)
    return metal
  }
  const key = (mesh, i) => {
    mesh.getMatrixAt(i, matrix)
    return matrix.elements.join(',')
  }
  const [mirror] = pair(mirrors)
  const [caster] = pair(sun)
  // One persistent, complete shadow model per site. Never select the sun
  // geometry from the position that happened to refresh the shadow cache.
  assert.equal(sun.length, 2)
  for (const mesh of sun) {
    assert.equal(mesh.instanceMatrix, mirror.instanceMatrix)
    assert.equal(mesh.instanceMatrix.version, 0)
    if (mesh.material.transparent) assert.equal(mesh.geometry, eye[1].geometry)
  }
  const sites = Array.from({ length: mirror.count }, (_, i) => {
    const id = key(mirror, i)
    const centre = new T.Vector3().setFromMatrixPosition(matrix)
    centre.y += 2 * ordinaryScale
    return { id, centre, box: shape.clone().applyMatrix4(matrix) }
  })
  assert.equal(new Set(sites.map((s) => s.id)).size, 28)
  const halves = new Set()
  const previous = new Map()
  function verifyUpload(attr, count) {
    const data = attr.array.slice(0, count * attr.itemSize)
    const last = previous.get(attr)
    if (last && last.version === attr.version) assert.deepEqual(data, last.data)
    previous.set(attr, { data, version: attr.version })
  }

  function check() {
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    update(camera.position, frustum)
    const expected = [new Map(), new Map(), new Map()]
    const shadows = new Set()
    assert.equal(mirror.count, sites.length)
    for (const [i, { id, centre, box }] of sites.entries()) {
      assert.equal(key(mirror, i), id)
      const d = camera.position.distanceTo(centre)
      shadows.add(id)
      if (!frustum.intersectsBox(box)) continue
      const near = d < 20 ? 2 : 1
      const cut = near === 2 ? (13.25 - d) / 1.5 : (35 - d) / 3
      if (cut > 0 && cut < 1) {
        halves.add(near + '/' + (cut > 0.5))
        expected[near].set(id, cut)
        expected[near - 1].set(id, -cut)
      } else expected[cut >= 1 ? near : near - 1].set(id, 0)
    }
    for (const [level, mesh] of eye.entries()) {
      assert.equal(mesh.visible, mesh.count > 0)
      const mask = mesh.geometry.attributes.levelMix
      assert.equal(mesh.count, expected[level].size)
      if (mesh.count) {
        verifyUpload(mesh.instanceMatrix, mesh.count)
        verifyUpload(mask, mesh.count)
      }
      for (let i = 0; i < mesh.count; i++) {
        const id = key(mesh, i)
        assert.ok(Math.abs(mask.getX(i) - expected[level].get(id)) < 1e-6)
        assert.ok(expected[level].delete(id))
      }
    }
    assert.equal(pair(sun)[0], caster)
    assert.equal(caster.count, shadows.size)
    assert.equal(caster.instanceMatrix.version, 0)
    verifyUpload(caster.instanceMatrix, caster.count)
    for (let i = 0; i < caster.count; i++) assert.ok(shadows.delete(key(caster, i)))
  }
  for (let step = 0; step <= 360; step++) {
    const z = 5.75 - Math.min(step, 360 - step) / 16
    camera.position.set(11.25, groundHeight(11.25, z) + 1.72, z)
    check()
  }
  // One side of the near interval leaves the DELZA frustum. Face a
  // single lamp for the missing half, plus the endpoints of both bands.
  camera.rotation.x = 0
  for (const d of [11.7, 12, 13, 13.3, 31.9, 33, 34, 35.1]) {
    camera.position.copy(sites[0].centre)
    camera.position.z += d
    check()
  }
  assert.equal(halves.size, 4, 'both sides of both transitions')
  // The avenue and Lina approach stay inside one shadow tile. The
  // western lamp crosses both detail levels and shades the shop floor.
  for (const [x, z, yaw] of [
    [0, 16.3, 0],
    [0, 18.1, 0],
    [-11.25, 5, 180],
  ]) {
    camera.position.set(x, 1.72, z)
    camera.rotation.set(0, -yaw * rad, 0)
    check()
  }
})
