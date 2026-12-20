import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { matches } from '../src/matches.ts'
import { walkable, deck, rad } from '../src/model.ts'
import { inscription, delzaMark } from '../src/lettering.ts'
import { carving } from '../src/carving.ts'

// Landmarks read from uncropped A47195 at 1135 × 1530 and the landscape
// scans at 1180 × 876. Unit of residual is percent of the full image width.
const landmarks = {
  A47195: [
    1135,
    1530,
    [
      [8.415, -25.925, 0.23, 194, 1238],
      [8.415, -22.325, 0.23, 952, 1238],
      [8.415, -24.125, 0.87, 568, 1106],
      [8.415, -24.125, 2.32, 565, 778],
      [8.442, -24.125, 3.49, 568, 542],
      [8.497, -25.502, 4.071, 280, 428],
      [8.497, -22.748, 4.071, 854, 419],
    ],
  ],
  A45530: [
    1180,
    876,
    [
      [8.5, -6.75, 0.174, 320, 789],
      [14, -6.75, 0.174, 701, 806],
      [8.5, -6.75, 5.112, 324, 422],
      [14, -6.75, 5.112, 701, 400],
      [11.25, -6.961, 2.978, 506, 579],
      [14.5, -9.75, 9.045, 768, 150],
      [14.5, -21.25, 9.045, 896, 368],
    ],
  ],
  A47154: [
    1180,
    876,
    [
      [-8.5, 6.75, 0.174, 889, 708],
      [-8.5, 6.75, 5.112, 884, 318],
      [-9.78, 6.75, 0.21, 953, 702],
      [-12.72, 6.75, 0.21, 1110, 700],
      [-11.25, 6.771, 3.129, 1032, 487],
      [-8, 9.75, 9.045, 735, 70],
      [-8, 21.25, 9.045, 460, 282],
    ],
  ],
}
for (const m of matches)
  test(m.id + ' · registered camera and free walking start', () => {
    assert.ok(walkable(m.x, m.z))
    const [width, height, points] = landmarks[m.id]
    const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
    camera.position.set(m.x, deck(m.x, m.z) + m.eye + (Math.abs(m.x) > 6.38 ? 0.174 : 0.044), m.z)
    camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
    camera.projectionMatrix.elements[9] = 2 * m.shift
    camera.updateMatrixWorld()
    const errors = points.map(([x, z, h, u, v]) => {
      const p = new T.Vector3(x, h + deck(x, z), z).project(camera)
      return (Math.hypot((width * (p.x + 1)) / 2 - u, (height * (1 - p.y)) / 2 - v) / width) * 100
    })
    const rms = Math.sqrt(errors.reduce((s, e) => s + e * e, 0) / points.length)
    console.log(m.id, 'RMS', rms.toFixed(2) + '%', 'max', Math.max(...errors).toFixed(2) + '%')
    assert.ok(rms < 2 && Math.max(...errors) < 3.5, errors.join(','))
  })
test('Primary lettering and relief have physical depth', () => {
  const { bars, rim, wires } = delzaMark()
  assert.equal(wires.length, 10)
  for (const g of [
    inscription('L ACROPOLE'),
    inscription('LINA MOUTON', true),
    bars,
    rim,
    ...wires,
    carving(),
  ]) {
    g.computeBoundingBox()
    const box = g.boundingBox
    assert.ok(box.max.z - box.min.z > 0.008)
    assert.ok(g.attributes.normal.array.every(Number.isFinite))
  }
})
