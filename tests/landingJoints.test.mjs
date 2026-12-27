import { test } from 'node:test'
import { quay } from '../src/places/quays/quay.ts'
import assert from 'node:assert/strict'
import * as T from 'three'

// Southwest landing in metres. Use the straight frame for the mitre and
// the turned frame for the cut. Radiating all probes about the last post
// would miss the cut, which lies 135 mm farther along the row.
function checkLandingJoints(scene) {
  const coping = scene.getObjectByName('Landing bollard')
  const bed = scene.getObjectByName('Bridge bearings')
  const paving = scene.getObjectByName('Western paving')
  const passage = scene.getObjectByName('Western passage')
  const parts = [coping, bed, paving]
  const axis = new T.Vector3(0, 1, 0)
  const down = new T.Vector3(0, -1, 0)
  const ray = new T.Raycaster()
  ray.layers.enableAll()
  const turn = 0.795
  const cut = 6.585
  const frame = coping.parent
  const offsets = [-50, -22, -4, -2, 0, 2, 4, 22, 50]
  for (const s of [turn, cut]) {
    const at = (mm, y, d) => {
      const p = new T.Vector3(s + mm / 1000 - turn, y, d)
      if (s === cut) p.applyAxisAngle(axis, Math.atan(0.092))
      p.x += turn
      return frame.localToWorld(p)
    }
    for (const mm of offsets) {
      // 144 rays. Both sides and centre of each joint, including the
      // bevels and continuation onto the pavement and lower ledge.
      for (const d of [-0.31, -0.27, 0, 0.22, 0.27, 0.31, 0.4, 0.55]) {
        ray.set(at(mm, 0.16, d), down)
        ray.far = 0.33
        const hit = ray.intersectObjects(parts, false)[0]
        const where = 'Landing joint ' + [s, mm, d]
        assert.ok(hit && hit.face.normal.y > 0, where + ' open')
        const y = 0.16 - hit.distance
        assert.ok(s === turn ? Math.abs(y) < 0.02 : y < -0.09, where + ' height ' + y)
        if (s === cut && mm >= 22) {
          assert.ok(y < -0.12 && hit.object !== coping, where + ' apron blocked')
        }
        if (d <= 0.31 && (mm <= -22 || (s === turn && mm >= 22))) {
          assert.equal(hit.object.name, coping.name, where + ' missing cap')
          assert.ok(Math.abs(y - (s === turn ? 0.014 : -0.107)) < 0.005, where + ' loose bed')
        }
      }
      // Look from the river immediately beneath the ledge down to
      // 15 mm above water. Reject a hit on a more distant wall.
      for (const y of [-0.18, -0.26, -0.83, -1.68, -2.035]) {
        const start = at(mm, y, -1.6)
        ray.set(start, at(mm, y, 0).sub(start).normalize())
        ray.far = 1.25
        const hit = ray.intersectObject(bed, false)[0]
        const front = s === turn ? 0.73 : 1.19
        assert.ok(hit && Math.abs(hit.distance - front) < 0.03, 'Landing backing ' + [s, mm, y])
      }
    }
  }

  // The paving ends directly at the foot of the wall. Its backing
  // continues 6 mm behind the face, even below the lowest stone.
  const into = new T.Vector3(0, 0, -1).transformDirection(passage.matrixWorld)
  for (const x of [-5.397, -5.37, -5.363, -5.36, -5.32, -4.906, -3.35]) {
    const eye = passage.localToWorld(new T.Vector3(x, -5.82, 0.252))
    ray.set(eye, down)
    ray.far = 0.3
    const foot = ray.intersectObjects(parts, false)[0]
    assert.ok(foot, 'No course under wall at ' + x)
    for (const y of [foot.point.y + 0.001, -6.101, -6.165]) {
      ray.set(passage.localToWorld(new T.Vector3(x, y, 0.255)), into)
      ray.far = 0.014
      assert.ok(ray.intersectObject(passage, false).length, 'Gap below plinth ' + [x, y])
    }
  }
}

test('Southwest landing · 144 vertical, 90 river-side and 28 plinth probes', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial(), new T.Texture())
  scene.updateMatrixWorld()
  checkLandingJoints(scene)
})

test('The western curb leaves the coping proud and a 150 mm exposed road face', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial(), new T.Texture())
  scene.updateMatrixWorld()
  const coping = scene.getObjectByName('Landing bollard')
  const road = scene.getObjectByName('Western paving')
  const ray = new T.Raycaster()
  ray.layers.enableAll()
  const down = new T.Vector3(0, -1, 0)
  for (const x of [-9.05, -8.21, -6.32, -5.08, -4.14]) {
    const top = (d) => {
      ray.set(coping.parent.localToWorld(new T.Vector3(x, 0.23, d)), down)
      const hits = ray.intersectObjects([coping, road])
      assert.ok(hits.length > 0, 'Missing surface ' + [x, d])
      return hits[0]
    }
    assert.equal(top(0.32).object.name, coping.name, x)
    const lip = top(0.82),
      toe = top(1.165)
    assert.equal(lip.object.name, road.name, x)
    assert.equal(toe.object.name, road.name, x)
    const rise = lip.point.y - toe.point.y
    assert.ok(rise > 0.124 && rise < 0.171, 'Exposed curb height ' + [x, rise])
  }
})
