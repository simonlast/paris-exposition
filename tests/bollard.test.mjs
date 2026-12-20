import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { quay } from '../src/quay.ts'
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
  // Widths in the full negative constrain the profile independently of the
  // whole landing's residual horizontal offset. These are fitted samples.
  const widths = [
    [4370, 38],
    [4410, 80],
    [4450, 95],
    [4500, 116],
    [4560, 170],
    [4590, 222],
    [4680, 145],
    [4710, 139],
    [4750, 151],
    [4820, 183],
    [4860, 218],
    [4900, 260],
    [4930, 269],
  ]
  for (const [y, expected] of widths) {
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
    assert.ok(hi > lo, `Rol row ${y} misses the bollard`)
    assert.ok(
      Math.abs(hi - lo - expected) < 18,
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
