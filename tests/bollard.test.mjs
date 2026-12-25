import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { quay } from '../src/places/quays/quay.ts'
import { lens } from './galleryRoof.mjs'

test('Rol 751 · landing finial, waist and lower flare follow the measured silhouette', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const mesh = scene.getObjectByName('Landing bollard')
  const camera = lens('751')
  const { attributes, index } = mesh.geometry
  const xy = Array.from({ length: attributes.position.count }, (_, i) => {
    const vertex = new T.Vector3().fromBufferAttribute(attributes.position, i)
    // Exclude the strip of coping at the water, which shares this batch.
    if (vertex.y < 0.03) return null
    const p = mesh.localToWorld(vertex).project(camera)
    return new T.Vector2((1 + p.x) * 4235, (1 - p.y) * 3083.5)
  })
  // Fitted width and centre in the full negative. Omit the centre at
  // y4680 where the edge is unstable, and y4820 where a rail curl overlaps.
  const rows = [
    [4370, 38, 5296.4],
    // New width-only checks use the 125-grey outer crossings in the raw
    // scan. Exclude the asymmetric shoulder centres crossed by wires.
    [4385, 71],
    [4395, 71],
    [4410, 80, 5297.2],
    [4450, 95, 5299.3],
    [4500, 116, 5301.6],
    [4540, 167],
    [4545, 181],
    [4550, 185],
    [4555, 188],
    [4560, 170, 5305.6],
    [4590, 222, 5303.3],
    [4680, 145],
    [4710, 139, 5304.1],
    [4750, 151, 5307.9],
    [4820, 183],
    [4860, 218, 5315.2],
    [4900, 260, 5314.7],
    [4930, 269, 5315.2],
  ]
  for (const [y, expected, centre] of rows) {
    let lo = Infinity,
      hi = -Infinity
    for (let i = 0; i < index.count; i++) {
      const a = xy[index.getX(i)]
      const b = xy[index.getX(i % 3 === 2 ? i - 2 : i + 1)]
      if (!a || !b) continue
      if (a.y > y === b.y > y) continue
      const x = T.MathUtils.lerp(a.x, b.x, (y - a.y) / (b.y - a.y))
      lo = Math.min(lo, x)
      hi = Math.max(hi, x)
    }
    if (centre !== undefined)
      assert.ok(Math.abs((lo + hi) / 2 - centre) < 9, `Rol row ${y} shifted away from ${centre}`)
    assert.ok(hi > lo, `Rol row ${y} misses the bollard`)
    assert.ok(
      Math.abs(hi - lo - expected) < 13,
      `Rol row ${y} has width ${hi - lo} px, expected ~${expected}`,
    )
  }

  // Check physical relief at the spring of the curls, in the shoulder
  // and at the plinth cut. A smooth turned body can pass the width test.
  const ray = new T.Raycaster()
  function radius(y, a) {
    const p = mesh.localToWorld(new T.Vector3(Math.sin(a), y, Math.cos(a)))
    const axis = mesh.localToWorld(new T.Vector3(0, y, 0))
    ray.set(p, axis.sub(p).normalize())
    const hit = ray.intersectObject(mesh, false)[0]
    assert.ok(hit, `Open landing profile at ${y} m`)
    return 1 - hit.distance
  }
  for (const y of [0.58, 1.5]) {
    const samples = Array.from({ length: 32 }, (_, i) => radius(y, (i * Math.PI) / 16))
    assert.ok(Math.max(...samples) - Math.min(...samples) > 0.025, `Missing relief at ${y} m`)
  }
  assert.ok(Math.min(radius(0.04, 0), radius(0.1, 0)) > radius(0.075, 0) + 0.01, 'Missing plinth groove')
})

test('The turned collar seals against the narrower stem and carries real sky visibility', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  const post = scene.getObjectByName('North landing bollard')
  const { position, color, uv, normal } = post.geometry.attributes
  const meanAt = (height) => {
    const samples = []
    for (let i = 0; i < position.count; i++)
      if (Math.abs(position.getY(i) - height) < 0.002) samples.push(color.getZ(i))
    assert.ok(samples.length >= 48)
    return samples.reduce((s, v) => s + v, 0) / samples.length
  }
  assert.ok(meanAt(1.852) > 0.94)
  assert.ok(meanAt(1.593) < 0.45)
  assert.ok(meanAt(1.933) < 0.73)
  // Check the length and normal of the shared UV seam on the turned sections.
  for (const [height, sectors, wraps] of [
    [1.14, 24, 2],
    [1.852, 48, 1],
  ]) {
    const i = Array.from({ length: position.count }, (_, k) => k).find(
      (k) => Math.abs(position.getY(k) - height) < 1e-5,
    )
    assert.ok(i !== undefined)
    const last = i + sectors
    for (const a of [position, normal]) {
      const v = (j) => new T.Vector3().fromBufferAttribute(a, j)
      assert.ok(v(i).distanceTo(v(last)) < 1e-5)
    }
    assert.equal(uv.getX(last) - uv.getX(i), wraps)
    assert.ok(uv.getY(i) > uv.getY(i - sectors - 1))
  }
  // Cast outward through the two overlapping shells right below the stem
  // rim. The collar must be the outermost surface at every facet and corner.
  const mesh = new T.Mesh(post.geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }))
  const ray = new T.Raycaster()
  ray.ray.origin.set(0, 1.36999, 0)
  for (let k = 0; k < 96; k++) {
    const a = (Math.PI * k) / 48
    ray.ray.direction.set(Math.sin(a), 0, Math.cos(a))
    const hits = ray.intersectObject(mesh, false)
    const radius = hits[0].distance
    const outer = hits.at(-1)
    assert.ok(outer.distance - radius > 0.003, 'insufficient overlap at ' + k)
    assert.ok(outer.face.a > hits[0].face.a, 'stem outside collar at ' + k)
  }
})
