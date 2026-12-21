import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { corne, tamise } from '../src/restaurants.ts'
import { group, flush } from '../src/kit.ts'
import { places, groundHeight, rad, walkable, flightFloor } from '../src/model.ts'
import { mayQuay as lens } from '../tools/studies.mjs'

function restaurant(ref, build) {
  const scene = new T.Scene()
  const p = places.find((p) => p.ref === ref && p.d > 20)
  group(p.x, 0, p.z, p.rot, build)
  flush(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const camera = new T.PerspectiveCamera(lens.fov, lens.aspect, 0.12, 2500)
  camera.position.set(lens.x, lens.eye + groundHeight(lens.x, lens.z), lens.z)
  camera.rotation.set(lens.pitch * rad, -lens.yaw * rad, lens.roll * rad, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * lens.shift
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
  const ray = new T.Raycaster()
  const inverse = new T.Matrix4()
    .makeRotationY(-p.rot * rad)
    .setPosition(p.x, 0, p.z)
    .invert()
  const frame = inverse.clone().invert()
  return {
    down(x, z, from) {
      ray.set(new T.Vector3(x, from, z).applyMatrix4(frame), new T.Vector3(0, -1, 0))
      return ray.intersectObjects(scene.children)[0]?.point.y
    },
    tris: scene.children.reduce(
      (sum, o) =>
        sum + (o.count * (o.geometry.index?.count ?? o.geometry.attributes.position.count)) / 3,
      0,
    ),
    hit(x, y) {
      ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - (y * 2) / 1899), camera)
      const r = ray.intersectObjects(scene.children)[0]
      return r?.point.applyMatrix4(inverse)
    },
  }
}

test('La Corne d’Or · May tower tips, four pointed lights and open piles', () => {
  const { hit, tris } = restaurant('78', corne)
  assert(tris < 4000)
  for (const [x, y] of [
    [380, 280],
    [727, 313],
  ]) {
    const top = Array.from({ length: 11 }, (_, i) => hit(x - 5 + i, y + 10)).filter(Boolean)
    assert(top.length >= 1 && top.some((q) => q.y > 19.1))
    assert(!hit(x, y - 5))
  }
  for (const [x, y] of [
    [436, 712],
    [517, 715],
    [593, 718],
    [671, 721],
  ]) {
    assert(hit(x, y - 5).z > 13.39)
    assert(hit(x + 4, y + 11).z < 13.3)
  }
  for (const x of [388, 470, 547, 629, 704]) {
    const base = Array.from({ length: 9 }, (_, i) => hit(x - 4 + i, 922)).filter(Boolean)
    assert(base.some((q) => q.z > 15.5))
  }
  for (const x of [437, 517, 592, 670]) assert((hit(x, 860)?.z ?? 0) < 15)
  assert(walkable(-125, -54))
  assert(flightFloor(-110, -28) <= -4)
})

test('La Tamise · stepped flights, an open recess and continuous landing under the awning', () => {
  const { hit, down, tris } = restaurant('76', tamise)
  assert(tris < 11000)
  for (const x of [1200, 1340, 1510, 1620]) {
    assert(!hit(x, 690))
    assert(hit(x, 750).y > 3.12)
  }
  assert(hit(1513, 856).z > 10.5)
  assert(hit(1539, 911).z < 8.57)
  assert(hit(1490, 920).z > 9)
  for (const x of [1298, 1705]) assert(hit(x, 960).z > 10.5)
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 34; i++) {
      const x = -1.99 + sign * (1.34 + 0.2875 * (i + 0.5) + (i < 17 ? 0 : 1.54))
      assert(Math.abs(down(x, 10.8, 0.36) + i * 0.175) < 0.001)
    }
    assert(Math.abs(down(-1.99 + sign * 7.01, 10.8, 0.36) + 2.975) < 0.001)
  }
  for (let i = 0; i <= 28; i++) assert(Math.abs(down(-1.99, 8.45 + i * 0.1, 0.36)) < 0.06)
  assert(flightFloor(-64, -30) <= -3)
})

test('Both river fronts keep pedestrians out of their side walls', () => {
  for (const [ref, west, east] of [
    ['78', -9.12, 6.98],
    ['76', -11.18, 10.14],
  ]) {
    const p = places.find((p) => p.ref === ref && p.d > 20)
    const m = new T.Matrix4().makeRotationY(-p.rot * rad).setPosition(p.x, 0, p.z)
    for (let z = -8; z <= 8; z += 0.25)
      for (const x of [west - 0.43, east + 0.43]) {
        const q = new T.Vector3(x, 0, z).applyMatrix4(m)
        assert(!walkable(q.x, q.z), ref + ' side ' + x + ',' + z)
      }
  }
})
