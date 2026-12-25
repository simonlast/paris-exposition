import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { keyCasting } from '../src/places/bridge/keyCasting.ts'
import { groundHeight } from '../src/world/model.ts'
import { projectMesh } from '../src/archive/scoring/projection.ts'

// Stations from matching the three dark seams on the upright fan of
// the cartouche. Columns are z in metres and two native-crop x,y pairs.
const seams = [
  [1.894, 113, 106, 103, 101],
  [1.974, 138, 91, 134, 85],
  [2.023, 154, 89, 152, 87],
  [2.125, 188, 77, 190, 69],
  [2.198, 213, 74, 214, 66],
  [2.255, 233, 83, 237, 72],
  [2.325, 256, 91, 258, 95],
  [2.392, 278, 88, 282, 95],
  [2.456, 300, 100, 306, 108],
]

function recess(tree, z) {
  const ray = new T.Ray(new T.Vector3(-23, 0, z), new T.Vector3(1, 0, 0))
  const line = []
  for (let k = 0; k <= 120; k++) {
    ray.origin.y = 2.85 + 0.002 * k
    line.push(tree.raycastFirst(ray)?.point)
  }
  const seam = line.filter((p, i) => p && p.x < -20.6 && p.x > line[i - 1]?.x && p.x >= line[i + 1]?.x)
  assert.equal(seam.length, 1, 'One seam at ' + z)
  const i = line.indexOf(seam[0])
  for (const j of [-10, 10])
    assert.ok(seam[0].x - line[i + j].x > 0.005, 'Both lips must stand proud of the seam at ' + z)
  return seam[0]
}

test('Both rim lips stand forward over the western flutes', () => {
  const tree = new MeshBVH(keyCasting())
  const g = new T.BufferGeometry().setFromPoints(seams.map(([z]) => recess(tree, z)))
  g.setIndex([])
  g.userData.marks = {}
  for (const [id, x0, y0, offset] of [
    ['c10', 2330, 655, 1],
    ['b2', 2296, 944, 3],
  ]) {
    const row = readFileSync('research/bridge-survey/cartouche/poses.csv', 'utf8')
      .split('\n')
      .find((r) => r.startsWith(id + ','))
    const [, width, height, x, y, z, yaw, pitch, roll, fov, shift] = row.split(',').map(Number)
    const m = { x, eye: y - groundHeight(x, z), z, yaw, pitch, roll, fov, shift, aspect: width / height }
    const { points } = projectMesh(new T.Mesh(g), m, { width, height, x: x0, y: y0, w: 380, h: 210 })
    const errors = points.map(([u, v], i) => Math.hypot(u - seams[i][offset], v - seams[i][offset + 1]))
    const rms = Math.sqrt(errors.reduce((sum, e) => sum + e * e, 0) / errors.length)
    console.log(
      id,
      'rim RMS',
      rms.toFixed(2),
      'px',
      errors.map((e) => e.toFixed(1)),
    )
    assert.ok(rms < 10 && Math.max(...errors) < 16)
  }
})
