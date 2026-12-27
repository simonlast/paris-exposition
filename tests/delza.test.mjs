import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { workshop } from '../src/places/bridge/shops/boutiques.ts'
import { delzaFrame } from '../src/places/bridge/shops/drapery.ts'
import { matches } from '../src/archive/matches.ts'
import { deck, eastAxis, eastCentral, groundHeight, rad } from '../src/world/model.ts'
import { refine } from '../src/renderer/surfaces.ts'

const parts = []
workshop(
  (g, _mat, _tint, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) => {
    if (y < 2.2 && !(g instanceof T.TubeGeometry && y < 0)) return
    const p = new T.Mesh(refine(g, w, h, d))
    p.position.set(x, y, z)
    p.scale.set(w, h, d)
    p.rotation.set(rx, ry, rz)
    p.updateMatrixWorld()
    parts.push(p)
  },
  { glass: { delza: {}, transom: {} } },
).endShop(true)
const roll = parts.find((p) => p.geometry.name === 'DELZA roll')
const bands = parts.filter((p) => p.geometry.name === 'DELZA band')
const bounds = (p) => new T.Box3().setFromObject(p)
const vertex = (p, i) =>
  new T.Vector3().fromBufferAttribute(p.geometry.attributes.position, i).applyMatrix4(p.matrixWorld)

test('A45530 · warm strips and intervening pale roll project behind the round sign', () => {
  const m = matches.find((m) => m.id === 'A45530')
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, m.roll * rad, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * m.shift
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
  const origin = new T.Vector3(11.25, deck(0, eastAxis - eastCentral.half), delzaFrame.z)
  const ray = new T.Raycaster()
  function at(x) {
    ray.setFromCamera({ x: x / 1280 - 1, y: 1 - 1359 / 950 }, camera)
    ray.ray.origin.sub(origin)
    return ray.intersectObjects(parts)[0].object
  }
  // Native A45530. Avoid the two lower clips and the hidden middle.
  for (const row of [
    [896, 915, 934, 954, 973, 991, 1011],
    [1174, 1195, 1216, 1236, 1257, 1278, 1299],
  ]) {
    for (const [i, x] of row.entries()) {
      assert.ok(bands.includes(at(x)), 'missing band at ' + x)
      if (i) assert.equal(at((row[i - 1] + x) / 2), roll)
    }
  }
  const rear = bounds(parts.find((p) => p.geometry instanceof T.LatheGeometry)).min.z
  const body = bounds(roll)
  assert.ok(bands.length > 14 && body.max.z < rear)
  for (const band of bands) {
    const b = bounds(band)
    assert.ok(b.max.z < rear && b.max.z > body.max.z)
    assert.ok(b.min.x >= body.min.x && b.max.x <= body.max.x)
  }
})

test('DELZA · both lower hook ends buried and both upper hangers seated on the rod', () => {
  const clips = parts.filter((p) => p.geometry instanceof T.TubeGeometry && p.position.y < 0)
  const bar = parts.find((p) => p.geometry instanceof T.CylinderGeometry && p.scale.y > 3)
  const ray = new T.Raycaster()
  assert.equal(clips.length, 4)
  for (const clip of clips) {
    const g = clip.geometry,
      n = g.parameters.radialSegments
    if (vertex(clip, 0).y < 3) {
      for (let i = 0; i < n; i++) {
        const p = vertex(clip, i)
        ray.set(new T.Vector3(p.x, p.y, 0.25), new T.Vector3(0, 0, -1))
        assert.ok(ray.intersectObject(roll)[0].point.z > p.z, 'open cut below roll')
      }
    } else {
      const tail = g.parameters.path.getPoint(0).applyMatrix4(clip.matrixWorld)
      const up = g.parameters.path.getTangent(0)
      ray.set(tail.clone().addScaledVector(up, -0.015), up)
      assert.ok(ray.intersectObject(clip)[0].point.distanceTo(tail) < 1e-5, 'exposed back of clip')
      const inverse = bar.matrixWorld.clone().invert()
      let touches = false
      for (let i = 0; i < g.attributes.position.count; i++) {
        const q = vertex(clip, i).applyMatrix4(inverse)
        if (Math.abs(q.y) < 0.5 && Math.hypot(q.x, q.z) < 1) touches = true
      }
      assert.ok(touches, 'hanger misses bar')
    }
  }
})
