import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { keyCasting } from '../src/places/bridge/keyCasting.ts'
import { groundHeight } from '../src/world/model.ts'
import { projectMesh, silhouette } from '../src/archive/scoring/projection.ts'

function rows(name, feature) {
  return readFileSync('research/bridge-survey/cartouche/' + name + '.csv', 'utf8')
    .trim()
    .split(/\r?\n/)
    .filter((r) => r.startsWith(feature + ','))
    .map((r) => r.split(',').slice(1).map(Number))
}

// The main cloth is one closed loft, including the reverse but excluding
// its narrow applied seams. Locate it by extent, independent of face order.
function mainsail() {
  const g = keyCasting(),
    indices = g.index.array,
    p = g.attributes.position
  const parent = Array.from({ length: p.count }, (_, i) => i)
  function root(i) {
    if (parent[i] !== i) parent[i] = root(parent[i])
    return parent[i]
  }
  for (let i = 0; i < indices.length; i += 3) {
    const a = root(indices[i])
    parent[root(indices[i + 1])] = a
    parent[root(indices[i + 2])] = a
  }
  const bounds = new Map(),
    v = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    const id = root(i)
    if (!bounds.has(id)) bounds.set(id, new T.Box3())
    bounds.get(id).expandByPoint(v.fromBufferAttribute(p, i))
  }
  const sail = [...bounds].filter(
    ([, { min, max }]) =>
      min.x < -20.83 &&
      min.z > 1.65 &&
      min.z < 1.9 &&
      max.z > 2.4 &&
      max.z < 2.66 &&
      min.y > 1.18 &&
      min.y < 1.4 &&
      max.y > 1.92 &&
      max.y < 2.1,
  )
  assert.equal(sail.length, 1, 'Expected one mainsail component')
  g.setIndex(Array.from(indices).filter((i) => root(i) === sail[0][0]))
  g.userData.marks = {}
  return new T.Mesh(g)
}

const cloth = mainsail()
function mask(id, crop) {
  const [[width, height, x, y, z, yaw, pitch, roll, fov, shift]] = rows('poses', id)
  const m = { x, z, eye: y - groundHeight(x, z), yaw, pitch, roll, fov, shift, aspect: width / height }
  const projection = projectMesh(cloth, m, { width, height, ...crop })
  const { w, h } = crop
  for (const i of projection.indices) {
    const [u, v] = projection.points[i]
    assert.ok(u > 1 && u < w - 1 && v > 1 && v < h - 1, 'Clipped ' + id + ' sail')
  }
  return silhouette(projection, crop)
}

function check(id, errors, rms, worst) {
  const mean = Math.sqrt(errors.reduce((s, e) => s + e * e, 0) / errors.length)
  const max = Math.max(...errors.map(Math.abs))
  const summary = id + ' sail in native px, RMS ' + mean.toFixed(2) + ', peak ' + max.toFixed(2)
  console.log(summary)
  assert.ok(mean <= rms && max <= worst, summary + ' at ' + errors.map((e) => e.toFixed(1)))
}

test('Main cloth meets the ten traced c10 sail edges', () => {
  const crop = { x: 2260, y: 990, w: 465, h: 430 }
  const { x, y, w, h } = crop,
    pixels = mask('c10', crop)
  const scale = rows('poses', 'c10')[0][0] / 1380 // trace preview width
  const marks = rows('traces', 'sail edge')
  assert.equal(marks.length, 10)
  const errors = marks.map(([, u, v]) => {
    let best = Infinity
    for (let i = w; i < w * (h - 1); i++) {
      if (!pixels[i] || (pixels[i - 1] && pixels[i + 1] && pixels[i - w] && pixels[i + w])) continue
      best = Math.min(
        best,
        (x + (i % w) + 0.5 - u * scale) ** 2 + (y + Math.floor(i / w) + 0.5 - v * scale) ** 2,
      )
    }
    return Math.sqrt(best)
  })
  check('c10', errors, 8, 16)
})

test('The oblique b2 view sees the left cloth return above the gunwale', () => {
  const crop = { x: 2320, y: 1350, w: 515, h: 520 }
  const { w } = crop,
    pixels = mask('b2', crop)
  // Native b2 crop coordinates. These are silhouette tangencies, not
  // correspondences to c10 material points. Exclude the occluded foot.
  const marks = [
    [108, 175],
    [109, 223],
    [111, 260],
    [117, 290],
    [130, 319],
    [150, 348],
    [178, 374],
  ]
  const errors = marks.map(([u, v]) => {
    const start = (v - 1) * w
    const at = pixels.subarray(start, start + w).indexOf(1)
    assert.ok(at >= 0, 'No cloth on row ' + v)
    return at + 0.5 - u
  })
  check('b2', errors, 18, 32)
})
