import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { quay } from '../src/places/quays/quay.ts'
import { flightFloor } from '../src/world/model.ts'
import { lens } from './galleryRoof.mjs'

test('North quay fittings stand on the landing and clear the gate in Rol and Léon', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const sign = scene.getObjectByName('North quay sign')
  const post = scene.getObjectByName('North landing bollard')
  const top = new T.Box3().setFromObject(post).max.y
  assert.ok(flightFloor(post.position.x, post.position.z) > top + 0.18, 'Low route intersects post')
  const rail = scene.getObjectByName('North landing rail')
  const ground = scene.getObjectByName('Steps to the north quay')
  const ray = new T.Raycaster()
  assert.equal(sign.geometry, scene.getObjectByName('West quay sign').geometry)
  const down = new T.Vector3(0, -1, 0)
  for (const mesh of [sign, post, rail]) {
    const p = mesh.geometry.attributes.position
    let contacts = 0
    for (let i = 0; i < p.count; i++) {
      const v = mesh.localToWorld(new T.Vector3().fromBufferAttribute(p, i))
      if (v.y >= -5.95) continue
      ray.set(v.clone().addScaledVector(down, -0.16), down)
      const hit = ray.intersectObject(ground, false)[0]
      assert.ok(hit && hit.point.y - v.y > 0.002 && hit.point.y - v.y < 0.06, mesh.name)
      contacts++
    }
    assert.ok(contacts > 3, mesh.name + ' floating')
  }
  // A73765X is a survey check with soft location constraints. It remains
  // separate from the ten playable views. The sign lies behind the rail.
  const may = new T.PerspectiveCamera(35.274851, 2560 / 1899, 0.12, 2500)
  may.position.set(-128.705108, -4.121798, 69.114373)
  const d = Math.PI / 180
  may.rotation.set(0.583824 * d, -24.808109 * d, 0.602314 * d, 'YXZ')
  may.projectionMatrix.elements[9] = -0.06699136
  may.updateMatrixWorld()
  const rol = lens('751')
  function check(view, mesh, local, x, y, limit) {
    const target = mesh.localToWorld(new T.Vector3(...local))
    ray.set(view.position, target.clone().sub(view.position).normalize())
    const hit = ray.intersectObject(scene, true)[0]
    assert.equal(hit?.object.name, mesh.name)
    assert.ok(hit.point.distanceTo(target) < (mesh === post ? 0.5 : 0.05))
    const p = target.project(view)
    const [w, h] = view === rol ? [8470, 6167] : [2560, 1899]
    const error = Math.hypot(((1 + p.x) * w) / 2 - x, ((1 - p.y) * h) / 2 - y)
    assert.ok(error < limit, mesh.name + ' missed by ' + error.toFixed(1) + ' px')
  }
  check(rol, post, [0, 1.508, 0], 1374, 3334, 10)
  check(rol, post, [0, 2.19, 0], 1373, 3290, 11)
  check(may, post, [0, 0.45, 0], 2017, 952, 14)
  for (const side of [-1, 1]) {
    check(rol, sign, [-0.109, -2.109, side * 0.445], 1516 + side * 31, 3165, 12)
    check(rol, sign, [-0.109, -3.76, side * 0.445], 1518 + side * 31, 3274, 12)
    check(may, sign, [-0.109, -2.109, side * 0.445], 1964 + side * 10, 890, 9)
    check(may, sign, [-0.109, -3.76, side * 0.445], 1964 + side * 10, 922, 9)
  }
  const columns = [1446, 1535, 1621, 1707, 1791]
  for (let i = 0; i < 5; i++) check(rol, rail, [(i - 2) * 1.31, 0.75, 0], columns[i], 3383 - 6 * i, 9)
})
