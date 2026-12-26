import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { quay } from '../src/places/quays/quay.ts'

test('The north apron and bore share one paving surface and lose sky all the way to the skew', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const floors = ['Steps to the north quay', 'Northwest threshold', 'Bridge bearings'].map((name) =>
    scene.getObjectByName(name),
  )
  const down = new T.Vector3(0, -1, 0)
  function sample(d, lateral) {
    const eye = new T.Vector3(-23.387 + d, -5.7, -58.707 + lateral)
    const [hit] = new T.Raycaster(eye, down, 0, 0.35).intersectObjects(floors, false)
    assert.ok(hit && hit.face.normal.y > 0.99 && Math.abs(hit.point.y + 5.95) < 0.005)
    const { a, b, c } = hit.face
    const color = T.Triangle.getInterpolatedAttribute(
      hit.object.geometry.attributes.color,
      a,
      b,
      c,
      hit.barycoord,
      new T.Vector3(),
    )
    return { uv: hit.uv, tone: color.x, sky: color.z }
  }
  for (const x of [-2.82, -1, 0.13, 1, 2.82]) {
    const a = sample(-0.001, x)
    const b = sample(0.001, x)
    assert.ok(a.uv.distanceTo(b.uv) < 0.003)
    assert.ok(Math.abs(a.tone - b.tone) < 0.001 && Math.abs(a.sky - b.sky) < 0.001)
    const levels = [-4, -1, 0.001, 2, 5, 8, 12, 15.99].map((d) => sample(d, x).sky)
    assert.ok(levels[0] > 0.8 && Math.abs(b.sky - 0.5) < 0.01)
    assert.ok(levels.every((v, i) => v > 0 && (!i || v <= levels[i - 1] + 0.001)))
    assert.ok(Math.abs(levels.at(-1) - sample(16.01, x).sky) < 0.005)
  }
})
