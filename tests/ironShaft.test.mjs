import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { lens } from './galleryRoof.mjs'
import { bridgeCasting, ironPitch, underBridge } from '../src/places/bridge/bridgeIron.ts'
import { bridgePoint, railOffset } from '../src/archive/surveys/bridgeSurvey.ts'

const mesh = new T.Mesh(bridgeCasting(underBridge), new T.MeshBasicMaterial({ side: T.DoubleSide }))
// Intersect the modelled upright's vertical generators with a horizontal scan line.
function post(j) {
  const b = j * ironPitch + Math.sign(j) * (Math.abs(j) === 14 ? 0.45 : Math.abs(j) >= 12 ? 0.225 : 0)
  const p = mesh.geometry.attributes.position
  const box = new T.Box3()
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(Math.abs(p.getZ(i) + b) - 0.0785) > 0.0001 || p.getX(i) < 19.3 || p.getX(i) > 19.7)
      continue
    box.expandByPoint(new T.Vector3().fromBufferAttribute(p, i))
  }
  assert.ok(!box.isEmpty(), 'Missing narrow upright ' + j)
  return box
}

function section({ min, max }, camera, w, h, row) {
  const pixels = []
  for (const x of [min.x, max.x])
    for (const z of [min.z, max.z]) {
      const q = bridgePoint((-x * railOffset) / 19.78, -z)
      const line = [min.y, max.y].map((y) => new T.Vector3(q.x, y, q.z).project(camera))
      const [a, b] = line
      const t = (1 - (2 * row) / h - a.y) / (b.y - a.y)
      assert.ok(t > 0 && t < 1, 'Scan row must cross actual metal')
      pixels.push(((1 + a.x + t * (b.x - a.x)) * w) / 2)
    }
  const lo = Math.min(...pixels),
    hi = Math.max(...pixels)
  return { centre: (lo + hi) / 2, width: hi - lo }
}

test('End uprights agree with the measured narrow sections in Rol and Léon', () => {
  const rol = lens('751'),
    leon = lens('A73764X')
  const controls = [
    [12, 3552, 5703, 36, 1031.5, 1430.68],
    [13, 3673, 6129, 40, 1043.5, 1513.93],
    [14, 3876, null, null, 1054.5, 1606.02],
  ]
  let square = 0
  for (const [j, row, centre, width, second, mark] of controls) {
    const box = post(j)
    if (centre !== null) {
      const fit = section(box, rol, 8470, 6167, row)
      // Shared horizontal bias is 27–37 px on the neighbouring large posts.
      assert.ok(Math.abs(fit.centre - centre) < 50, 'Rol station ' + j)
      assert.ok(Math.abs(fit.width - width) < 2.1, 'Rol width ' + j)
    }
    square += (section(box, leon, 2560, 1899, second).centre - mark) ** 2
  }
  assert.ok(Math.sqrt(square / controls.length) < 1.25, 'Léon narrow shaft RMS')
})

test('Narrow uprights engage the fascia, arch and channel at both ends of the span', () => {
  const ray = new T.Raycaster()
  for (const sign of [-1, 1]) {
    // The continuous longitudinal channel still lines up with unshifted posts.
    assert.ok(Math.abs(post(sign * 11).getCenter(new T.Vector3()).x - 19.55) < 0.001)
    for (const j of [12, 13, 14]) {
      const { min, max } = post(sign * j),
        z = (min.z + max.z) / 2
      assert.ok(max.x > 19.515 && min.x < 19.49, 'Flange overlap ' + j)
      // Start inside the flange near each cap, beyond the intermediate
      // webs. Both the curved fascia and inclined rib must cross the shaft.
      ray.set(new T.Vector3(19.508, max.y - 0.075, z), new T.Vector3(0, 1, 0))
      const [head] = ray.intersectObject(mesh)
      assert.ok(head && max.y - head.point.y > 0.025, 'Fascia ' + j)
      ray.set(new T.Vector3(19.508, min.y + 0.21, z), new T.Vector3(0, -1, 0))
      const [foot] = ray.intersectObject(mesh)
      assert.ok(foot && foot.point.y - min.y > 0.1 && foot.point.y - min.y < 0.16, 'Rib ' + j)
      // Just outside the flange the tie runs through the connecting pad.
      ray.set(new T.Vector3(19.51, max.y - 0.18, z + 0.083), new T.Vector3(0, -1, 0))
      const [pad, upper, lower, underside] = ray.intersectObject(mesh)
      assert.ok(underside && underside.point.y > min.y + 0.2, 'Joint at ' + j)
      assert.ok(Math.abs(pad.point.y - underside.point.y - 0.156) < 0.001)
      assert.ok(Math.abs(upper.point.y - lower.point.y - 0.122) < 0.001)
    }
  }
})
