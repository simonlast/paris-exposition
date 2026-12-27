import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { portal } from '../src/places/quays/quayPortal.ts'
import { lens } from './galleryRoof.mjs'

const parts = [],
  scene = new T.Scene()
const mesh = portal(scene, new T.MeshStandardMaterial(), (g) => parts.push(...g.parts))
scene.updateMatrixWorld()
for (const part of parts) part.computeBoundingBox()
const shafts = parts
  .filter(({ boundingBox: b }) => b.min.y > 0.4 && b.min.y < 0.6 && b.max.y > 0.85 && b.max.y < 1)
  .sort((a, b) => a.boundingBox.min.x - b.boundingBox.min.x)

test('The stone balustrade seats both ends of every turned shaft and closes the panel joints', () => {
  const pieces = parts
    .filter(({ boundingBox: { min, max } }) => max.y >= 0.38 && min.y <= 1.04)
    .map((g) => new T.Mesh(g))
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, 0, -1))
  const face = (x, y) => {
    ray.ray.origin.set(x, y, 1)
    return ray.intersectObjects(pieces, false)[0]?.point.z
  }
  // The lower reveal returns around the end. Neither that line nor the
  // two shoulder joints should open a ray into the passage behind them.
  for (const y of [0.395, 0.432, 0.447, 0.467, 0.78, 1.026]) {
    for (let i = -35; i <= 35; i++)
      assert.ok(face(i * 0.02, y) > -0.035, 'panel opening at ' + [i * 0.02, y])
  }
  assert.ok(face(0, 0.47) - face(0, 0.447) > 0.01)
  for (const shaft of pieces.filter((p) => shafts.includes(p.geometry))) {
    const pos = shaft.geometry.getAttribute('position')
    // Probe the actual rim, not just its centre. The turned surface has
    // open ends and must enter the solid square course at each end.
    for (const h of [shaft.geometry.boundingBox.min.y, shaft.geometry.boundingBox.max.y]) {
      const dir = h < 0.6 ? -1 : 1
      ray.ray.direction.set(0, dir, 0)
      let tested = 0
      for (let i = 0; i < pos.count; i++) {
        if (pos.getY(i) !== h) continue
        ray.ray.origin.fromBufferAttribute(pos, i)
        ray.ray.origin.y -= dir * 0.015
        const hit = ray.intersectObjects(pieces, false).find((q) => q.object !== shaft)
        assert.ok(hit && hit.distance < 0.015, 'unseated rim at ' + ray.ray.origin.toArray())
        tested++
      }
      assert.ok(tested >= 8)
    }
  }
})

test('Rol and Léon see nine shafts before the panel and the start of the next bay', () => {
  assert.equal(shafts.length, 18)
  const panel = parts.filter(
    ({ boundingBox: { min, max } }) => min.x > -0.81 && max.x < 0.81 && min.y < 0.65 && max.y > 0.8,
  )
  const probe = new T.Mesh(undefined, mesh.material),
    ray = new T.Raycaster()
  probe.matrixWorld.copy(mesh.matrixWorld)
  function check(id, w, h, y, left, right, limits, edges, edgeTolerance) {
    const camera = lens(id)
    // Cut the actual silhouette at the row used for the source marks.
    function bounds(g) {
      const p = g.attributes.position,
        tri = g.index.array
      let lo = Infinity,
        hi = -Infinity
      const points = Array.from({ length: p.count }, (_, i) => {
        const v = new T.Vector3()
          .fromBufferAttribute(p, i)
          .applyMatrix4(mesh.matrixWorld)
          .project(camera)
        return [(v.x + 1) * w * 0.5, (1 - v.y) * h * 0.5]
      })
      for (let i = 0; i < tri.length; i += 3)
        for (let j = 0; j < 3; j++) {
          const [x, a] = points[tri[i + j]],
            [u, b] = points[tri[i + ((j + 1) % 3)]]
          if (a <= y === b <= y) continue
          const cut = x + ((u - x) * (y - a)) / (b - a)
          lo = Math.min(lo, cut)
          hi = Math.max(hi, cut)
        }
      return [lo, hi]
    }
    const xs = panel.map(bounds).flat()
    assert.ok(
      Math.abs(Math.min(...xs) - edges[0]) <= edgeTolerance &&
        Math.abs(Math.max(...xs) - edges[1]) <= edgeTolerance,
      id + ' panel',
    )
    for (const [side, marks] of [left, right].entries()) {
      const errors = marks.map((column, i) => {
        probe.geometry = shafts[side * 9 + i]
        const [lo, hi] = bounds(probe.geometry),
          x = (lo + hi) / 2
        ray.setFromCamera({ x: (2 * x) / w - 1, y: 1 - (2 * y) / h }, camera)
        const stem = ray.intersectObject(probe)[0],
          first = ray.intersectObject(mesh)[0]
        assert.ok(
          stem && first && Math.abs(first.distance - stem.distance) < 0.002,
          id + ' obscured stem ' + column,
        )
        return x - column
      })
      const rms = Math.sqrt(errors.reduce((s, e) => s + e * e, 0) / marks.length)
      assert.ok(rms < limits[side], id + ' baluster RMS ' + rms.toFixed(2) + 'px')
    }
  }
  // A fourth shaft on the right meets the black edge of the Rol scan.
  check(
    '751',
    8470,
    6167,
    2867,
    [7250, 7303, 7357, 7414, 7472, 7530, 7588, 7649, 7708],
    [8203, 8268, 8339],
    [6, 13],
    [7721, 8153],
    9,
  )
  check(
    'A73764X',
    2560,
    1899,
    960,
    [1787, 1793, 1799, 1805, 1811, 1818, 1823, 1830, 1835],
    [1882, 1887, 1893, 1898, 1904, 1910, 1917, 1923, 1929],
    [2.5, 2.5],
    [1839, 1877],
    2.5,
  )
})

