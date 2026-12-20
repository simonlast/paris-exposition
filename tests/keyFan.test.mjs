import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { keyCasting } from '../src/keyCasting.ts'
import { groundHeight } from '../src/model.ts'
import { projectMesh, silhouette } from '../src/scoring/projection.ts'

function plate(id, region) {
  const row = readFileSync('research/bridge-survey/cartouche/poses.csv', 'utf8')
    .split('\n')
    .find((r) => r.startsWith(id + ','))
  const [, width, height, x, y, z, yaw, pitch, roll, fov, shift] = row.split(',').map(Number)
  const lens = {
    x,
    eye: y - groundHeight(x, z),
    z,
    yaw,
    pitch,
    roll,
    fov,
    shift,
    aspect: width / height,
  }
  const crop = { width, height, ...region }
  return { lens, crop }
}

test('The throat stays closed in the two modern projections', () => {
  const g = keyCasting()
  g.userData.marks = {}
  for (const { lens, crop } of [
    plate('c10', { x: 2380, y: 766, w: 306, h: 236 }),
    plate('b2', { x: 2370, y: 1079, w: 258, h: 248 }),
  ]) {
    const pixels = silhouette(projectMesh(new T.Mesh(g), lens, crop), crop)
    assert.ok(pixels.every(Boolean), 'Daylight between shell and outer scroll')
  }
})

// Slice the actual exposed metal at 2 mm intervals across the three middle
// lands. Locate each tip by first hit from the river, independent of topology.
function crests(tree, y) {
  const line = []
  const ray = new T.Ray(new T.Vector3(-23, y, 0), new T.Vector3(1, 0, 0))
  for (let i = 0; i <= 185; i++) {
    ray.origin.z = 2 + i * 0.002
    line.push(tree.raycastFirst(ray).point)
  }
  const peaks = line.filter((p, i) => p.x < line[i - 1]?.x && p.x <= line[i + 1]?.x)
  assert.equal(peaks.length, 3, 'Expected three central ridges at y=' + y)
  return peaks
}

test('The lands converge behind the crown in both views', () => {
  const tree = new MeshBVH(keyCasting())
  const vertices = Array.from({ length: 12 }, (_, i) => crests(tree, 2.615 + 0.02 * i)).flat()
  const g = new T.BufferGeometry().setFromPoints(vertices)
  g.setIndex([])
  g.userData.marks = {}
  for (const [id, region, marks] of [
    [
      'b2',
      { x: 2036, y: 824, w: 708, h: 578 },
      [
        [386, 271, 432, 363],
        [439, 241, 467, 340],
        [497, 267, 508, 343],
      ],
    ],
    [
      'c10',
      { x: 2330, y: 655, w: 475, h: 420 },
      [
        [163, 137, 193, 204],
        [224, 142, 224, 193],
        [270, 135, 257, 199],
      ],
    ],
  ]) {
    const { lens, crop } = plate(id, region)
    const { points } = projectMesh(new T.Mesh(g), lens, crop)
    const errors = []
    const trace = marks.map(([x, y, u, v], i) => {
      const track = points.filter((_, k) => k % 3 === i)
      function at(row) {
        const j = track.findIndex(([, h]) => h <= row)
        assert.ok(j > 0, id + ' sample outside land at ' + row)
        const [[a, b], [c, d]] = track.slice(j - 1, j + 1)
        return a + ((c - a) * (row - b)) / (d - b)
      }
      // Only the inner part of each observed run crosses all 12 slices.
      const [top, bottom] = id === 'b2' ? [284, 337] : [145, 193]
      const expected = (h) => x + ((u - x) * (h - y)) / (v - y)
      const a = at(top),
        b = at(bottom)
      errors.push(a - expected(top), b - expected(bottom))
      return (b - a).toFixed(1)
    })
    const rms = Math.sqrt(errors.reduce((s, e) => s + e * e, 0) / errors.length)
    console.log(id, 'fan RMS', rms.toFixed(1), 'px, horizontal runs', trace)
    assert.ok(rms < 10, id + ' land centrelines ' + errors.map((e) => e.toFixed(1)))
  }
})
