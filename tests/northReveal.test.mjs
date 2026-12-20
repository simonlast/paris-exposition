import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { northwest } from '../src/northQuay.ts'

test('Rol 751 · diagonal splay meets both jambs and leaves the right passage open', () => {
  const scene = new T.Scene()
  northwest(scene, new T.Mesh(), new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const shell = scene.getObjectByName('North gate')
  const iron = scene.getObjectByName('North landing grille')
  const ray = new T.Raycaster()
  ray.layers.enableAll()
  function hit(objects, x, y, z, dx, dy, dz) {
    ray.set(
      shell.localToWorld(new T.Vector3(x, y - 5.95, z)),
      new T.Vector3(dx, dy, dz).transformDirection(shell.matrixWorld),
    )
    const [first] = ray.intersectObjects(objects, false)
    assert.ok(first, 'Missing surface at ' + [x, y, z])
    return first
  }
  function bore(z) {
    const left = hit([shell], 0, 1.55, z, -1, 0, 0).distance
    const right = hit([shell], 0, 1.55, z, 1, 0, 0).distance
    const top = hit([shell], 0, 1, z, 0, 1, 0)
    return { width: left + right, height: top.distance + 1, top }
  }
  const face = bore(-0.025),
    mid = bore(-0.32),
    throat = bore(-0.67)
  for (const key of ['width', 'height']) {
    assert.ok(face[key] > mid[key] && mid[key] > throat[key])
    assert.ok(throat[key] / face[key] > 0.69 && throat[key] / face[key] < 0.85)
  }
  const sky = (b) => b.top.object.geometry.attributes.color.getZ(b.top.face.a)
  assert.ok(sky(mid) > sky(throat) && sky(throat) > 0)
  function contact(y, dx, dy) {
    const lining = hit([shell], 0, y, -0.67, dx, dy, 0).distance
    const frame = 2.2 - hit([iron], dx * 2.2, y + dy * 2.2, -0.67, -dx, -dy, 0).distance
    assert.ok(frame >= lining - 0.001 && frame - lining < 0.035, 'Contact ' + [y, dx, dy, lining, frame])
  }
  for (const side of [-1, 1]) {
    for (const y of [0.16, 1.58, 2]) contact(y, side, 0)
    contact(2.09, side * 0.6, 0.8)
  }
  contact(2.09, 0, 1)
  for (const y of [0.28, 1.6, 2]) {
    const end = hit(
      [shell, iron, scene.getObjectByName('Steps to the north quay')],
      0.85,
      y,
      0.4,
      0,
      0,
      -1,
    )
    assert.ok(end.distance > 8, 'Inner opening blocked by ' + end.object.name + ' at ' + end.distance)
  }
})
