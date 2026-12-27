import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { britishPlaster } from './britishScene.mjs'
import { britishFrame } from '../src/places/britain/metal.ts'
import { lens } from './galleryRoof.mjs'
import { britishCrown } from '../src/places/britain/crown.ts'

test('Britain · folded crest and returned pendants fit both exposures', () => {
  const scene = new T.Scene()
  britishCrown(scene)
  scene.updateMatrixWorld()
  assert.equal(scene.children.length, 1)
  const mesh = scene.children[0]
  const {
    index,
    attributes: { position, normal },
  } = mesh.geometry
  assert.ok(index.count / 3 < 5000)
  const tri = new T.Triangle(),
    face = new T.Vector3()
  let area = 1
  for (let i = 0; i < index.count; i += 3) {
    tri.a.fromBufferAttribute(position, index.getX(i))
    tri.b.fromBufferAttribute(position, index.getX(i + 1))
    tri.c.fromBufferAttribute(position, index.getX(i + 2))
    area = Math.min(area, tri.getArea())
    tri.getNormal(face)
    for (let k = 0; k < 3; k++)
      assert.ok(face.dot(tri.a.fromBufferAttribute(normal, index.getX(i + k))) > -0.001)
  }
  assert.ok(area > 1e-9)
  for (let i = 0; i < normal.count; i++)
    assert.ok(Math.abs(tri.a.fromBufferAttribute(normal, i).length() - 1) < 1e-5)
  const camera = [lens('A45534'), lens('A45536')]
  const peaks = []
  for (let i = 0; i < position.count; i++) {
    const p = new T.Vector3().fromBufferAttribute(position, i)
    if (p.y < 13.18 || p.z < 0.2 || Math.abs(p.x) > 3.6) continue
    if (peaks.some((other) => Math.abs(other.x - p.x) < 0.04)) continue
    peaks.push(p)
  }
  peaks.sort((a, b) => a.x - b.x)
  assert.equal(peaks.length, 21)
  const project = (p, c) => {
    const q = p.clone().applyMatrix4(mesh.matrixWorld).project(camera[c])
    return [(1 + q.x) * 1280, (1 - q.y) * 950]
  }
  // Every other measured apex and the central three. The leftmost tip
  // in A45536 may be the adjacent return. Keep this larger error visible.
  const selected = [0, 1, 3, 5, 7, 9, 10, 11, 13, 15, 17, 19, 20]
  const photo = [
    [
      [826, 366],
      [853, 367],
      [914, 354],
      [982, 348],
      [1049, 343],
      [1117, 343],
      [1152, 341],
      [1187, 340],
      [1254, 340],
      [1320, 342],
      [1384, 343],
      [1446, 351],
      [1475, 362],
    ],
    [
      [1690, 103],
      [1723, 109],
      [1782, 115],
      [1841, 128],
      [1894, 147],
      [1947, 164],
      [1974, 176],
      [1998, 186],
      [2044, 209],
      [2090, 231],
      [2130, 258],
      [2171, 288],
      [2190, 301],
    ],
  ]
  for (const c of [0, 1]) {
    const errors = selected.map((j, i) => {
      const [x, y] = project(peaks[j], c),
        [u, v] = photo[c][i]
      return [x - u, y - v]
    })
    const rms = Math.sqrt(errors.reduce((a, [x, y]) => a + x * x + y * y, 0) / errors.length)
    console.log(
      'Britain folded crest',
      camera[c].name || ['A45534', 'A45536'][c],
      rms.toFixed(1),
      'px RMS',
    )
    assert.ok(rms < (c === 0 ? 12 : 28))
  }
  // Test through the finished geometry. A missing side wall can project
  // the correct outline while leaving open sky between the ribs and roll.
  const ray = new T.Raycaster()
  function cast(x, y) {
    ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - y / 950), camera[1])
    return ray.intersectObject(mesh)[0]
  }
  // First dark pixel below 132 in the 5-row mean in the native scan.
  const profile = [
    [1476, 115],
    [1463, 124],
    [1454, 136],
    [1449, 145],
    [1441, 160],
    [1434, 180],
    [1432, 190],
    [1426, 200],
    [1418, 215],
    [1413, 230],
    [1410, 250],
  ]
  let sum = 0
  for (const [u, v] of profile) {
    let x = u - 18
    while (x < u + 18 && !cast(x, v)) x++
    assert.ok(Math.abs(x - u) < 15)
    sum += (x - u) ** 2
    // Probe actual material between the projecting bead and the corner.
    for (let a = x + 3; a <= 1498; a += 6) assert.ok(cast(a, v), `open rolled return at ${a},${v}`)
  }
  const error = Math.sqrt(sum / profile.length)
  console.log('A45536 rolled return', error.toFixed(1), 'px RMS, triangles', index.count / 3)
  assert.ok(error < 10)

  // The corners below step back three times, each step in front of its drops.
  const built = britishPlaster(britishFrame())
  for (const sign of [-1, 1])
    for (const [i, depth] of [0.78, 0.55, 0.55, 0.39, 0.39, 0.295].entries()) {
      ray.set(
        new T.Vector3(sign * 4.4, 10.238, -0.075 - 0.235 * i).applyMatrix4(mesh.matrixWorld),
        new T.Vector3(-sign, 0, 0).transformDirection(mesh.matrixWorld),
      )
      const hit = ray.intersectObjects(built, false)[0]
      assert.ok(Math.abs(hit?.distance - depth) < 0.012, sign + ' ' + i)
    }
})
