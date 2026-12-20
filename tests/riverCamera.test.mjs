import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { drift } from '../src/bridgeSurvey.ts'
import { matches } from '../src/matches.ts'
import {
  deckHidesBox,
  deckOcclusionHeight,
  riverBehindDeck,
  reflectCamera,
  waterLevel,
  mirrorScale,
} from '../src/renderer/riverCamera.ts'
import { groundLevel } from '../src/ground.ts'
import { rad, deck, deckSlope, groundHeight } from '../src/model.ts'

test('Seine · shifted plates and walking cameras meet their reflections at the waterline', () => {
  for (const m of [
    ...matches.filter((m) => ['751', 'A73764X'].includes(m.id)),
    { x: -125, z: 10, eye: 7, yaw: 92, pitch: -8, fov: 55, aspect: 1.6, shift: 0 },
    { x: 18, z: 0, eye: 2, yaw: 91, pitch: -36, fov: 70, aspect: 0.5, shift: 0 },
  ]) {
    const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
    camera.position.set(m.x, m.eye, m.z)
    camera.rotation.set(m.pitch * rad, -m.yaw * rad, (m.roll ?? 0) * rad, 'YXZ')
    camera.projectionMatrix.elements[9] = 2 * m.shift
    camera.updateMatrixWorld()
    const mirror = new T.PerspectiveCamera()
    const original = camera.projectionMatrix.clone()
    assert.ok(reflectCamera(camera, mirror))
    assert.ok(original.equals(camera.projectionMatrix))
    for (const r of [13, 38, 118]) {
      const p = new T.Vector3(
        m.x + r * Math.sin(m.yaw * rad),
        waterLevel,
        m.z - r * Math.cos(m.yaw * rad),
      )
      const a = p.clone().project(camera),
        b = p.clone().project(mirror)
      assert.ok(Math.abs(b.x - a.x * mirrorScale) < 1e-8)
      assert.ok(Math.abs(b.y + a.y * mirrorScale) < 1e-8)
      assert.ok(Math.abs(b.z + 1) < 1e-8)
      assert.ok(
        p
          .clone()
          .setY(waterLevel - 0.2)
          .project(mirror).z < -1,
      )
      assert.ok(
        p
          .clone()
          .setY(waterLevel + 0.2)
          .project(mirror).z > -1,
      )
      assert.ok(b.unproject(mirror).distanceTo(p) < 1e-8)
    }
  }
})

test('Visible water remains enabled from the flank, over the Seine, in flight and across the deck', () => {
  for (const [x, z, y, yaw] of [
    [-105, 11, 7, 92],
    [15, 0, 1.72, 75],
    [0, 0, 25, 0],
    [1, 1, 1.72, 90],
    [0, 1, 1.72, 180],
  ]) {
    const c = new T.PerspectiveCamera(55, 1.54, 0.12, 2500)
    c.position.set(x, y + groundHeight(x, z), z)
    c.rotation.y = (yaw * Math.PI) / 180
    c.updateMatrixWorld()
    assert.equal(riverBehindDeck(c), yaw === 180)
  }
})
test('Along the avenue every ray to the open channel crosses the deck first', () => {
  for (let x = -19; x <= 19; x += 0.25)
    for (let z = -43; z <= 43; z += 0.25)
      assert.ok(deck(x, z) + groundLevel(x, z, Math.abs(x) > 6.4) > deckOcclusionHeight)
  const c = new T.PerspectiveCamera(55, 1512 / 982, 0.12, 2500)
  const ray = new T.Vector3()
  let cases = 0
  for (const yaw of [0, 180, 4, 29, 52, 90])
    for (const z of [-21, -4, 0, 12, 21])
      for (const x of [-16, -4, 0, 4, 16])
        for (const shift of [0, 0.18]) {
          c.projectionMatrix.elements[9] = shift
          c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
          c.position.set(x, 1.72 + groundHeight(x, z), z)
          c.rotation.set(0.07, (-yaw * Math.PI) / 180, 0, 'YXZ')
          c.updateMatrixWorld()
          const skip = riverBehindDeck(c)
          if (!shift && !x && !yaw) assert.ok(skip)
          if (!skip) continue
          cases++
          for (let j = 0; j <= 40; j++)
            for (let i = 0; i <= 40; i++) {
              ray
                .set(i / 20 - 1, j / 20 - 1, 0)
                .unproject(c)
                .sub(c.position)
                .normalize()
              if (ray.y >= 0) continue
              const far = ray
                .clone()
                .multiplyScalar((waterLevel - c.position.y) / ray.y)
                .add(c.position)
              if (Math.abs(far.z + 0.1 * far.x) > 57) continue
              const d = (deckOcclusionHeight - c.position.y) / ray.y
              const hit = ray.clone().multiplyScalar(d).add(c.position)
              assert.ok(Math.abs(hit.x) < 19 && Math.abs(hit.z) < 43)
            }
        }
  assert.ok(cases >= 10)
})

test('Reflected shop bounds stay behind the physical slab, including the corners of the far face', () => {
  // Match the 2.03 m deck segments, including their local inclination.
  const point = new T.Vector3()
  const ray = new T.Ray()
  const plane = new T.Plane(new T.Vector3(0, 1, 0), -deckOcclusionHeight)
  let hits = 0,
    misses = 0
  const sign = new T.Box3(new T.Vector3(10.55, 3.65, -6.98), new T.Vector3(11.95, 5.04, -6.97))
  assert.ok(deckHidesBox(new T.Vector3(-103, -23, 10), sign))
  assert.ok(!deckHidesBox(new T.Vector3(-103, 7, 10), sign))
  assert.ok(!deckHidesBox(new T.Vector3(-250, -23, 10), sign))
  const size = new T.Vector3(3.4, 1.6, 2.75)
  for (const from of [-125, -103, -31, 17, 108])
    for (const z of [-60, 10, 42])
      for (const y of [-17, -23, -47]) {
        const eye = new T.Vector3(from, y, z)
        for (const x of [-18, -11, 1, 11, 18])
          for (let end = -60; end <= 60; end += 4)
            for (const h of [1, 3, 5, 9]) {
              const box = new T.Box3().setFromCenterAndSize(new T.Vector3(x, h, end), size)
              if (!deckHidesBox(eye, box)) {
                misses++
                continue
              }
              assert.ok(box.min.y > deckOcclusionHeight)
              for (let k = 0; k < 8; k++) {
                point.set(
                  (k & 1 ? box.min : box.max).x,
                  (k & 2 ? box.min : box.max).y,
                  (k & 4 ? box.min : box.max).z,
                )
                ray.set(eye, point.sub(eye).normalize())
                assert.ok(ray.intersectPlane(plane, point))
                const centre = Math.floor(point.z / 2) * 2 + 1
                point.sub(new T.Vector3(drift * centre, deck(0, centre) - 0.435, centre))
                point.applyAxisAngle(new T.Vector3(1, 0, 0), -deckSlope(centre))
                assert.ok(
                  Math.abs(point.x) < 20 && Math.abs(point.y) < 0.435 && Math.abs(point.z) < 1.015,
                )
                hits++
              }
            }
      }
  assert.ok(hits > 35000 && misses > 5000)
})
