import { inRail, railPoint } from './railAxis.mjs'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { quay } from '../src/quay.ts'
import { lens } from './galleryRoof.mjs'

test('Rol 751 · open landing rail heights and upright sections', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const mesh = scene.getObjectByName('Landing fence')
  const camera = lens('751')
  const {
    attributes: { position },
    index,
  } = mesh.geometry
  const points = Array.from({ length: position.count }, (_, i) => {
    const p = new T.Vector3().fromBufferAttribute(position, i)
    mesh.localToWorld(p).project(camera)
    return [(1 + p.x) * 4235, (1 - p.y) * 3083.5]
  })
  // Project triangle edges and intersect an isolated cross section of each
  // member. Use the whole silhouette, including the returning side.
  function cut(axis, at, centre, radius) {
    let lo = Infinity,
      hi = -Infinity
    for (let i = 0; i < index.count; i++) {
      const a = points[index.getX(i)]
      const b = points[index.getX(i % 3 === 2 ? i - 2 : i + 1)]
      if (a[axis] > at === b[axis] > at) continue
      const t = (at - a[axis]) / (b[axis] - a[axis])
      const x = T.MathUtils.lerp(a[1 - axis], b[1 - axis], t)
      if (Math.abs(x - centre) < radius) {
        lo = Math.min(lo, x)
        hi = Math.max(hi, x)
      }
    }
    assert.ok(hi > lo, 'Missing member at ' + at)
    return [(lo + hi) / 2, hi - lo]
  }
  // Median across nine adjacent rows in Rol. Outermost upright merges
  // with the pale stone. Heights below are measured between existing probes.
  for (const [y, x, width] of [
    [5037, 4503.5, 14],
    [4971, 4773.5, 14],
    [4935, 5033, 15],
    [4871, 5540.5, 16],
    [4796, 5850, 15],
    [4744, 6143, 15],
    [4702, 6423.5, 16],
  ]) {
    const [u, span] = cut(1, y, x, 18)
    assert.ok(Math.abs(u - x) < 7 && Math.abs(span - width) < 3, 'Upright at ' + y)
  }
  for (const [x, y] of [
    [4589, 4933],
    [4980, 4858],
    [5700, 4758],
    [6050, 4694.5],
    [6324, 4644],
    [6603, 4593.5],
  ]) {
    const [v, span] = cut(0, x, y, 44)
    assert.ok(Math.abs(v - y) < 10 && span > 14 && span < 25, 'Handrail at ' + x)
  }
})

test('Landing braces end inside the posts, with no exposed open rim', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  const fence = new T.Mesh(scene.getObjectByName('Landing fence').geometry)
  const pos = fence.geometry.attributes.position
  const ray = new T.Raycaster()
  const p = new T.Vector3()
  // In the local mesh, take a transverse section through each brace end.
  // A ray from the water must enter the post before it reaches the rim.
  for (const x of [-2.885, -0.964, 0.97, 3.71, 6.45]) {
    let count = 0
    for (let i = 0; i < pos.count; i++) {
      inRail(p.fromBufferAttribute(pos, i))
      if (Math.abs(p.x - x) > 0.03 || p.y < 0.29 || p.y > 0.39) continue
      const origin = railPoint(p.x, p.y, -0.06)
      ray.set(origin, railPoint(p.x, p.y, 0).sub(origin).normalize())
      const hit = ray.intersectObject(fence, false)[0]
      assert.ok(hit && inRail(hit.point.clone()).z < p.z - 0.0005, 'Exposed brace at ' + x)
      count++
    }
    assert.ok(count >= 7)
  }
})
