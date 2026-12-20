import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { quay } from '../src/quay.ts'

test('Rol 751 · the splayed vault narrows onto the iron frame without blocking the right opening', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const bank = scene.getObjectByName('North quay')
  const shell = scene.getObjectByName('North gate')
  const reveal = scene.getObjectByName('Steps to the north quay')
  const iron = scene.getObjectByName('North landing grille')
  const ray = new T.Raycaster()
  ray.layers.enableAll()
  function hit(objects, x, y, z, dx, dy, dz) {
    ray.set(
      bank.localToWorld(new T.Vector3(x, y - 6.974, z)),
      new T.Vector3(dx, dy, dz).transformDirection(bank.matrixWorld),
    )
    const [first] = ray.intersectObjects(objects, false)
    assert.ok(first, 'Missing surface at ' + [x, y, z])
    return first
  }
  // Rol y3119–3375 compared with y3175–3372. Allow for perspective and
  // the foreground cart. The 2014 image also shows the sloped return.
  const stone = [shell, reveal]
  function bore(z) {
    const left = hit(stone, 0, 1.55, z, -1, 0, 0).distance
    const right = hit(stone, 0, 1.55, z, 1, 0, 0).distance
    const centre = (right - left) / 2
    const top = hit(stone, centre, 1, z, 0, 1, 0)
    return { width: right + left, height: top.distance + 1, centre, top }
  }
  const face = bore(-0.12),
    mid = bore(-0.75),
    throat = bore(-1.3)
  for (const key of ['width', 'height']) {
    assert.ok(face[key] > mid[key] && mid[key] > throat[key])
    assert.ok(throat[key] / face[key] > 0.69 && throat[key] / face[key] < 0.85)
  }
  assert.ok(throat.centre - face.centre > 0.13 && throat.centre - face.centre < 0.39)
  const sky = (b) => b.top.object.geometry.attributes.color.getZ(b.top.face.a)
  assert.ok(sky(mid) > sky(throat) && sky(throat) > 0)
  // Shoot outward from the opening toward stone, then inward from the
  // other side of the frame to check embedment on both jambs and head.
  function contact(y, dx, dy) {
    const x = throat.centre
    const lining = hit([reveal], x, y, -1.3, dx, dy, 0).distance
    const frame = 2.2 - hit([iron], x + dx * 2.2, y + dy * 2.2, -1.3, -dx, -dy, 0).distance
    assert.ok(frame >= lining - 0.001 && frame - lining < 0.035)
  }
  for (const side of [-1, 1]) {
    for (const y of [0.16, 1.58, 2]) contact(y, side, 0)
    contact(2.17, side * 0.6, 0.8)
  }
  contact(2.17, 0, 1)
  for (const y of [0.28, 1.6, 2]) {
    const end = hit([...stone, iron], 0.85, y, 0.4, 0, 0, -1)
    assert.ok(end.distance > 8)
  }
})
