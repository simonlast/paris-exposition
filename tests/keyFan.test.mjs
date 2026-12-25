import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { keyCasting } from '../src/places/bridge/keyCasting.ts'
import { groundHeight } from '../src/world/model.ts'
import { projectMesh, silhouette } from '../src/archive/scoring/projection.ts'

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

test('The two hanging buds stand inside open eyes and above a separate lower lip', () => {
  const g = keyCasting()
  g.userData.marks = {}
  function trial(id, x, y, upper, lower, gaps, solid, limit) {
    const { lens, crop } = plate(id, { x, y, w: 272, h: 320 })
    const mask = silhouette(projectMesh(new T.Mesh(g), lens, crop), crop)
    const hit = (u, v) => !!mask[u + v * crop.w]
    const errors = []
    for (const [pairs, start, step] of [
      [upper, 25, 1],
      [lower, 266, -1],
    ]) {
      for (const [u, v] of pairs) {
        let row = start
        while (row >= 0 && row < crop.h && !hit(u, row)) row += step
        errors.push(row - v)
      }
    }
    const rms = Math.sqrt(errors.reduce((sum, e) => sum + e * e, 0) / errors.length)
    console.log(id, x, 'scroll RMS', rms.toFixed(2), 'px')
    for (const [u, v] of gaps) assert.ok(!hit(u, v), 'blocked aperture ' + [id, x + u, y + v])
    for (const [u, v] of solid) assert.ok(hit(u, v), 'missing scroll ' + [id, x + u, y + v])
    assert.ok(rms < limit, 'scroll contour misses ' + x)
  }
  // Native silhouettes in Chabe01 and artonthefly. Only the upper
  // edge of the south scroll is legible throughout the oblique.
  trial(
    'c10',
    1977,
    660,
    [
      [109, 83],
      [134, 74],
      [155, 75],
      [175, 82],
    ],
    [
      [113, 239],
      [145, 246],
      [168, 244],
      [191, 238],
    ],
    [
      [114, 129],
      [173, 134],
      [147, 211],
    ],
    [
      [138, 121],
      [144, 167],
      [146, 232],
    ],
    9,
  )
  trial(
    'c10',
    2865,
    640,
    [
      [96, 90],
      [110, 78],
      [125, 71],
      [143, 67],
      [165, 69],
      [183, 79],
      [197, 92],
    ],
    [
      [89, 225],
      [103, 233],
      [118, 237],
      [133, 239],
      [148, 239],
      [163, 237],
      [178, 231],
      [193, 218],
    ],
    [
      [115, 121],
      [183, 128],
      [150, 199],
    ],
    [
      [144, 121],
      [145, 172],
      [144, 225],
      [234, 159],
    ],
    10,
  )
  trial(
    'b2',
    2694,
    1024,
    [
      [62, 107],
      [76, 99],
      [90, 94],
      [104, 92],
      [118, 94],
      [132, 99],
      [146, 109],
      [160, 121],
      [174, 140],
      [188, 168],
    ],
    [],
    [
      [140, 179],
      [122, 260],
    ],
    [
      [113, 152],
      [114, 218],
      [212, 217],
    ],
    13,
  )
})
