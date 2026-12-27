import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { belgium } from '../src/places/belgium/belgium.ts'
import { places, rad, groundHeight, walkable, belgianSteps } from '../src/world/model.ts'
import { group, flush } from '../src/kit/kit.ts'
import { belgianAvenue as lens } from '../tools/studies.mjs'

const site = places.find((p) => p.ref === '75')
const scene = new T.Scene()
group(site.x, 0, site.z, site.rot, belgium)
flush(scene, new T.MeshStandardMaterial())
scene.updateMatrixWorld()
const frame = new T.Matrix4().makeRotationY(-site.rot * rad).setPosition(site.x, 0, site.z)
const point = (x, y, z) => new T.Vector3(-belgianSteps.front - z, y, x).applyMatrix4(frame)
const ray = new T.Raycaster()
function first(from, to) {
  ray.set(from, to.clone().sub(from).normalize())
  return ray.intersectObjects(scene.children)[0]?.point
}
test('Belgique · continuous stair approach to each of the three reveals', () => {
  for (const x of [-2.39, 0, 2.39]) {
    for (let i = 0; i < 5; i++) {
      const depth = belgianSteps.foot - (i + 0.5) * belgianSteps.tread
      const p = point(x, 0, depth)
      assert(walkable(p.x, p.z))
      const hit = first(point(x, 3, depth), p)
      assert(Math.abs(hit.y - belgianSteps.rise * (i + 1)) < 1e-4)
      assert(Math.abs(hit.y - groundHeight(p.x, p.z)) < 1e-4)
    }
    const door = first(point(x, 2, 3), point(x, 2, -4))
    assert(door.distanceTo(point(x, 2, 0)) > 1.22)
    assert(!walkable(door.x, door.z))
  }
})
test('A47136S · hall, upper cornice and rear tower share one oblique projection', () => {
  const cam = new T.PerspectiveCamera(lens.fov, lens.aspect, 0.12, 2500)
  cam.projectionMatrix.elements[9] = 2 * lens.shift
  cam.rotation.set(0, -lens.yaw * rad, 0, 'YXZ')
  cam.position.set(lens.x, lens.eye + groundHeight(lens.x, lens.z), lens.z)
  cam.updateMatrixWorld()
  const { half, front, back } = belgianSteps.tower
  for (const [x, z, h, u, v] of [
    [-4.17, -1.14, 10.58, 183, 234],
    [4.17, -1.14, 10.58, 358, 200],
    [-half, front, 19.84, 529, 179],
    [half, front, 19.84, 724, 147],
    [half, back, 19.84, 765, 166],
  ]) {
    const p = point(x, h, z)
    const hit = first(p.clone().add(new T.Vector3(0, 1.3, 0)), p)
    assert(hit && Math.abs(hit.y - h) < 1.26, 'Missing cornice')
    const q = p.project(cam)
    assert(Math.hypot(450 * (q.x + 1) - u, (450 / lens.aspect) * (1 - q.y) - v) < 8)
  }
})