test('Baluster returns lose more sky than open fronts and wide shoulders', () => {
  function light(shaft, dx, dz) {
    const { position, color } = shaft.attributes
    const { x, z } = shaft.boundingBox.getCenter(new T.Vector3())
    // Average both vertices if the probe lies on the longitudinal seam.
    const samples = []
    for (let i = 0; i < position.count; i++) {
      if (Math.abs(position.getY(i) - 0.642) > 0.012) continue
      if ((position.getX(i) - x) * dx + (position.getZ(i) - z) * dz > 0.105) samples.push(color.getZ(i))
    }
    assert.ok(samples.length)
    return samples.reduce((a, b) => a + b) / samples.length
  }
  for (const shaft of shafts) assert.ok(light(shaft, 0, 1) > 0.87)
  for (const [side, outer, inside, middle] of [
    [-1, 0, 8, 4],
    [1, 17, 9, 13],
  ]) {
    const jamb = light(shafts[outer], side, 0)
    const neck = light(shafts[middle], side, 0)
    const panel = light(shafts[inside], -side, 0)
    assert.ok(
      jamb > 0.12 && jamb < neck - 0.12 && neck < panel - 0.1,
      'Access from jamb to open shoulder ' + [jamb, neck, panel],
    )
  }
})

test('751 · projecting key meets both radial beds and closes the lining', () => {
  // Work on the turned surfaces in the local frame. On the first trial
  // the right fan lost a whole course, open on the face and underneath.
  const stone = parts
    .filter(
      ({ boundingBox: { min, max } }) => min.x < 0.85 && max.x > -0.85 && min.y < -0.4 && max.y > -2.1,
    )
    .map((g) => new T.Mesh(g))
  const ray = new T.Raycaster()
  const hit = (x, y, z, up = false) => {
    ray.ray.origin.set(x, y, z)
    ray.ray.direction.set(0, up ? 1 : 0, up ? 0 : -1)
    const first = ray.intersectObjects(stone, false)[0]
    assert.ok(first && (up ? first.point.y < -1.58 : first.point.z > 0.02), 'open joint at ' + [x, y, z])
    return first.point
  }
  // Cross both seams over the taper and before and after the rolled return.
  for (let i = -85; i <= 85; i++) {
    const x = 0.008 * i
    for (let j = 0; j < 12; j++) hit(x, -0.43 - 0.1 * j, 0.75)
    for (const z of [0.012, -0.37, -1.34, -1.44, -1.532, -1.7, -1.84, -2.5, -9, -15.995])
      hit(x, -2.25, z, true)
  }
  // Four mortar valleys across the head. The nearly frontal 2017 view
  // resolves about 37 / 57 / 38 px. Allow for the shadows on both edges.
  const scan = Array.from({ length: 321 }, (_, i) => hit((i - 160) * 0.005, -0.7, 0.75))
  const beds = scan
    .filter(({ z }, i) => z < 0.05 && z < scan[i - 1]?.z && z < scan[i + 1]?.z)
    .map((p) => p.x)
  assert.equal(beds.length, 4)
  const [a, b, c, d] = beds
  const ratio = (2 * (c - b)) / (b - a + d - c)
  assert.ok(
    ratio > 1.25 && ratio < 1.75 && Math.abs((b - a) / (d - c) - 1) < 0.2,
    'unbalanced crown ' + beds,
  )
  const mid = (b + c) / 2
  const front = hit(mid, -1, 0.75).z
  for (const x of [-0.37, 0.37]) assert.ok(front - hit(x, -1, 0.75).z > 0.075, 'flush key')
  const toe = hit(mid, -2.25, front - 0.001, true)
  assert.ok(toe.y < -1.71 && toe.y > -1.75)
  toe.applyMatrix4(mesh.matrixWorld).project(lens('751'))
  assert.ok(
    Math.abs((1 + toe.x) * 4235 - 7912) < 15 && Math.abs((1 - toe.y) * 3083.5 - 3675) < 12,
    'key tip misses Rol',
  )
})
