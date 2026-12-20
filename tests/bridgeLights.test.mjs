import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { bridgeLights, lampShadow, ordinaryScale } from '../src/bridgeLights.ts'
import { closeCity, reflectedCity } from '../src/kit.ts'
import { groundHeight, rad } from '../src/model.ts'

test('DELZA · the 181 poses pair the same lamp samples both ways and keep every caster', () => {
  const scene = new T.Scene()
  const update = bridgeLights(scene)
  const rows = (layer) => scene.children.filter((m) => m.isInstancedMesh && m.layers.isEnabled(layer))
  const eye = rows(closeCity),
    sun = rows(lampShadow),
    mirrors = rows(reflectedCity)
  const camera = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  const frustum = new T.Frustum(),
    matrix = new T.Matrix4()
  camera.rotation.x = 14 * rad

  // Draws can share geometry but only the eye program reads a sample mask.
  const shape = new T.Box3()
  for (const mesh of [...eye, ...sun, ...mirrors]) {
    const shader = { ...T.ShaderLib.standard, uniforms: {} }
    mesh.material.onBeforeCompile(shader, null)
    assert.equal(shader.vertexShader.includes('levelMix'), eye.includes(mesh))
    if (eye.includes(mesh)) {
      mesh.geometry.computeBoundingBox()
      shape.union(mesh.geometry.boundingBox)
    }
  }
  shape.expandByScalar(0.001)
  function pair(rows) {
    const metal = rows.filter((m) => !m.material.transparent)
    for (const m of metal) {
      const g = rows.find((r) => r.material.transparent && r.instanceMatrix === m.instanceMatrix)
      assert.ok(g)
      assert.equal(g.count, m.count)
      assert.equal(g.visible, m.count > 0)
      assert.equal(m.visible, m.count > 0)
      if (rows === eye) assert.equal(g.geometry.attributes.levelMix, m.geometry.attributes.levelMix)
    }
    return metal
  }
  const key = (mesh, i) => {
    mesh.getMatrixAt(i, matrix)
    return matrix.elements.join(',')
  }
  const [mirror] = pair(mirrors)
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
    const shadows = [new Set(), new Set(), new Set()]
    assert.equal(mirror.count, sites.length)
    for (const [i, { id, centre, box }] of sites.entries()) {
      assert.equal(key(mirror, i), id)
      const d = camera.position.distanceTo(centre)
      shadows[d < 12.5 ? 2 : d < 33.5 ? 1 : 0].add(id)
      if (!frustum.intersectsBox(box)) continue
      const near = d < 20 ? 2 : 1
      const cut = near === 2 ? (13.25 - d) / 1.5 : (35 - d) / 3
      if (cut > 0 && cut < 1) {
        halves.add(near + '/' + (cut > 0.5))
        expected[near].set(id, cut)
        expected[near - 1].set(id, -cut)
      } else expected[cut >= 1 ? near : near - 1].set(id, 0)
    }
    for (const [level, mesh] of pair(eye).entries()) {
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
    for (const [level, mesh] of pair(sun).entries()) {
      assert.equal(mesh.count, shadows[level].size)
      if (mesh.count) verifyUpload(mesh.instanceMatrix, mesh.count)
      for (let i = 0; i < mesh.count; i++) assert.ok(shadows[level].delete(key(mesh, i)))
    }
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
})
